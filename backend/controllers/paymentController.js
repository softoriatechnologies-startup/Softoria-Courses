const crypto = require('crypto');
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const CouponUsage = require('../models/CouponUsage');
const WebhookEvent = require('../models/WebhookEvent');
const { buildPricingSummary } = require('../services/pricingService');
const razorpayService = require('../utils/razorpayService');
const {
  getRazorpayClient,
  getRazorpayConfig,
  verifyPaymentSignature,
  verifyWebhookSignature,
} = razorpayService;
const { sendEmail } = require('../utils/emailService');

const ensureDb = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ success: false, message: 'Database unavailable.' });
    return false;
  }
  return true;
};

const computeCartSignature = (courseIds, couponCode, totalAmountPaise) => {
  const sorted = [...courseIds].map(String).sort().join(',');
  return crypto
    .createHash('sha256')
    .update(`${sorted}|${couponCode || ''}|${totalAmountPaise}`)
    .digest('hex');
};

/**
 * Atomically transitions a pending/processing order to paid, records Payment,
 * consumes Coupon usage once, and clears the customer's Cart.
 */
const executeOrderConfirmation = async (
  { order, razorpayPaymentId, razorpaySignature = null },
  session = null
) => {
  const opts = session ? { session, new: true } : { new: true };
  const updatedOrder = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $in: ['pending', 'processing'] } },
    {
      $set: {
        paymentStatus: 'paid',
        orderStatus: 'confirmed',
        paidAt: new Date(),
      },
    },
    opts
  );

  if (!updatedOrder) {
    const current = await Order.findById(order._id).lean();
    return { order: current, alreadyProcessed: true };
  }

  await Payment.findOneAndUpdate(
    { order: updatedOrder._id, razorpayOrderId: updatedOrder.razorpayOrderId },
    {
      $set: {
        razorpayPaymentId,
        ...(razorpaySignature ? { razorpaySignature } : {}),
        status: 'captured',
        paidAt: new Date(),
      },
    },
    session ? { session } : {}
  );

  // Consume coupon usage atomically once on verified payment
  if (updatedOrder.coupon) {
    const existingUsage = await CouponUsage.findOne({
      coupon: updatedOrder.coupon,
      order: updatedOrder._id,
    })
      .session(session)
      .lean();

    if (!existingUsage) {
      const updatedCoupon = await Coupon.findOneAndUpdate(
        {
          _id: updatedOrder.coupon,
          $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
        },
        { $inc: { usedCount: 1 } },
        opts
      );

      if (updatedCoupon) {
        await CouponUsage.create(
          [
            {
              coupon: updatedOrder.coupon,
              user: updatedOrder.user,
              order: updatedOrder._id,
            },
          ],
          session ? { session } : {}
        );
      }
    }
  }

  await Cart.findOneAndUpdate(
    { user: updatedOrder.user },
    { $set: { items: [], appliedCouponCode: null } },
    session ? { session } : {}
  );

  return { order: updatedOrder, alreadyProcessed: false };
};

const confirmOrderPayment = async ({
  order,
  razorpayPaymentId,
  razorpaySignature = null,
  userEmail = null,
}) => {
  let result;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      result = await executeOrderConfirmation(
        { order, razorpayPaymentId, razorpaySignature },
        session
      );
    });
  } catch (txErr) {
    // Fallback if MongoDB deployment is standalone without replica-set transactions
    if (String(txErr.message || '').includes('Transaction numbers are only allowed')) {
      result = await executeOrderConfirmation({ order, razorpayPaymentId, razorpaySignature }, null);
    } else {
      throw txErr;
    }
  } finally {
    await session.endSession();
  }

  if (userEmail && result && !result.alreadyProcessed) {
    sendEmail({
      to: userEmail,
      subject: `Order Confirmed (#${String(result.order._id).slice(-6).toUpperCase()}) — Softoria Courses`,
      text: `Thank you for your purchase of ₹${result.order.totalAmount}. Your courses are now available in your dashboard.`,
      html: `<p>Thank you for your purchase of <strong>₹${result.order.totalAmount}</strong>.</p><p>Your courses are now unlocked in your learning dashboard.</p>`,
    }).catch(() => {});
  }

  return result;
};

