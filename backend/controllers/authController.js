const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const { sendEmail } = require('../utils/emailService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ensureDbAndSecret = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database connection is not configured or unavailable.',
    });
    return false;
  }
  if (!process.env.JWT_SECRET) {
    res.status(500).json({
      success: false,
      message: 'Authentication configuration is incomplete.',
    });
    return false;
  }
  return true;
};

const getCookieOptions = (maxAge) => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
};

const setAuthCookie = (res, user, rememberMe = false) => {
  const expiresIn = rememberMe ? '30d' : '7d';
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  const token = jwt.sign(
    { id: user._id, role: user.role, tokenVersion: user.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn }
  );

  res.cookie('token', token, getCookieOptions(maxAge));
};

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  emailVerified: user.emailVerified,
  createdAt: user.createdAt,
});

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword, acceptTerms } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and confirm password are required.',
      });
    }
    if (!EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }
    if (!acceptTerms) {
      return res.status(400).json({
        success: false,
        message: 'You must accept the Terms & Conditions.',
      });
    }

    if (!ensureDbAndSecret(res)) return;

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 12);
    // Always enforce role: 'customer' on public registration
    const user = await User.create({
      name: String(name).trim().slice(0, 100),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'customer',
    });

    setAuthCookie(res, user, false);
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    if (!ensureDbAndSecret(res)) return;

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been disabled. Please contact support.',
      });
    }

    setAuthCookie(res, user, Boolean(rememberMe));
    res.status(200).json({
      success: true,
      message: 'Login successful.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

exports.logout = async (req, res) => {
  try {
    let token = req.cookies?.token;
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (token && process.env.JWT_SECRET && mongoose.connection.readyState === 1) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded?.id) {
          await User.findByIdAndUpdate(decoded.id, { $inc: { tokenVersion: 1 } });
        }
      } catch {
        // Token already invalid/expired; still clear cookie below
      }
    }
  } finally {
    res.clearCookie('token', getCookieOptions());
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  }
};

exports.getMe = (req, res) => {
  res.status(200).json({ success: true, user: sanitizeUser(req.user) });
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password, new password, and confirm password are required.',
      });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'New passwords do not match.' });
    }

    if (!ensureDbAndSecret(res)) return;

    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await bcrypt.compare(String(currentPassword), user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = await bcrypt.hash(String(newPassword), 12);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();
    setAuthCookie(res, user, false);

    res.status(200).json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'Valid email is required.' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database connection is not configured or unavailable.',
      });
    }

    const genericMsg =
      'If an account with that email exists, a password reset link has been sent.';
    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).lean();

    if (!user) {
      return res.status(200).json({ success: true, message: genericMsg });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await PasswordReset.create({
      user: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      used: false,
    });

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request — Softoria Courses',
      text: `Reset your password using this link (valid for 15 minutes): ${resetUrl}`,
      html: `<p>Click the link below to reset your password (valid for 15 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
    });

    res.status(200).json({ success: true, message: genericMsg });
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    if (!token || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token, new password, and confirm password are required.',
      });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database connection is not configured or unavailable.',
      });
    }

    const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
    const resetRecord = await PasswordReset.findOne({
      tokenHash,
      used: false,
      expiresAt: { $gt: new Date() },
    });

    if (!resetRecord) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token.',
      });
    }

    const user = await User.findById(resetRecord.user).select('+password');
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid reset request.' });
    }

    user.password = await bcrypt.hash(String(newPassword), 12);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    resetRecord.used = true;
    await resetRecord.save();

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (error) {
    next(error);
  }
};
