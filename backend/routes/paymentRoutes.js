const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  createPaymentOrder,
  verifyPayment,
  cancelPendingOrder,
  getOrderStatus,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(protect, paymentLimiter);
router.post('/create-order', createPaymentOrder);
router.post('/verify', verifyPayment);
router.post('/cancel', cancelPendingOrder);
router.get('/order-status/:orderId', getOrderStatus);

module.exports = router;
