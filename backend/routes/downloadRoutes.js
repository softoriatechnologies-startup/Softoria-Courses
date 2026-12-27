const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  downloadCoursePdf,
  downloadCoursePdfById,
  getDownloadHistory,
} = require('../controllers/downloadController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const downloadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many download requests. Please try again later.' },
});

router.use(protect);
router.get('/history', getDownloadHistory);
router.get('/my-downloads', getDownloadHistory);
router.get('/:courseId', downloadLimiter, downloadCoursePdf);
router.get('/:courseId/:pdfId', downloadLimiter, downloadCoursePdfById);

module.exports = router;
