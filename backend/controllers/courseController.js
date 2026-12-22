const fs = require('fs');
const mongoose = require('mongoose');
const Course = require('../models/Course');
const Category = require('../models/Category');
const {
  privatePreviewsDir,
  isCloudinaryRef,
  streamCloudinaryPdf,
  resolveSafePrivatePath,
  verifyPdfMagicBytes,
} = require('../utils/pdfStorage');

const ensureDbConnected = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database connection is not configured or unavailable.',
    });
    return false;
  }
  return true;
};

exports.getCourses = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const {
      search = '',
      category = '',
      difficulty = '',
      minPrice,
      maxPrice,
      sort = 'newest',
      page = 1,
      limit = 9,
    } = req.query;

    const filter = { isPublished: true };

    if (search && typeof search === 'string') {
      const safeSearch = search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (safeSearch) {
        filter.$or = [
          { title: { $regex: safeSearch, $options: 'i' } },
          { shortDescription: { $regex: safeSearch, $options: 'i' } },
        ];
      }
    }

    if (category && typeof category === 'string') {
      const catDoc = await Category.findOne({ slug: category.trim().toLowerCase(), isActive: true }).lean();
      if (!catDoc) {
        return res.status(200).json({
          success: true,
          data: [],
          pagination: { total: 0, page: 1, limit: Number(limit) || 9, pages: 0 },
        });
      }
      filter.category = catDoc._id;
    }

    if (['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
      filter.difficulty = difficulty;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
        filter.price.$gte = Math.max(0, Number(minPrice));
      }
      if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
        filter.price.$lte = Math.max(0, Number(maxPrice));
      }
      if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    const sortMap = {
      newest: { createdAt: -1 },
      price_asc: { price: 1, createdAt: -1 },
      price_desc: { price: -1, createdAt: -1 },
    };
    const sortOrder = sortMap[sort] || sortMap.newest;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(24, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .select('-pdfFileReference')
        .populate('category', 'name slug')
        .sort(sortOrder)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Course.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: courses,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getFeaturedCourses = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const courses = await Course.find({ isPublished: true })
      .select('-pdfFileReference')
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    res.status(200).json({ success: true, data: courses });
  } catch (error) {
    next(error);
  }
};

exports.getCategories = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

exports.getCourseBySlug = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const slug = String(req.params.slug || '').trim().toLowerCase();
    const course = await Course.findOne({ slug, isPublished: true })
      .select('-pdfFileReference')
      .populate('category', 'name slug')
      .lean();

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const relatedCourses = await Course.find({
      _id: { $ne: course._id },
      category: course.category?._id,
      isPublished: true,
    })
      .select('title slug shortDescription thumbnail price discountPrice difficulty')
      .populate('category', 'name slug')
      .limit(3)
      .lean();

    res.status(200).json({
      success: true,
      data: { ...course, relatedCourses },
    });
  } catch (error) {
    next(error);
  }
};

exports.getCoursePreview = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const slug = String(req.params.slug || '').trim().toLowerCase();
    const course = await Course.findOne({ slug, isPublished: true })
      .select('+previewPdfReference title slug previewPages pageCount courseContents')
      .lean();

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const approvedPages = course.previewPages || [];
    if (req.query.page !== undefined) {
      const requestedPage = parseInt(req.query.page, 10);
      if (!Number.isInteger(requestedPage) || !approvedPages.includes(requestedPage)) {
        return res.status(403).json({
          success: false,
          message: 'Requested page is not approved for public preview.',
        });
      }
    }

    let previewPdfUrl = null;
    if (course.previewPdfReference) {
      if (isCloudinaryRef(course.previewPdfReference)) {
        previewPdfUrl = `/api/courses/${course.slug}/preview-file`;
      } else {
        const safePreviewPath = resolveSafePrivatePath(course.previewPdfReference, privatePreviewsDir);
        if (safePreviewPath && fs.existsSync(safePreviewPath)) {
          previewPdfUrl = `/api/courses/${course.slug}/preview-file`;
        }
      }
    }

    // Only return administrator-approved preview metadata; never expose private PDF paths
    res.status(200).json({
      success: true,
      data: {
        title: course.title,
        slug: course.slug,
        pageCount: course.pageCount,
        approvedPreviewPages: approvedPages,
        sampleTopics: (course.courseContents || []).slice(0, 6),
        previewPdfUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.streamPreviewPdf = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const slug = String(req.params.slug || '').trim().toLowerCase();
    const course = await Course.findOne({ slug, isPublished: true })
      .select('+previewPdfReference slug previewPages')
      .lean();

    if (!course || !course.previewPdfReference || !(course.previewPages || []).length) {
      return res.status(404).json({
        success: false,
        message: 'Sample preview PDF is not available for this course.',
      });
    }

    if (isCloudinaryRef(course.previewPdfReference)) {
      return await streamCloudinaryPdf(course.previewPdfReference, res, next, {
        contentDisposition: `inline; filename="${course.slug}-preview.pdf"`,
        cacheControl: 'public, max-age=300',
      });
    }

    const safePreviewPath = resolveSafePrivatePath(course.previewPdfReference, privatePreviewsDir);
    if (!safePreviewPath) {
      return res.status(404).json({ success: false, message: 'Preview file unavailable.' });
    }

    let stat;
    try {
      stat = await fs.promises.stat(safePreviewPath);
    } catch {
      return res.status(404).json({ success: false, message: 'Preview file not found.' });
    }

    if (!stat.isFile() || !(await verifyPdfMagicBytes(safePreviewPath))) {
      return res.status(500).json({ success: false, message: 'Invalid preview PDF.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${course.slug}-preview.pdf"`);
    res.setHeader('Content-Length', stat.size);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=300');

    fs.createReadStream(safePreviewPath).pipe(res);
  } catch (error) {
    next(error);
  }
};
