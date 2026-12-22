const fs = require('fs');
const mongoose = require('mongoose');
const Course = require('../models/Course');
const Order = require('../models/Order');
const { verifyPdfMagicBytes, uploadPdfToStorage } = require('../utils/pdfStorage');
const { logAdminAction } = require('../utils/adminLogger');

const safeRegex = (val) =>
  String(val || '').trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeCoursePayload = (body) => {
  const allowed = {};
  if (body.title !== undefined) allowed.title = String(body.title).trim().slice(0, 160);
  if (body.slug !== undefined) allowed.slug = String(body.slug).trim().toLowerCase();
  if (body.shortDescription !== undefined) allowed.shortDescription = String(body.shortDescription).trim().slice(0, 300);
  if (body.description !== undefined) allowed.description = String(body.description).trim();
  if (body.category !== undefined) allowed.category = body.category;
  if (body.thumbnail !== undefined) allowed.thumbnail = String(body.thumbnail).trim();
  if (body.price !== undefined) allowed.price = Math.max(0, Number(body.price));
  if (body.discountPrice !== undefined) {
    allowed.discountPrice = body.discountPrice === null || body.discountPrice === '' ? null : Math.max(0, Number(body.discountPrice));
  }
  if (['Beginner', 'Intermediate', 'Advanced'].includes(body.difficulty)) {
    allowed.difficulty = body.difficulty;
  }
  if (body.language !== undefined) allowed.language = String(body.language).trim();
  if (body.pageCount !== undefined) allowed.pageCount = Math.max(1, parseInt(body.pageCount, 10) || 1);
  if (Array.isArray(body.learningObjectives)) allowed.learningObjectives = body.learningObjectives.map((s) => String(s).trim()).filter(Boolean);
  if (Array.isArray(body.prerequisites)) allowed.prerequisites = body.prerequisites.map((s) => String(s).trim()).filter(Boolean);
  if (Array.isArray(body.courseContents)) allowed.courseContents = body.courseContents.map((s) => String(s).trim()).filter(Boolean);
  if (Array.isArray(body.previewPages)) {
    allowed.previewPages = body.previewPages.map((n) => parseInt(n, 10)).filter((n) => Number.isInteger(n) && n >= 1);
  }
  if (typeof body.isPublished === 'boolean') allowed.isPublished = body.isPublished;
  return allowed;
};

exports.listCourses = async (req, res, next) => {
  try {
    const { search = '', category = '', status = '', page = 1, limit = 15 } = req.query;
    const filter = {};
    if (search) {
      const rx = safeRegex(search);
      filter.$or = [{ title: { $regex: rx, $options: 'i' } }, { slug: { $regex: rx, $options: 'i' } }];
    }
    if (category && mongoose.Types.ObjectId.isValid(category)) filter.category = category;
    if (status === 'published') filter.isPublished = true;
    if (status === 'unpublished') filter.isPublished = false;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .select('+pdfFileReference +previewPdfReference')
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Course.countDocuments(filter),
    ]);

    const safeCourses = courses.map(({ pdfFileReference, previewPdfReference, ...rest }) => ({
      ...rest,
      hasPdf: Boolean(pdfFileReference),
      hasPreviewPdf: Boolean(previewPdfReference),
    }));

    res.status(200).json({
      success: true,
      data: safeCourses,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

exports.getCourseById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID.' });
    }
    const course = await Course.findById(req.params.id)
      .select('+pdfFileReference +previewPdfReference')
      .populate('category', 'name slug')
      .lean();
    if (!course) return res.status(404).json({ success: false, message: 'Course not found.' });

    const { pdfFileReference, previewPdfReference, ...safe } = course;
    res.status(200).json({
      success: true,
      data: { ...safe, hasPdf: Boolean(pdfFileReference), hasPreviewPdf: Boolean(previewPdfReference) },
    });
  } catch (error) {
    next(error);
  }
};

