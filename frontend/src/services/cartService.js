import api from './api';

export const cartService = {
  getCart: () => api.get('/cart').then((r) => r.data),
  addItem: (courseId) => api.post('/cart/items', { courseId }).then((r) => r.data),
  removeItem: (courseId) => api.delete(`/cart/items/${courseId}`).then((r) => r.data),
  applyCoupon: (code) => api.post('/cart/coupon', { code }).then((r) => r.data),
  removeCoupon: () => api.delete('/cart/coupon').then((r) => r.data),
  validateStateless: (courseIds, couponCode) =>
    api.post('/cart/validate', { courseIds, couponCode }).then((r) => r.data),
};
