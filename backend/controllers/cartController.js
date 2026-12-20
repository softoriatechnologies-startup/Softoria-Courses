const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Course = require('../models/Course');
const { buildPricingSummary, validateAndCalculateCoupon } = require('../services/pricingService');

const ensureDb = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ success: false, message: 'Database unavailable.' });
    return false;
  }
  return true;
};

const loadPublishedCoursesByIds = async (courseIds) => {
  const validIds = (courseIds || []).filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) return [];
  return Course.find({ _id: { $in: validIds }, isPublished: true })
    .select('-pdfFileReference')
    .populate('category', 'name slug')
    .lean();
};

exports.getCart = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const cart = await Cart.findOne({ user: req.user._id }).lean();
    const courseIds = (cart?.items || []).map((i) => i.course);
    const courses = await loadPublishedCoursesByIds(courseIds);

    const summary = await buildPricingSummary({
      courses,
      couponCode: cart?.appliedCouponCode || null,
      userId: req.user._id,
    });

    res.status(200).json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
};

exports.addToCart = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const { courseId } = req.body;
    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Valid courseId is required.' });
    }

    const course = await Course.findOne({ _id: courseId, isPublished: true })
      .select('_id title')
      .lean();
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or not available for purchase.',
      });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [{ course: course._id }],
      });
    } else {
      const exists = cart.items.some((i) => String(i.course) === String(course._id));
      if (exists) {
        return res.status(409).json({
          success: false,
          message: 'This course is already in your cart.',
        });
      }
      cart.items.push({ course: course._id });
      await cart.save();
    }

    const courses = await loadPublishedCoursesByIds(cart.items.map((i) => i.course));
    const summary = await buildPricingSummary({
      courses,
      couponCode: cart.appliedCouponCode,
      userId: req.user._id,
    });

    res.status(201).json({ success: true, message: 'Course added to cart.', data: summary });
  } catch (error) {
    next(error);
  }
};

exports.removeFromCart = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Invalid courseId.' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(200).json({
        success: true,
        data: await buildPricingSummary({ courses: [], userId: req.user._id }),
      });
    }

    cart.items = cart.items.filter((i) => String(i.course) !== String(courseId));
    if (cart.items.length === 0) cart.appliedCouponCode = null;
    await cart.save();

    const courses = await loadPublishedCoursesByIds(cart.items.map((i) => i.course));
    const summary = await buildPricingSummary({
      courses,
      couponCode: cart.appliedCouponCode,
      userId: req.user._id,
    });

    res.status(200).json({ success: true, message: 'Course removed from cart.', data: summary });
  } catch (error) {
    next(error);
  }
};

exports.applyCoupon = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const { code } = req.body;
    if (!code || !String(code).trim()) {
      return res.status(400).json({ success: false, message: 'Coupon code is required.' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    const courses = await loadPublishedCoursesByIds((cart?.items || []).map((i) => i.course));
    if (courses.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    const check = await validateAndCalculateCoupon({
      code,
      courses,
      userId: req.user._id,
    });

    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.reason });
    }

    cart.appliedCouponCode = check.coupon.code;
    await cart.save();

    const summary = await buildPricingSummary({
      courses,
      couponCode: cart.appliedCouponCode,
      userId: req.user._id,
    });

    res.status(200).json({ success: true, message: 'Coupon applied.', data: summary });
  } catch (error) {
    next(error);
  }
};

exports.removeCoupon = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.appliedCouponCode = null;
      await cart.save();
    }

    const courses = await loadPublishedCoursesByIds((cart?.items || []).map((i) => i.course));
    const summary = await buildPricingSummary({ courses, couponCode: null, userId: req.user._id });

    res.status(200).json({ success: true, message: 'Coupon removed.', data: summary });
  } catch (error) {
    next(error);
  }
};

exports.validateStatelessCart = async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;

    // Intentionally ignore any client-supplied prices or discount amounts
    const { courseIds = [], couponCode = null } = req.body;
    const uniqueIds = Array.from(new Set(Array.isArray(courseIds) ? courseIds : []));
    const courses = await loadPublishedCoursesByIds(uniqueIds);

    const summary = await buildPricingSummary({
      courses,
      couponCode,
      userId: req.user?._id || null,
    });

    res.status(200).json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
};
