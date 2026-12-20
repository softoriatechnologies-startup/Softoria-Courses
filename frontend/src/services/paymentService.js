import api from './api';

export const paymentService = {
  createOrder: () => api.post('/payments/create-order').then((r) => r.data),
  verifyPayment: (payload) => api.post('/payments/verify', payload).then((r) => r.data),
  cancelOrder: (orderId, reason) =>
    api.post('/payments/cancel', { orderId, reason }).then((r) => r.data),
  getOrderStatus: (orderId) => api.get(`/payments/order-status/${orderId}`).then((r) => r.data),
};
