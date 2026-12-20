const mongoose = require('mongoose');
const ContactMessage = require('../models/ContactMessage');

exports.submitContactMessage = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, subject, and message are required.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database connection is not configured or unavailable.',
      });
    }

    const created = await ContactMessage.create({
      name: String(name).trim().slice(0, 100),
      email: String(email).trim().toLowerCase(),
      subject: String(subject).trim().slice(0, 200),
      message: String(message).trim().slice(0, 3000),
    });

    res.status(201).json({
      success: true,
      message: 'Your message has been received. We will get back to you soon.',
      data: { id: created._id },
    });
  } catch (error) {
    next(error);
  }
};
