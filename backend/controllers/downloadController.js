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
      .select('+pdfFileReference title slug')
      .lean();

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or unavailable.',
      });
    }

    let authorizedOrder = null;
    if (req.user.role !== 'admin') {
      authorizedOrder = await Order.findOne({
        user: req.user._id,
        paymentStatus: 'paid',
        orderStatus: 'confirmed',
        'items.course': course._id,
      })
        .sort({ createdAt: -1 })
        .lean();

      if (!authorizedOrder) {
        return res.status(403).json({
          success: false,
          message: 'You do not have an active paid purchase for this course.',
        });
      }

      const maxDownloads = getMaxDownloadsPerOrder();
      const usedDownloads = await Download.countDocuments({
        user: req.user._id,
        course: course._id,
        order: authorizedOrder._id,
        downloadStatus: 'success',
      });

      if (usedDownloads >= maxDownloads) {
        return res.status(429).json({
          success: false,
          message: `Download limit (${maxDownloads}) reached for this order.`,
        });
      }
    }

    const downloadName = sanitizeDownloadFilename(course.slug || course.title);

    res.on('finish', () => {
      if (authorizedOrder && res.statusCode < 400) {
        Download.create({
          user: req.user._id,
          course: course._id,
          order: authorizedOrder._id,
          downloadedAt: new Date(),
          downloadStatus: 'success',
        }).catch(() => {});
      }
    });

    if (isCloudinaryRef(course.pdfFileReference)) {
      return await streamCloudinaryPdf(course.pdfFileReference, res, next, {
        contentDisposition: `attachment; filename="${downloadName}"`,
        cacheControl: 'no-store',
      });
    }

    const safePath = resolveSafePrivatePath(course.pdfFileReference);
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
