const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Course = require('../models/Course');
const Order = require('../models/Order');
const { buildPricingSummary } = require('../services/pricingService');
const { getRazorpayConfig } = require('../utils/razorpayService');

exports.prepareCheckout = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const cart = await Cart.findOne({ user: req.user._id }).lean();
    const cartCourseIds = (cart?.items || []).map((i) => String(i.course));

    if (cartCourseIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty. Add courses before proceeding to checkout.',
      });
    }

    const courses = await Course.find({ _id: { $in: cartCourseIds }, isPublished: true })
      .select('-pdfFileReference')
      .populate('category', 'name slug')
      .lean();

    if (courses.length !== cartCourseIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more courses in your cart are no longer available.',
      });
    }

    // Check if customer already owns any of these courses
    const paidOrders = await Order.find({
      user: req.user._id,
      paymentStatus: 'paid',
      'items.course': { $in: courses.map((c) => c._id) },
    }).lean();

    if (paidOrders.length > 0) {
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
      return res.status(400).json({
        success: false,
        message: `Coupon "${cart.appliedCouponCode}" is no longer valid: ${summary.couponError}`,
      });
    }

    const { isConfigured, isLiveMode } = getRazorpayConfig();

    res.status(200).json({
      success: true,
      data: {
        customer: {
          name: req.user.name,
          email: req.user.email,
        },
        orderSummary: summary,
        paymentReady: isConfigured,
        stageNotice: isConfigured
          ? `Checkout prepared. Ready for Razorpay ${isLiveMode ? 'live' : 'test'} payment.`
          : 'Checkout prepared. Razorpay credentials are not configured.',
      },
    });
  } catch (error) {
    next(error);
  }
};
