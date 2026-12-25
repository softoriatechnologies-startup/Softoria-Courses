const mongoose = require('mongoose');
const User = require('../models/User');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const Download = require('../models/Download');
const ContactMessage = require('../models/ContactMessage');
const AdminActivityLog = require('../models/AdminActivityLog');
const { logAdminAction } = require('../utils/adminLogger');

const safeRegex = (val) =>
  String(val || '').trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 15));
  return { page, limit, skip: (page - 1) * limit };
};

// CUSTOMERS
exports.listCustomers = async (req, res, next) => {
  try {
    const { search = '', status = '' } = req.query;
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { role: 'customer' };

    if (search) {
      const rx = safeRegex(search);
      filter.$or = [{ name: { $regex: rx, $options: 'i' } }, { email: { $regex: rx, $options: 'i' } }];
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const [customers, total] = await Promise.all([
      User.find(filter)
        .select('name email role isActive emailVerified createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: customers,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

exports.getCustomerDetails = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
    }
    const customer = await User.findById(req.params.id)
      .select('name email role isActive emailVerified createdAt')
      .lean();
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });

    const [orders, downloads] = await Promise.all([
      Order.find({ user: customer._id })
        .populate('items.course', 'title slug')
        .sort({ createdAt: -1 })
        .lean(),
      Download.find({ user: customer._id }).populate('course', 'title slug').sort({ downloadedAt: -1 }).lean(),
    ]);

    const enrolledMap = new Map();
    orders.forEach((order) => {
      if (order.paymentStatus !== 'paid' || order.orderStatus !== 'confirmed') return;
      (order.items || []).forEach((item) => {
        const courseObj = item.course && typeof item.course === 'object' ? item.course : null;
        const cid = String(courseObj ? courseObj._id : item.course || '');
        if (!cid || enrolledMap.has(cid)) return;
        enrolledMap.set(cid, {
          courseId: cid,
          title: courseObj?.title || item.title,
          slug: courseObj?.slug || '',
          isManualGrant: Boolean(order.isManualGrant),
          grantedAt: order.paidAt || order.createdAt,
          orderId: order._id,
        });
      });
    });

    res.status(200).json({
      success: true,
      data: {
        customer,
        orders,
        downloads,
        enrolledCourses: Array.from(enrolledMap.values()),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.grantCourseToCustomer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { courseId } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
    }
    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Valid courseId is required.' });
    }

    const [customer, course] = await Promise.all([
      User.findById(id).select('_id name email role'),
      Course.findById(courseId).select('_id title slug isPublished'),
    ]);

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    if (customer.role !== 'customer') {
      return res.status(400).json({ success: false, message: 'Courses can only be granted to student accounts.' });
    }
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    const existingAccess = await Order.findOne({
      user: customer._id,
      paymentStatus: 'paid',
      orderStatus: 'confirmed',
      'items.course': course._id,
    }).lean();

    if (existingAccess) {
      return res.status(409).json({
        success: false,
        message: 'Student already has active access to this course.',
      });
    }

    const order = await Order.create({
      user: customer._id,
      items: [{ course: course._id, title: course.title, priceAtPurchase: 0 }],
      subtotal: 0,
      discount: 0,
      totalAmount: 0,
      subtotalPaise: 0,
      discountPaise: 0,
      totalAmountPaise: 0,
      currency: 'INR',
      orderStatus: 'confirmed',
      paymentStatus: 'paid',
      paidAt: new Date(),
      isManualGrant: true,
      grantedBy: req.user._id,
    });

    await logAdminAction({
      adminId: req.user._id,
      action: 'CUSTOMER_COURSE_GRANT',
      resourceType: 'Order',
      resourceId: order._id,
      details: {
        customerId: customer._id,
        customerEmail: customer.email,
        courseId: course._id,
        courseTitle: course.title,
      },
    });

    res.status(201).json({
      success: true,
      message: `"${course.title}" granted to ${customer.name}.`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

exports.revokeCourseFromCustomer = async (req, res, next) => {
  try {
    const { id, courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
    }
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Invalid courseId.' });
    }

    const customer = await User.findById(id).select('_id name email role').lean();
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    if (customer.role !== 'customer') {
      return res.status(400).json({ success: false, message: 'Courses can only be managed for student accounts.' });
    }

    const activeOrders = await Order.find({
      user: customer._id,
      paymentStatus: 'paid',
      'items.course': courseId,
    });

    if (activeOrders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Student does not currently have active access to this course.',
      });
    }

    let removedTitle = '';
    for (const order of activeOrders) {
      const targetItem = (order.items || []).find((it) => String(it.course) === String(courseId));
      if (!removedTitle && targetItem?.title) removedTitle = targetItem.title;

      if ((order.items || []).length <= 1) {
        order.orderStatus = 'cancelled';
        order.paymentStatus = 'cancelled';
      } else {
        order.items = order.items.filter((it) => String(it.course) !== String(courseId));
      }
      await order.save();
    }

    await logAdminAction({
      adminId: req.user._id,
      action: 'CUSTOMER_COURSE_REVOKE',
      resourceType: 'User',
      resourceId: customer._id,
      details: {
        customerEmail: customer.email,
        courseId,
        courseTitle: removedTitle,
        affectedOrders: activeOrders.length,
      },
    });

    res.status(200).json({
      success: true,
      message: `Course removed from ${customer.name}.`,
      data: { customerId: customer._id, courseId },
    });
  } catch (error) {
    next(error);
  }
};

exports.toggleCustomerStatus = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Cannot modify your own account status.' });
    }

    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'User not found.' });
    if (target.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot modify administrator accounts here.' });
    }

    const nextActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !target.isActive;
    target.isActive = nextActive;
    if (!nextActive) {
      target.tokenVersion = (target.tokenVersion ?? 0) + 1; // Revoke active sessions immediately
    }
    await target.save();

    await logAdminAction({
      adminId: req.user._id,
      action: nextActive ? 'CUSTOMER_ACTIVATE' : 'CUSTOMER_DEACTIVATE',
      resourceType: 'User',
      resourceId: target._id,
      details: { email: target.email, isActive: nextActive },
    });

    res.status(200).json({ success: true, data: { _id: target._id, isActive: target.isActive } });
  } catch (error) {
    next(error);
  }
};

