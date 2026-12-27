const mongoose = require('mongoose');
const User = require('../models/User');
const Order = require('../models/Order');
const Download = require('../models/Download');
const Course = require('../models/Course');

exports.getProfile = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      createdAt: req.user.createdAt,
    },
  });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Name is required.' });
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name: String(name).trim().slice(0, 100) },
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Profile updated.',
      data: {
        id: updated._id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getDashboardOverview = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const [paidOrders, recentDownloads] = await Promise.all([
      Order.find({ user: req.user._id, paymentStatus: 'paid' })
        .sort({ createdAt: -1 })
        .lean(),
      Download.find({ user: req.user._id })
        .populate('course', 'title slug')
        .sort({ downloadedAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const purchasedCourseIds = new Set();
    paidOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        if (it.course) purchasedCourseIds.add(String(it.course));
      });
    });

    res.status(200).json({
      success: true,
      data: {
        totalCourses: purchasedCourseIds.size,
        recentOrders: paidOrders.slice(0, 5),
        recentDownloads,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyCourses = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const paidOrders = await Order.find({ user: req.user._id, paymentStatus: 'paid' })
      .sort({ createdAt: -1 })
      .lean();

    const courseMap = new Map();
    paidOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const cid = String(item.course);
        if (!courseMap.has(cid)) {
          courseMap.set(cid, order.createdAt);
        }
      });
    });

    const courses = await Course.find({ _id: { $in: Array.from(courseMap.keys()) } })
      .select('title slug shortDescription thumbnail difficulty pageCount pdfFiles +pdfFileReference')
      .lean();

    const result = courses.map(({ pdfFileReference, pdfFiles, ...c }) => ({
      ...c,
      hasLegacyPdf: Boolean(pdfFileReference),
      pdfFiles: [...(pdfFiles || [])]
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((p) => ({
          _id: p._id,
          title: p.title,
          fileSize: p.fileSize || 0,
          uploadedAt: p.uploadedAt,
        })),
      purchasedAt: courseMap.get(String(c._id)),
    }));

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

exports.getMyOrders = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

exports.getMyDownloads = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const downloads = await Download.find({ user: req.user._id })
      .populate('course', 'title slug')
      .sort({ downloadedAt: -1 })
      .lean();

    res.status(200).json({ success: true, data: downloads });
  } catch (error) {
    next(error);
  }
};
