import api from './api';

export const courseService = {
  getCourses: (params = {}) => api.get('/courses', { params }).then((r) => r.data),
  getFeatured: () => api.get('/courses/featured').then((r) => r.data),
  getCategories: () => api.get('/courses/categories').then((r) => r.data),
  getBySlug: (slug) => api.get(`/courses/${slug}`).then((r) => r.data),
  getPreview: (slug) => api.get(`/courses/${slug}/preview`).then((r) => r.data),
};
