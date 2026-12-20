const express = require('express');
const {
  getCourses,
  getFeaturedCourses,
  getCategories,
  getCourseBySlug,
  getCoursePreview,
  streamPreviewPdf,
} = require('../controllers/courseController');

const router = express.Router();

router.get('/', getCourses);
router.get('/featured', getFeaturedCourses);
router.get('/categories', getCategories);
router.get('/:slug/preview', getCoursePreview);
router.get('/:slug/preview-file', streamPreviewPdf);
router.get('/:slug', getCourseBySlug);

module.exports = router;