// ORDERS & PAYMENTS (Read-Only Monitoring)
exports.listOrders = async (req, res, next) => {
  try {
    const { status = '' } = req.query;
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (['pending', 'processing', 'paid', 'failed', 'cancelled', 'refunded'].includes(status)) {
      filter.paymentStatus = status;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

exports.listPayments = async (req, res, next) => {
  try {
    const { status = '' } = req.query;
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (['created', 'authorized', 'captured', 'failed', 'cancelled', 'refunded'].includes(status)) {
      filter.status = status;
    }

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .select('-razorpaySignature')
        .populate('user', 'name email')
        .populate('order', 'totalAmount orderStatus paymentStatus')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Payment.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: payments,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// COUPONS
exports.listCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: coupons });
  } catch (error) {
    next(error);
  }
};

exports.createCoupon = async (req, res, next) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      minimumPurchase = 0,
      maximumDiscount = null,
      usageLimit = null,
      perCustomerLimit = 1,
      startsAt = null,
      expiresAt,
      isActive = true,
    } = req.body;

    if (!code || !['percentage', 'fixed'].includes(discountType) || Number(discountValue) <= 0 || !expiresAt) {
      return res.status(400).json({ success: false, message: 'Invalid coupon parameters.' });
    }
    if (discountType === 'percentage' && Number(discountValue) > 100) {
      return res.status(400).json({ success: false, message: 'Percentage discount cannot exceed 100%.' });
    }

    const normalizedCode = String(code).trim().toUpperCase();
    const exists = await Coupon.findOne({ code: normalizedCode }).lean();
    if (exists) return res.status(409).json({ success: false, message: 'Coupon code already exists.' });

    const created = await Coupon.create({
      code: normalizedCode,
      discountType,
      discountValue: Number(discountValue),
      minimumPurchase: Math.max(0, Number(minimumPurchase) || 0),
      maximumDiscount: maximumDiscount ? Math.max(0, Number(maximumDiscount)) : null,
      usageLimit: usageLimit ? Math.max(1, parseInt(usageLimit, 10)) : null,
      perCustomerLimit: Math.max(1, parseInt(perCustomerLimit, 10) || 1),
      startsAt: startsAt ? new Date(startsAt) : null,
      expiresAt: new Date(expiresAt),
      isActive: Boolean(isActive),
    });

    await logAdminAction({
      adminId: req.user._id,
      action: 'COUPON_CREATE',
      resourceType: 'Coupon',
      resourceId: created._id,
      details: { code: created.code },
    });

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

exports.toggleCouponStatus = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid coupon ID.' });
    }
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });

    coupon.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !coupon.isActive;
    await coupon.save();

    await logAdminAction({
      adminId: req.user._id,
      action: coupon.isActive ? 'COUPON_ACTIVATE' : 'COUPON_DEACTIVATE',
      resourceType: 'Coupon',
      resourceId: coupon._id,
      details: { code: coupon.code, isActive: coupon.isActive },
    });

    res.status(200).json({ success: true, data: coupon });
  } catch (error) {
    next(error);
  }
};

// DOWNLOADS
exports.listDownloads = async (req, res, next) => {
  try {
    const { courseId = '', userId = '' } = req.query;
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (courseId && mongoose.Types.ObjectId.isValid(courseId)) filter.course = courseId;
    if (userId && mongoose.Types.ObjectId.isValid(userId)) filter.user = userId;

    const [downloads, total] = await Promise.all([
      Download.find(filter)
        .populate('user', 'name email')
        .populate('course', 'title slug')
        .sort({ downloadedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Download.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: downloads,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// CONTACT MESSAGES
exports.listMessages = async (req, res, next) => {
  try {
    const { search = '', status = '' } = req.query;
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (search) {
      const rx = safeRegex(search);
      filter.$or = [{ name: { $regex: rx, $options: 'i' } }, { email: { $regex: rx, $options: 'i' } }];
    }
    if (['new', 'read', 'replied', 'resolved'].includes(status)) filter.status = status;

    const [messages, total] = await Promise.all([
      ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ContactMessage.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: messages,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateMessageStatus = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid message ID.' });
    }
    const { status } = req.body;
    if (!['new', 'read', 'replied', 'resolved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid message status.' });
    }

    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    ).lean();
    if (!updated) return res.status(404).json({ success: false, message: 'Message not found.' });

    await logAdminAction({
      adminId: req.user._id,
      action: 'MESSAGE_STATUS_UPDATE',
      resourceType: 'ContactMessage',
      resourceId: updated._id,
      details: { status },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// ACTIVITY LOGS (Read-Only)
exports.listActivityLogs = async (req, res, next) => {
  try {
    const { action = '', resourceType = '' } = req.query;
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (action) filter.action = String(action).trim();
    if (resourceType) filter.resourceType = String(resourceType).trim();

    const [logs, total] = await Promise.all([
      AdminActivityLog.find(filter)
        .populate('admin', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AdminActivityLog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: logs,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};
