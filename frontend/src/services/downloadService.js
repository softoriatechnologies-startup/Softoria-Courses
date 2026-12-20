import api from './api';

export const downloadService = {
  downloadCoursePdf: async (courseId, slug) => {
    const response = await api.get(`/downloads/${courseId}`, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Softoria-${slug || 'course'}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
