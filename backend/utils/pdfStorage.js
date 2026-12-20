const fs = require('fs');
const path = require('path');

const privateUploadsDir = path.resolve(__dirname, '..', 'private_uploads');
const privatePreviewsDir = path.resolve(privateUploadsDir, 'previews');

const resolveSafePrivatePath = (fileReference, baseDir = privateUploadsDir) => {
  if (!fileReference || typeof fileReference !== 'string') {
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
  resolveSafePrivatePath,
  verifyPdfMagicBytes,
  sanitizeDownloadFilename,
};
