import api from './api';

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  // Courses
  listCourses: (params = {}) => api.get('/admin/courses', { params }).then((r) => r.data),
  getCourse: (id) => api.get(`/admin/courses/${id}`).then((r) => r.data),
  createCourse: (payload) => api.post('/admin/courses', payload).then((r) => r.data),
  updateCourse: (id, payload) => api.put(`/admin/courses/${id}`, payload).then((r) => r.data),
  togglePublish: (id, isPublished) =>
    api.patch(`/admin/courses/${id}/publish`, { isPublished }).then((r) => r.data),
  uploadPdf: (id, file) => {
    const fd = new FormData();
    fd.append('pdf', file);
    return api.post(`/admin/courses/${id}/upload-pdf`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  uploadCoursePdfItem: (id, file, title = '') => {
    const fd = new FormData();
    fd.append('pdf', file);
    if (title) fd.append('title', title);
    return api.post(`/admin/courses/${id}/pdfs`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  deleteCoursePdfItem: (id, pdfId) =>
    api.delete(`/admin/courses/${id}/pdfs/${pdfId}`).then((r) => r.data),
  uploadPreviewPdf: (id, file) => {
    const fd = new FormData();
    fd.append('pdf', file);
    return api.post(`/admin/courses/${id}/upload-preview`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  deleteCourse: (id) => api.delete(`/admin/courses/${id}`).then((r) => r.data),
  // Categories
  listCategories: (params = {}) => api.get('/admin/categories', { params }).then((r) => r.data),
  createCategory: (payload) => api.post('/admin/categories', payload).then((r) => r.data),
  updateCategory: (id, payload) => api.put(`/admin/categories/${id}`, payload).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`).then((r) => r.data),
  // Customers
  listCustomers: (params = {}) => api.get('/admin/customers', { params }).then((r) => r.data),
  getCustomer: (id) => api.get(`/admin/customers/${id}`).then((r) => r.data),
  toggleCustomerStatus: (id, isActive) =>
    api.patch(`/admin/customers/${id}/status`, { isActive }).then((r) => r.data),
  grantCustomerCourse: (customerId, courseId) =>
    api.post(`/admin/customers/${customerId}/courses`, { courseId }).then((r) => r.data),
  revokeCustomerCourse: (customerId, courseId) =>
    api.delete(`/admin/customers/${customerId}/courses/${courseId}`).then((r) => r.data),
  // Orders & Payments
  listOrders: (params = {}) => api.get('/admin/orders', { params }).then((r) => r.data),
  listPayments: (params = {}) => api.get('/admin/payments', { params }).then((r) => r.data),
  // Coupons
  listCoupons: () => api.get('/admin/coupons').then((r) => r.data),
  createCoupon: (payload) => api.post('/admin/coupons', payload).then((r) => r.data),
  toggleCouponStatus: (id, isActive) =>
    api.patch(`/admin/coupons/${id}/status`, { isActive }).then((r) => r.data),
  // Downloads, Messages & Activity
  listDownloads: (params = {}) => api.get('/admin/downloads', { params }).then((r) => r.data),
  listMessages: (params = {}) => api.get('/admin/messages', { params }).then((r) => r.data),
  updateMessageStatus: (id, status) =>
    api.patch(`/admin/messages/${id}/status`, { status }).then((r) => r.data),
  listActivity: (params = {}) => api.get('/admin/activity', { params }).then((r) => r.data),
};
