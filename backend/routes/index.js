const express = require('express');
const mongoose = require('mongoose');
const courseRoutes = require('./courseRoutes');
const contactRoutes = require('./contactRoutes');
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const cartRoutes = require('./cartRoutes');
const checkoutRoutes = require('./checkoutRoutes');
const paymentRoutes = require('./paymentRoutes');
const downloadRoutes = require('./downloadRoutes');
const adminRoutes = require('./adminRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const state = mongoose.connection.readyState;
  const databaseStatus =
    state === 1
      ? 'connected'
      : !process.env.MONGODB_URI
      ? 'configuration_required'
      : dbStateMap[state] || 'disconnected';

  res.status(200).json({
    success: true,
    service: 'softoria-courses-api',
    timestamp: new Date().toISOString(),
    database: databaseStatus,
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/courses', courseRoutes);
router.use('/contact', contactRoutes);
router.use('/cart', cartRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/payments', paymentRoutes);
router.use('/downloads', downloadRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
