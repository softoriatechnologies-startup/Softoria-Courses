const express = require('express');
const {
  getProfile,
  updateProfile,
  getDashboardOverview,
  getMyCourses,
  getMyOrders,
  getMyDownloads,
} = require('../controllers/customerController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/overview', getDashboardOverview);
router.get('/my-courses', getMyCourses);
router.get('/my-orders', getMyOrders);
router.get('/my-downloads', getMyDownloads);

module.exports = router;
