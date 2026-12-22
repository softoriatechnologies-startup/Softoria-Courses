const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const cloudinary = require('cloudinary').v2;

const privateUploadsDir = path.resolve(__dirname, '..', 'private_uploads');
const privatePreviewsDir = path.resolve(privateUploadsDir, 'previews');

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
};

const isCloudinaryRef = (fileReference) =>
  typeof fileReference === 'string' && fileReference.startsWith('cloudinary:');

const uploadPdfToStorage = async (localFilePath, { folder = 'softoria-courses/pdfs', publicId }) => {
  if (!isCloudinaryConfigured()) {
    return path.basename(localFilePath);
  }

  configureCloudinary();
  const result = await cloudinary.uploader.upload(localFilePath, {
    resource_type: 'raw',
    type: 'authenticated',
    folder,
    public_id: publicId,
    overwrite: true,
  });

  if (fs.existsSync(localFilePath)) {
    await fs.promises.unlink(localFilePath).catch(() => {});
  }

  return `cloudinary:${result.public_id}`;
};

const getCloudinarySignedUrl = (fileReference) => {
  if (!isCloudinaryRef(fileReference) || !isCloudinaryConfigured()) {
    return null;
  }
  configureCloudinary();
  const publicId = fileReference.slice('cloudinary:'.length);
  return cloudinary.utils.private_download_url(publicId, '', {
    resource_type: 'raw',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 120,
  });
};

const streamCloudinaryPdf = async (fileReference, res, next, { contentDisposition, cacheControl }) => {
  const signedUrl = getCloudinarySignedUrl(fileReference);
  if (!signedUrl) {
    return res.status(503).json({
      success: false,
      message: 'Cloud PDF storage is not configured.',
    });
  }

  const upstream = await fetch(signedUrl);
  if (!upstream.ok || !upstream.body) {
    return res.status(404).json({
      success: false,
      message: 'Course PDF file could not be retrieved from cloud storage.',
    });
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', contentDisposition);
  const contentLength = upstream.headers.get('content-length');
  if (contentLength) res.setHeader('Content-Length', contentLength);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', cacheControl);

  const nodeStream = Readable.fromWeb(upstream.body);
  nodeStream.on('error', (err) => {
    if (!res.headersSent) next(err);
    else res.destroy();
  });
  nodeStream.pipe(res);
};

const resolveSafePrivatePath = (fileReference, baseDir = privateUploadsDir) => {
  if (!fileReference || typeof fileReference !== 'string' || isCloudinaryRef(fileReference)) {
    return null;
  }
  const trimmed = fileReference.trim();
  // Reject any directory separators or traversal sequences
  if (!trimmed || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) {
    return null;
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, trimmed);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
};

const verifyPdfMagicBytes = async (filePath) => {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(5);
    const { bytesRead } = await handle.read(buffer, 0, 5, 0);
    return bytesRead === 5 && buffer.toString('ascii') === '%PDF-';
  } finally {
    await handle.close();
  }
};

const sanitizeDownloadFilename = (slugOrTitle) => {
  const clean = String(slugOrTitle || 'course')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `Softoria-${clean || 'course'}.pdf`;
};

module.exports = {
  privateUploadsDir,
  privatePreviewsDir,
  isCloudinaryConfigured,
  isCloudinaryRef,
  uploadPdfToStorage,
  streamCloudinaryPdf,
  resolveSafePrivatePath,
  verifyPdfMagicBytes,
  sanitizeDownloadFilename,
};
