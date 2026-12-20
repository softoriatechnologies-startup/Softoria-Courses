const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  getCart,
  addToCart,
  removeFromCart,
  applyCoupon,
  removeCoupon,
  validateStatelessCart,
} = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const cartLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/validate', cartLimiter, validateStatelessCart);

router.use(protect, cartLimiter);
router.get('/', getCart);
router.post('/items', addToCart);
router.delete('/items/:courseId', removeFromCart);
router.post('/coupon', applyCoupon);
router.delete('/coupon', removeCoupon);

module.exports = router;
