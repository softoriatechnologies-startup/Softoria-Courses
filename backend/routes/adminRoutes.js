const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadCoursePdf, uploadPreviewPdf } = require('../middleware/uploadMiddleware');
const { getDashboardStats } = require('../controllers/adminOverviewController');
const {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  togglePublishCourse,
  uploadCoursePdfFile,
  addCoursePdfFile,
  removeCoursePdfFile,
  uploadPreviewPdfFile,
  deleteCourse,
} = require('../controllers/adminCourseController');
const {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/adminCategoryController');
const {
  listCustomers,
  getCustomerDetails,
  toggleCustomerStatus,
  grantCourseToCustomer,
  revokeCourseFromCustomer,
  listOrders,
  listPayments,
  listCoupons,
  createCoupon,
  toggleCouponStatus,
  listDownloads,
  listMessages,
  updateMessageStatus,
  listActivityLogs,
} = require('../controllers/adminOperationsController');

const router = express.Router();

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(protect, authorize('admin'), adminLimiter);

router.get('/check', (req, res) => {
  res.status(200).json({ success: true, message: 'Admin access verified.' });
});
router.get('/dashboard', getDashboardStats);

// Courses
router.get('/courses', listCourses);
router.get('/courses/:id', getCourseById);
router.post('/courses', createCourse);
router.put('/courses/:id', updateCourse);
router.patch('/courses/:id/publish', togglePublishCourse);
router.post('/courses/:id/upload-pdf', uploadCoursePdf.single('pdf'), uploadCoursePdfFile);
router.post('/courses/:id/pdfs', uploadCoursePdf.single('pdf'), addCoursePdfFile);
router.delete('/courses/:id/pdfs/:pdfId', removeCoursePdfFile);
router.post('/courses/:id/upload-preview', uploadPreviewPdf.single('pdf'), uploadPreviewPdfFile);
router.delete('/courses/:id', deleteCourse);

// Categories
router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Customers
router.get('/customers', listCustomers);
router.get('/customers/:id', getCustomerDetails);
router.patch('/customers/:id/status', toggleCustomerStatus);
router.post('/customers/:id/courses', grantCourseToCustomer);
router.delete('/customers/:id/courses/:courseId', revokeCourseFromCustomer);

// Orders & Payments (read-only)
router.get('/orders', listOrders);
router.get('/payments', listPayments);

// Coupons
router.get('/coupons', listCoupons);
router.post('/coupons', createCoupon);
router.patch('/coupons/:id/status', toggleCouponStatus);

// Downloads, Messages & Activity Logs
router.get('/downloads', listDownloads);
router.get('/messages', listMessages);
router.patch('/messages/:id/status', updateMessageStatus);
router.get('/activity', listActivityLogs);

module.exports = router;
