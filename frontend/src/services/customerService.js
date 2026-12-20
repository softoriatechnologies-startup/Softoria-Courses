import api from './api';

export const customerService = {
  getOverview: () => api.get('/users/overview').then((r) => r.data),
  getMyCourses: () => api.get('/users/my-courses').then((r) => r.data),
  getMyOrders: () => api.get('/users/my-orders').then((r) => r.data),
  getMyDownloads: () => api.get('/users/my-downloads').then((r) => r.data),
  updateProfile: (name) => api.put('/users/profile', { name }).then((r) => r.data),
};
