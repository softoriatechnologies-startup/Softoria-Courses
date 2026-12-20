const mongoose = require('mongoose');
const Course = require('../models/Course');
const User = require('../models/User');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Download = require('../models/Download');
const AdminActivityLog = require('../models/AdminActivityLog');

exports.getDashboardStats = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const [
      totalCourses,
      publishedCourses,
      totalCustomers,
      totalOrders,
      successfulPayments,
      pendingPayments,
      totalDownloads,
      revenueAgg,
      revenueOverTime,
      topCourses,
      recentOrders,
      recentCustomers,
      recentActivity,
    ] = await Promise.all([
      Course.countDocuments(),
      Course.countDocuments({ isPublished: true }),
      User.countDocuments({ role: 'customer' }),
      Order.countDocuments(),
      Payment.countDocuments({ status: 'captured' }),
      Payment.countDocuments({ status: 'created' }),
      Download.countDocuments({ downloadStatus: 'success' }),
      Order.aggregate([
        { $match: { paymentStatus: 'paid', orderStatus: 'confirmed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: 'paid', orderStatus: 'confirmed' } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt', timezone: 'UTC' } },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: 'paid', orderStatus: 'confirmed' } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.course',
            title: { $first: '$items.title' },
            salesCount: { $sum: 1 },
            revenue: { $sum: '$items.priceAtPurchase' },
          },
        },
        { $sort: { salesCount: -1, revenue: -1 } },
        { $limit: 5 },
      ]),
      Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      User.find({ role: 'customer' })
        .select('name email isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      AdminActivityLog.find()
        .populate('admin', 'name email')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalCourses,
          publishedCourses,
          unpublishedCourses: Math.max(0, totalCourses - publishedCourses),
          totalCustomers,
          totalOrders,
          successfulPayments,
          pendingPayments,
          totalDownloads,
          totalRevenue: revenueAgg[0]?.totalRevenue || 0,
        },
        revenueOverTime,
        topCourses,
        recentOrders,
        recentCustomers,
        recentActivity,
      },
    });
  } catch (error) {
    next(error);
  }
};
