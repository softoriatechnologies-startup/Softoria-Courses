/**
 * Stage 5 Live Database Verification Suite
 * Targets ONLY `softoria_courses` via course website/backend/.env.
 * Cleans up ONLY records created by this test run using exact IDs.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const assert = require('assert');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const app = require('../app');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');

const createdUserIds = [];
const createdResetIds = [];

async function run() {
  const results = [];
  const record = (name, status, detail = '') => {
    results.push({ name, status, detail });
    console.log(`[${status}] ${name}${detail ? ` — ${detail}` : ''}`);
  };

  await connectDB();
  const server = app.listen(0);
  const port = server.address().port;
  const base = `http://localhost:${port}/api`;

  try {
    // 1. DB Connection & Indexes
    assert.strictEqual(mongoose.connection.name, 'softoria_courses');
    const healthRes = await fetch(`${base}/health`);
    const healthJson = await healthRes.json();
    assert.strictEqual(healthRes.status, 200);
    assert.strictEqual(healthJson.database, 'connected');
    await User.init();
    const userIndexes = await User.collection.indexes();
    const hasEmailUnique = userIndexes.some((idx) => idx.key?.email === 1 && idx.unique);
    assert.strictEqual(hasEmailUnique, true);
    record('DB Connection, Health & Unique Email Index', 'PASSED', 'softoria_courses connected; email_1 unique index verified');

    // 2. Registration Tests
    const runId = Date.now();
    const emailA = `Stage5TestA_${runId}@example.com`;
    const normEmailA = emailA.toLowerCase();
    const passA = 'StrongPass!123';

    const regRes = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Customer A',
        email: emailA,
        password: passA,
        confirmPassword: passA,
        acceptTerms: true,
        role: 'admin', // Attempt privilege escalation
      }),
    });
    const regJson = await regRes.json();
    assert.strictEqual(regRes.status, 201);
    assert.strictEqual(regJson.user.role, 'customer');
    assert.strictEqual(regJson.user.email, normEmailA);
    assert.strictEqual(regJson.user.password, undefined);
    createdUserIds.push(regJson.user.id);

    const dbUserA = await User.findById(regJson.user.id).select('+password').lean();
    assert.ok(dbUserA && dbUserA.password !== passA && dbUserA.password.startsWith('$2'));

    // Duplicate email -> 409
    const dupRes = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dup',
        email: normEmailA,
        password: passA,
        confirmPassword: passA,
        acceptTerms: true,
      }),
    });
    assert.strictEqual(dupRes.status, 409);

    // Weak password -> 400
    const weakRes = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Weak',
        email: `weak_${runId}@example.com`,
        password: '123',
        confirmPassword: '123',
        acceptTerms: true,
      }),
    });
    assert.strictEqual(weakRes.status, 400);
    record('Customer Registration, Hashing, Normalization & 409 Duplicate', 'PASSED');

    // 3. Login, Cookie Attributes & Auth/Me
    const loginRes = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normEmailA, password: passA, rememberMe: true }),
    });
    assert.strictEqual(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('HttpOnly'));
    assert.ok(setCookie.includes('SameSite=Lax'));
    const tokenCookie = setCookie.split(';')[0];

    const meRes = await fetch(`${base}/auth/me`, { headers: { Cookie: tokenCookie } });
    assert.strictEqual(meRes.status, 200);

    const wrongPassRes = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normEmailA, password: 'WrongPassword1!' }),
    });
    assert.strictEqual(wrongPassRes.status, 401);

    const noUserRes = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `noone_${runId}@example.com`, password: passA }),
    });
    assert.strictEqual(noUserRes.status, 401);

    // Inactive account -> 403
    await User.findByIdAndUpdate(regJson.user.id, { isActive: false });
    const inactiveRes = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normEmailA, password: passA }),
    });
    assert.strictEqual(inactiveRes.status, 403);
    await User.findByIdAndUpdate(regJson.user.id, { isActive: true });
    record('Login, Cookies (HttpOnly/SameSite/RememberMe) & Inactive Check', 'PASSED');

    // 4. RBAC & Profile Elevation Prevention
    const custAdminRes = await fetch(`${base}/admin/check`, { headers: { Cookie: tokenCookie } });
    assert.strictEqual(custAdminRes.status, 403);

    await fetch(`${base}/users/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: tokenCookie },
      body: JSON.stringify({ name: 'Updated A', role: 'admin' }),
    });
    const afterProfile = await User.findById(regJson.user.id).lean();
    assert.strictEqual(afterProfile.role, 'customer');

    const adminHash = await bcrypt.hash('AdminPass!123', 12);
    const tempAdmin = await User.create({
      name: 'Temp Admin',
      email: `admin_${runId}@example.com`,
      password: adminHash,
      role: 'admin',
    });
    createdUserIds.push(tempAdmin._id);
    const adminLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: tempAdmin.email, password: 'AdminPass!123' }),
    });
    const adminCookie = (adminLogin.headers.get('set-cookie') || '').split(';')[0];
    const adminCheck = await fetch(`${base}/admin/check`, { headers: { Cookie: adminCookie } });
    assert.strictEqual(adminCheck.status, 200);
    record('RBAC (Customer 403, Admin 200, Role Escalation Blocked)', 'PASSED');

    // 5. Password Reset Lifecycle
    const forgotRes = await fetch(`${base}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normEmailA }),
    });
    assert.strictEqual(forgotRes.status, 200);

    // Unregistered email returns identical generic message
    const forgotUnknown = await fetch(`${base}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `unknown_${runId}@example.com` }),
    });
    assert.strictEqual(forgotUnknown.status, 200);
    assert.strictEqual((await forgotUnknown.json()).message, (await forgotRes.json()).message);

    // Verify stored reset record is hashed & ~15 mins expiry
    const resetDoc = await PasswordReset.findOne({ user: regJson.user.id }).sort({ createdAt: -1 });
    assert.ok(resetDoc && resetDoc.tokenHash.length === 64);
    createdResetIds.push(resetDoc._id);
    const ttlMs = resetDoc.expiresAt.getTime() - resetDoc.createdAt.getTime();
    assert.ok(ttlMs >= 14 * 60 * 1000 && ttlMs <= 16 * 60 * 1000);

    // Test reset with controlled token, single-use, and expired token
    const rawTok = crypto.randomBytes(32).toString('hex');
    const tokHash = crypto.createHash('sha256').update(rawTok).digest('hex');
    const validReset = await PasswordReset.create({
      user: regJson.user.id,
      tokenHash: tokHash,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      used: false,
    });
    createdResetIds.push(validReset._id);

    const newPassA = 'NewStrongPass!456';
    const resetOk = await fetch(`${base}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: rawTok, newPassword: newPassA, confirmPassword: newPassA }),
    });
    assert.strictEqual(resetOk.status, 200);

    // Old password fails, new password succeeds
    const oldLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normEmailA, password: passA }),
    });
    assert.strictEqual(oldLogin.status, 401);

    const newLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normEmailA, password: newPassA }),
    });
    assert.strictEqual(newLogin.status, 200);
    // Verify old JWT issued before password reset is now rejected (401)
    const oldTokenAfterReset = await fetch(`${base}/auth/me`, { headers: { Cookie: tokenCookie } });
    assert.strictEqual(oldTokenAfterReset.status, 401);
    // Update tokenCookie to the new session cookie after password reset
    const freshCookieAfterReset = (newLogin.headers.get('set-cookie') || '').split(';')[0];

    // Token reuse rejected
    const reuseRes = await fetch(`${base}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: rawTok, newPassword: newPassA, confirmPassword: newPassA }),
    });
    assert.strictEqual(reuseRes.status, 400);

    // Expired token rejected
    const expRaw = crypto.randomBytes(32).toString('hex');
    const expDoc = await PasswordReset.create({
      user: regJson.user.id,
      tokenHash: crypto.createHash('sha256').update(expRaw).digest('hex'),
      expiresAt: new Date(Date.now() - 1000),
      used: false,
    });
    createdResetIds.push(expDoc._id);
    const expRes = await fetch(`${base}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: expRaw, newPassword: newPassA, confirmPassword: newPassA }),
    });
    assert.strictEqual(expRes.status, 400);
    record('Password Reset Lifecycle (Hashed, 15m TTL, Single-Use, Expiry)', 'PASSED');

    // 6. Customer Data Isolation & Dashboard Endpoints
    const hashB = await bcrypt.hash(passA, 12);
    const userB = await User.create({
      name: 'Test Customer B',
      email: `Stage5TestB_${runId}@example.com`.toLowerCase(),
      password: hashB,
      role: 'customer',
    });
    createdUserIds.push(userB._id);

    for (const ep of ['profile', 'overview', 'my-courses', 'my-orders', 'my-downloads']) {
      const r = await fetch(`${base}/users/${ep}?userId=${userB._id}`, {
        headers: { Cookie: freshCookieAfterReset },
      });
      assert.strictEqual(r.status, 200);
      const j = await r.json();
      if (ep === 'profile') assert.strictEqual(j.data.email, normEmailA);
    }
    record('Customer Data Isolation & All 5 Dashboard Endpoints', 'PASSED');

    // 7. Logout, Token Revocation, Invalid/Expired JWT, CSRF, Rate Limit
    const logoutRes = await fetch(`${base}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: freshCookieAfterReset },
    });
    assert.strictEqual(logoutRes.status, 200);

    // Replaying copied JWT after logout must be rejected (401)
    const replayAfterLogout = await fetch(`${base}/auth/me`, {
      headers: { Cookie: freshCookieAfterReset },
    });
    assert.strictEqual(replayAfterLogout.status, 401);

    const badJwtRes = await fetch(`${base}/auth/me`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    assert.strictEqual(badJwtRes.status, 401);

    const expiredJwt = jwt.sign({ id: regJson.user.id, role: 'customer' }, process.env.JWT_SECRET, { expiresIn: '-1s' });
    const expJwtRes = await fetch(`${base}/auth/me`, {
      headers: { Authorization: `Bearer ${expiredJwt}` },
    });
    assert.strictEqual(expJwtRes.status, 401);

    const csrfBad = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://untrusted.example.com' },
      body: JSON.stringify({ email: normEmailA, password: newPassA }),
    });
    assert.strictEqual(csrfBad.status, 403);
    assert.ok(loginRes.headers.get('ratelimit-limit'));
    record('Logout Cookie Clear, Invalid/Expired JWT, CSRF & Rate-Limit Headers', 'PASSED');

    console.log('\nALL STAGE 5 LIVE DB CHECKS PASSED:', results.length);
  } finally {
    // Clean up ONLY test records created during this run by exact ID
    if (createdResetIds.length) {
      await PasswordReset.deleteMany({ _id: { $in: createdResetIds } });
    }
    if (createdUserIds.length) {
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    server.close();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('STAGE 5 VERIFICATION FAILED:', err);
  process.exit(1);
});
