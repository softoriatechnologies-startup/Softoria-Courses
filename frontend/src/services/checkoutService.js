import api from './api';

export const checkoutService = {
  prepare: () => api.post('/checkout/prepare').then((r) => r.data),
};