exports.createPaymentOrder = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const cart = await Cart.findOne({ user: req.user._id }).lean();
    const cartCourseIds = (cart?.items || []).map((i) => String(i.course));

    if (cartCourseIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    const courses = await Course.find({ _id: { $in: cartCourseIds }, isPublished: true })
      .select('-pdfFileReference')
      .populate('category', 'name slug')
      .lean();

    if (courses.length !== cartCourseIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more courses in your cart are unavailable.',
      });
    }

    const alreadyOwned = await Order.findOne({
      user: req.user._id,
      paymentStatus: 'paid',
      'items.course': { $in: courses.map((c) => c._id) },
    }).lean();

    if (alreadyOwned) {
      return res.status(409).json({
        success: false,
        message: 'Your cart contains a course you already own.',
      });
    }

    const summary = await buildPricingSummary({
      courses,
      couponCode: cart?.appliedCouponCode || null,
      userId: req.user._id,
    });

    if (cart?.appliedCouponCode && summary.couponError) {
      return res.status(400).json({ success: false, message: summary.couponError });
    }

    if (summary.finalAmountPaise <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Order total must be greater than zero for Razorpay checkout.',
      });
    }

    const cartSig = computeCartSignature(
      cartCourseIds,
      summary.appliedCoupon?.code || null,
      summary.finalAmountPaise
    );

    // Idempotency: reuse recent pending order for identical cart & amount
    const existingPending = await Order.findOne({
      user: req.user._id,
      paymentStatus: 'pending',
      cartSignature: cartSig,
      razorpayOrderId: { $ne: null },
      createdAt: { $gt: new Date(Date.now() - 15 * 60 * 1000) },
    }).lean();

    const { keyId } = getRazorpayConfig();

    if (existingPending) {
      return res.status(200).json({
        success: true,
        reused: true,
        data: {
          orderId: existingPending._id,
          razorpayOrderId: existingPending.razorpayOrderId,
          amountPaise: existingPending.totalAmountPaise,
          currency: 'INR',
          keyId,
          customer: { name: req.user.name, email: req.user.email },
        },
      });
    }

    const razorpay = getRazorpayClient();

    const internalOrder = await Order.create({
      user: req.user._id,
      items: summary.items.map((it) => ({
        course: it.courseId,
        title: it.title,
        priceAtPurchase: it.effectivePrice,
      })),
      subtotal: summary.subtotal,
      discount: summary.discount,
      totalAmount: summary.finalAmount,
      subtotalPaise: summary.subtotalPaise,
      discountPaise: summary.discountPaise,
      totalAmountPaise: summary.finalAmountPaise,
      coupon: summary.appliedCoupon?.id || null,
      currency: 'INR',
      cartSignature: cartSig,
      orderStatus: 'created',
      paymentStatus: 'pending',
    });

    let rzpOrder;
    try {
      rzpOrder = await razorpay.orders.create({
        amount: summary.finalAmountPaise,
        currency: 'INR',
        receipt: `ord_${String(internalOrder._id).slice(-12)}`,
        notes: {
          internalOrderId: String(internalOrder._id),
          userId: String(req.user._id),
        },
      });
    } catch (rzpErr) {
      await Order.findByIdAndUpdate(internalOrder._id, {
        $set: { paymentStatus: 'failed', orderStatus: 'cancelled' },
      });
      return res.status(502).json({
        success: false,
        message: 'Unable to initiate Razorpay payment order. Please try again.',
      });
    }

    await Order.findByIdAndUpdate(internalOrder._id, {
      $set: { razorpayOrderId: rzpOrder.id },
    });

    await Payment.create({
      order: internalOrder._id,
      user: req.user._id,
      razorpayOrderId: rzpOrder.id,
      amount: summary.finalAmount,
      amountPaise: summary.finalAmountPaise,
      currency: 'INR',
      status: 'created',
    });

    res.status(201).json({
      success: true,
      data: {
        orderId: internalOrder._id,
        razorpayOrderId: rzpOrder.id,
        amountPaise: summary.finalAmountPaise,
        currency: 'INR',
        keyId,
        customer: { name: req.user.name, email: req.user.email },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({
        success: false,
        message: 'Order ID, Razorpay order ID, payment ID, and signature are required.',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid orderId.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: order ownership mismatch.' });
    }

    if (order.razorpayOrderId !== razorpayOrderId) {
      return res.status(400).json({ success: false, message: 'Razorpay order ID mismatch.' });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(200).json({
        success: true,
        alreadyProcessed: true,
        message: 'Payment already verified.',
        data: { orderId: order._id, paymentStatus: order.paymentStatus },
      });
    }

    if (['cancelled', 'refunded'].includes(order.paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot verify payment for an order in "${order.paymentStatus}" state.`,
      });
    }

    const sigOk = verifyPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!sigOk) {
      await Payment.findOneAndUpdate(
        { order: order._id, razorpayOrderId },
        { $set: { status: 'failed', failureReason: 'Invalid signature' } }
      );
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature.',
      });
    }

    // Prevent payment ID reuse across different internal orders
    const reusedPayment = await Payment.findOne({
      razorpayPaymentId,
      order: { $ne: order._id },
    }).lean();
    if (reusedPayment) {
      return res.status(409).json({
        success: false,
        message: 'Payment ID is already associated with another order.',
      });
    }

    // Server-side verification against Razorpay API (amount, currency, status, order_id)
    let rzpPayment;
    try {
      rzpPayment = await razorpayService.fetchRazorpayPayment(razorpayPaymentId);
    } catch (fetchErr) {
      return res.status(502).json({
        success: false,
        message: 'Unable to verify payment details with Razorpay.',
      });
    }

    if (
      !rzpPayment ||
      rzpPayment.order_id !== order.razorpayOrderId ||
      rzpPayment.status !== 'captured' ||
      rzpPayment.amount !== order.totalAmountPaise ||
      rzpPayment.currency !== 'INR'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed: amount, currency, or capture status mismatch.',
      });
    }

    const result = await confirmOrderPayment({
      order,
      razorpayPaymentId,
      razorpaySignature,
      userEmail: req.user.email,
    });

    res.status(200).json({
      success: true,
      alreadyProcessed: result.alreadyProcessed,
      message: 'Payment verified and courses unlocked.',
      data: {
        orderId: result.order._id,
        orderStatus: result.order.orderStatus,
        paymentStatus: result.order.paymentStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelPendingOrder = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const { orderId, reason = 'cancelled_by_user' } = req.body;
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Valid orderId is required.' });
    }

    const order = await Order.findById(orderId);
    if (!order || String(order.user) !== String(req.user._id)) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'Paid orders cannot be cancelled.' });
    }

    const targetStatus = reason === 'payment_failed' ? 'failed' : 'cancelled';
    await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: { $in: ['pending', 'processing'] } },
      { $set: { paymentStatus: targetStatus, orderStatus: 'cancelled' } }
    );
    await Payment.findOneAndUpdate(
      { order: order._id, status: 'created' },
      { $set: { status: targetStatus, failureReason: String(reason).slice(0, 200) } }
    );

    res.status(200).json({ success: true, message: 'Order status updated.' });
  } catch (error) {
    next(error);
  }
};

exports.getOrderStatus = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid orderId.' });
    }

    const order = await Order.findById(orderId)
      .select('user items subtotal discount totalAmount currency orderStatus paymentStatus paidAt createdAt')
      .lean();

    if (!order || String(order.user) !== String(req.user._id)) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

exports.handleWebhook = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.body; // Buffer from express.raw()
    const check = verifyWebhookSignature(rawBody, signature);

    if (!check.configured) {
      return res.status(503).json({ success: false, message: check.reason });
    }
    if (!check.valid) {
      return res.status(401).json({ success: false, message: check.reason });
    }

    const event = JSON.parse(rawBody.toString('utf8'));
    const eventId = req.headers['x-razorpay-event-id'] || event.id || null;
    const eventType = event.event;

    if (eventId) {
      const existingEvent = await WebhookEvent.findOne({ eventId }).lean();
      if (existingEvent) {
        return res.status(200).json({ success: true, duplicate: true });
      }
    }

    const paymentEntity = event.payload?.payment?.entity;
    const orderEntity = event.payload?.order?.entity;
    const rzpOrderId = paymentEntity?.order_id || orderEntity?.id || null;
    const rzpPaymentId = paymentEntity?.id || null;

    if (rzpOrderId) {
      const order = await Order.findOne({ razorpayOrderId: rzpOrderId });
      if (order) {
        if (eventType === 'payment.captured' || eventType === 'order.paid') {
          if (order.paymentStatus !== 'cancelled' && order.paymentStatus !== 'refunded') {
            await confirmOrderPayment({
              order,
              razorpayPaymentId: rzpPaymentId || 'webhook_captured',
            });
          }
        } else if (eventType === 'payment.failed') {
          await Order.findOneAndUpdate(
            { _id: order._id, paymentStatus: { $in: ['pending', 'processing'] } },
            { $set: { paymentStatus: 'failed' } }
          );
          await Payment.findOneAndUpdate(
            { order: order._id, status: { $ne: 'captured' } },
            { $set: { status: 'failed', razorpayPaymentId: rzpPaymentId } }
          );
        } else if (eventType === 'payment.refunded' || eventType === 'refund.created') {
          await Order.findOneAndUpdate(
            { _id: order._id, paymentStatus: 'paid' },
            { $set: { paymentStatus: 'refunded', orderStatus: 'refunded' } }
          );
          await Payment.findOneAndUpdate(
            { order: order._id },
            { $set: { status: 'refunded' } }
          );
        }
      }
    }

    if (eventId) {
      await WebhookEvent.create({
        eventId,
        eventType: eventType || 'unknown',
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
      });
    }

    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};