exports.createCourse = async (req, res, next) => {
  try {
    const payload = sanitizeCoursePayload(req.body);
    if (!payload.title || !payload.slug || !payload.shortDescription || !payload.description || !payload.category || payload.price === undefined) {
      return res.status(400).json({ success: false, message: 'Missing required course fields.' });
    }
    if (!mongoose.Types.ObjectId.isValid(payload.category)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const exists = await Course.findOne({ slug: payload.slug }).lean();
    if (exists) return res.status(409).json({ success: false, message: 'Course slug already exists.' });

    const created = await Course.create(payload);
    await logAdminAction({
      adminId: req.user._id,
      action: 'COURSE_CREATE',
      resourceType: 'Course',
      resourceId: created._id,
      details: { title: created.title, slug: created.slug },
    });

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

exports.updateCourse = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID.' });
    }
    const payload = sanitizeCoursePayload(req.body);
    const updated = await Course.findByIdAndUpdate(req.params.id, { $set: payload }, { new: true, runValidators: true })
      .select('-pdfFileReference -previewPdfReference')
      .lean();
    if (!updated) return res.status(404).json({ success: false, message: 'Course not found.' });

    await logAdminAction({
      adminId: req.user._id,
      action: 'COURSE_UPDATE',
      resourceType: 'Course',
      resourceId: updated._id,
      details: { title: updated.title },
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

exports.togglePublishCourse = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID.' });
    }
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found.' });

    course.isPublished = typeof req.body.isPublished === 'boolean' ? req.body.isPublished : !course.isPublished;
    await course.save();

    await logAdminAction({
      adminId: req.user._id,
      action: course.isPublished ? 'COURSE_PUBLISH' : 'COURSE_UNPUBLISH',
      resourceType: 'Course',
      resourceId: course._id,
      details: { title: course.title, isPublished: course.isPublished },
    });

    res.status(200).json({ success: true, data: { _id: course._id, isPublished: course.isPublished } });
  } catch (error) {
    next(error);
  }
};

exports.uploadCoursePdfFile = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'Invalid course ID.' });
    }
    if (!req.file) return res.status(400).json({ success: false, message: 'PDF file is required.' });

    const isPdf = await verifyPdfMagicBytes(req.file.path);
    if (!isPdf) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'Uploaded file failed PDF signature check.' });
    }

    const storedReference = await uploadPdfToStorage(req.file.path, {
      folder: 'softoria-courses/pdfs',
      publicId: `course-${req.params.id}-${Date.now()}.pdf`,
    });

    const updated = await Course.findByIdAndUpdate(
      req.params.id,
      { $set: { pdfFileReference: storedReference } },
      { new: true }
    ).select('_id title');

    if (!updated) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    await logAdminAction({
      adminId: req.user._id,
      action: 'COURSE_PDF_UPLOAD',
      resourceType: 'Course',
      resourceId: updated._id,
      details: { title: updated.title },
    });

    res.status(200).json({ success: true, message: 'Course PDF uploaded securely.', data: { hasPdf: true } });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    next(error);
  }
};

exports.uploadPreviewPdfFile = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'Invalid course ID.' });
    }
    if (!req.file) return res.status(400).json({ success: false, message: 'Preview PDF file is required.' });

    const isPdf = await verifyPdfMagicBytes(req.file.path);
    if (!isPdf) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'Uploaded file failed PDF signature check.' });
    }

    const storedReference = await uploadPdfToStorage(req.file.path, {
      folder: 'softoria-courses/previews',
      publicId: `preview-${req.params.id}-${Date.now()}.pdf`,
    });

    const updated = await Course.findByIdAndUpdate(
      req.params.id,
      { $set: { previewPdfReference: storedReference } },
      { new: true }
    ).select('_id title');

    if (!updated) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    await logAdminAction({
      adminId: req.user._id,
      action: 'COURSE_PREVIEW_PDF_UPLOAD',
      resourceType: 'Course',
      resourceId: updated._id,
      details: { title: updated.title },
    });

    res.status(200).json({ success: true, message: 'Preview PDF uploaded.', data: { hasPreviewPdf: true } });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    next(error);
  }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid course ID.' });
    }

    const hasOrders = await Order.exists({ 'items.course': req.params.id });
    if (hasOrders) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete a course with existing orders. Unpublish it instead.',
      });
    }

    const deleted = await Course.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Course not found.' });

    await logAdminAction({
      adminId: req.user._id,
      action: 'COURSE_DELETE',
      resourceType: 'Course',
      resourceId: deleted._id,
      details: { title: deleted.title },
    });

    res.status(200).json({ success: true, message: 'Course deleted.' });
  } catch (error) {
    next(error);
  }
};
