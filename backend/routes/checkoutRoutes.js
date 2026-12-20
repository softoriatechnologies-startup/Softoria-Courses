const express = require('express');
const rateLimit = require('express-rate-limit');
const { prepareCheckout } = require('../controllers/checkoutController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/prepare', protect, checkoutLimiter, prepareCheckout);

module.exports = router;
