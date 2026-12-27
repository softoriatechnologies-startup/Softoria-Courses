import api from './api';

const saveBlobAsPdf = (data, filename) => {
  const blob = new Blob([data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

const toSafePdfFilename = (label) => {
  const clean = String(label || 'course')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `Softoria-${clean || 'course'}.pdf`;
};

export const downloadService = {
  downloadCoursePdf: async (courseId, slug) => {
    const response = await api.get(`/downloads/${courseId}`, {
      responseType: 'blob',
    });
    saveBlobAsPdf(response.data, toSafePdfFilename(slug));
  },
  downloadCoursePdfItem: async (courseId, pdfId, slug, pdfTitle) => {
    const response = await api.get(`/downloads/${courseId}/${pdfId}`, {
      responseType: 'blob',
    });
    saveBlobAsPdf(response.data, toSafePdfFilename(`${slug || 'course'}-${pdfTitle || 'file'}`));
  },
};
