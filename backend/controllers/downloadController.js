const fs = require('fs');
const mongoose = require('mongoose');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Download = require('../models/Download');
const {
  isCloudinaryRef,
  streamCloudinaryPdf,
  resolveSafePrivatePath,
  verifyPdfMagicBytes,
  sanitizeDownloadFilename,
} = require('../utils/pdfStorage');

const getMaxDownloadsPerOrder = () => {
  const parsed = parseInt(process.env.MAX_DOWNLOADS_PER_ORDER || '10', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
};

const authorizeDownload = async (req, res, course) => {
  if (req.user.role === 'admin') {
    return { allowed: true, authorizedOrder: null };
  }

  const authorizedOrder = await Order.findOne({
    user: req.user._id,
    paymentStatus: 'paid',
    orderStatus: 'confirmed',
    'items.course': course._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  if (!authorizedOrder) {
    res.status(403).json({
      success: false,
      message: 'You do not have an active paid purchase for this course.',
    });
    return { allowed: false, authorizedOrder: null };
  }

  const maxDownloads = getMaxDownloadsPerOrder();
  const usedDownloads = await Download.countDocuments({
    user: req.user._id,
    course: course._id,
    order: authorizedOrder._id,
    downloadStatus: 'success',
  });

  if (usedDownloads >= maxDownloads) {
    res.status(429).json({
      success: false,
      message: `Download limit (${maxDownloads}) reached for this order.`,
    });
    return { allowed: false, authorizedOrder: null };
  }

  return { allowed: true, authorizedOrder };
};

const streamAuthorizedPdf = async (
  req,
  res,
  next,
  { course, authorizedOrder, fileReference, downloadName, pdfId = null, pdfTitle = '' }
) => {
  res.on('finish', () => {
    if (authorizedOrder && res.statusCode < 400) {
      Download.create({
        user: req.user._id,
        course: course._id,
        order: authorizedOrder._id,
        pdfId,
        pdfTitle,
        downloadedAt: new Date(),
        downloadStatus: 'success',
      }).catch(() => {});
    }
  });

  if (isCloudinaryRef(fileReference)) {
    return await streamCloudinaryPdf(fileReference, res, next, {
      contentDisposition: `attachment; filename="${downloadName}"`,
      cacheControl: 'no-store',
    });
  }

  const safePath = resolveSafePrivatePath(fileReference);
  if (!safePath) {
    return res.status(404).json({
      success: false,
      message: 'Course PDF file is not configured.',
    });
  }

  let stat;
  try {
    stat = await fs.promises.stat(safePath);
  } catch {
    return res.status(404).json({
      success: false,
      message: 'Course PDF file could not be located on server.',
    });
  }

  if (!stat.isFile() || !(await verifyPdfMagicBytes(safePath))) {
    return res.status(500).json({
      success: false,
      message: 'Course PDF file failed integrity verification.',
    });
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
  res.setHeader('Content-Length', stat.size);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  const stream = fs.createReadStream(safePath);
  stream.on('error', (err) => {
    if (!res.headersSent) {
      next(err);
    } else {
      res.destroy();
    }
  });

  stream.pipe(res);
};

exports.downloadCoursePdf = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const { courseId } = req.params;
    if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: 'Invalid courseId.' });
    }

    const course = await Course.findOne({ _id: courseId, isPublished: true })
      .select('+pdfFileReference +pdfFiles.fileReference title slug pdfFiles')
      .lean();

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or unavailable.',
      });
    }

    const { allowed, authorizedOrder } = await authorizeDownload(req, res, course);
    if (!allowed) return;

    // Prefer legacy single PDF for backward compatibility; otherwise fall back to first multi-PDF item
    if (course.pdfFileReference) {
      const downloadName = sanitizeDownloadFilename(course.slug || course.title);
      return await streamAuthorizedPdf(req, res, next, {
        course,
        authorizedOrder,
        fileReference: course.pdfFileReference,
        downloadName,
      });
    }

    const sortedPdfs = [...(course.pdfFiles || [])].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
    );
    const firstPdf = sortedPdfs[0];
    if (firstPdf?.fileReference) {
      const downloadName = sanitizeDownloadFilename(
        `${course.slug || course.title}-${firstPdf.title || 'part-1'}`
      );
      return await streamAuthorizedPdf(req, res, next, {
        course,
        authorizedOrder,
        fileReference: firstPdf.fileReference,
        downloadName,
        pdfId: firstPdf._id,
        pdfTitle: firstPdf.title || '',
      });
    }

    return res.status(404).json({
      success: false,
      message: 'Course PDF file is not configured.',
    });
  } catch (error) {
    next(error);
  }
};

exports.downloadCoursePdfById = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const { courseId, pdfId } = req.params;
    if (
      !courseId ||
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !pdfId ||
      !mongoose.Types.ObjectId.isValid(pdfId)
    ) {
      return res.status(400).json({ success: false, message: 'Invalid courseId or pdfId.' });
    }

    const course = await Course.findOne({ _id: courseId, isPublished: true })
      .select('+pdfFiles.fileReference title slug pdfFiles')
      .lean();

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or unavailable.',
      });
    }

    const targetPdf = (course.pdfFiles || []).find((p) => String(p._id) === String(pdfId));
    if (!targetPdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF file not found for this course.',
      });
    }

    const { allowed, authorizedOrder } = await authorizeDownload(req, res, course);
    if (!allowed) return;

    const downloadName = sanitizeDownloadFilename(
      `${course.slug || course.title}-${targetPdf.title || 'file'}`
    );

    return await streamAuthorizedPdf(req, res, next, {
      course,
      authorizedOrder,
      fileReference: targetPdf.fileReference,
      downloadName,
      pdfId: targetPdf._id,
      pdfTitle: targetPdf.title || '',
    });
  } catch (error) {
    next(error);
  }
};

exports.getDownloadHistory = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database unavailable.' });
    }

    const history = await Download.find({ user: req.user._id })
      .populate('course', 'title slug')
      .sort({ downloadedAt: -1 })
      .lean();

    res.status(200).json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
};
