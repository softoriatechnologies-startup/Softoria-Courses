const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { privateUploadsDir, privatePreviewsDir } = require('../utils/pdfStorage');

const makeStorage = (dir) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`;
      cb(null, safeName);
    },
  });

const pdfFileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname || '').toLowerCase() === '.pdf';
  if (isPdfMime && isPdfExt) {
    cb(null, true);
  } else {
    cb(new Error('Only valid PDF files (.pdf) are allowed'), false);
  }
};

const uploadCoursePdf = multer({
  storage: makeStorage(privateUploadsDir),
  fileFilter: pdfFileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
});

const uploadPreviewPdf = multer({
  storage: makeStorage(privatePreviewsDir),
  fileFilter: pdfFileFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
});

module.exports = { uploadCoursePdf, uploadPreviewPdf, privateUploadsDir, privatePreviewsDir };
