/**
 * Secure Admin Seeder for `softoria_courses`.
 * Requires explicit ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD (min 12 chars) in environment.
 * Refuses to overwrite an existing admin account.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

async function seedAdmin() {
  const email = (process.env.ADMIN_SEED_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD || '';
  const name = (process.env.ADMIN_SEED_NAME || 'Softoria Admin').trim();

  if (!email || !password) {
    console.error('Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD environment variables.');
    process.exit(1);
  }
  if (password.length < 12) {
    console.error('ADMIN_SEED_PASSWORD must be at least 12 characters long.');
    process.exit(1);
  }

  await connectDB();
  try {
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      console.error('An account with that email already exists. Refusing to overwrite.');
      process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'admin',
      isActive: true,
      emailVerified: true,
    });
    console.log('Admin account created successfully in softoria_courses.');
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin().catch((err) => {
  console.error('Admin seed failed:', err.message);
  process.exit(1);
});
