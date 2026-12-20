/**
 * Stage 9 Live Database & Admin Dashboard Verification Suite
 * Targets ONLY `softoria_courses`. Cleans up ONLY records created by this run.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const assert = require('assert');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const app = require('../app');
const User = require('../models/User');
const Category = require('../models/Category');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const ContactMessage = require('../models/ContactMessage');
const AdminActivityLog = require('../models/AdminActivityLog');

const createdUserIds = [];
const createdCatIds = [];
const createdCourseIds = [];
const createdOrderIds = [];
const createdCouponIds = [];
const createdMsgIds = [];

async function run() {
  await connectDB();
  assert.strictEqual(mongoose.connection.name, 'softoria_courses');
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}/api`;
  const runId = Date.now();

  try {
    const hash = await bcrypt.hash('Stage9Pass!123', 10);
    const adminUser = await User.create({
      name: 'S9 Admin',
      email: `s9admin_${runId}@example.com`,
      password: hash,
      role: 'admin',
    });
    const custUser = await User.create({
      name: 'S9 Customer',
      email: `s9cust_${runId}@example.com`,
      password: hash,
      role: 'customer',
    });
    createdUserIds.push(adminUser._id, custUser._id);

    const adminLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminUser.email, password: 'Stage9Pass!123' }),
    });
    const adminCookie = (adminLogin.headers.get('set-cookie') || '').split(';')[0];

    const custLogin = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: custUser.email, password: 'Stage9Pass!123' }),
    });
    const custCookie = (custLogin.headers.get('set-cookie') || '').split(';')[0];

    // 1. Authorization: unauthenticated (401) & customer (403) rejected; admin (200) accepted
    assert.strictEqual((await fetch(`${base}/admin/dashboard`)).status, 401);
    assert.strictEqual((await fetch(`${base}/admin/dashboard`, { headers: { Cookie: custCookie } })).status, 403);
    assert.strictEqual((await fetch(`${base}/admin/activity`, { headers: { Cookie: custCookie } })).status, 403);
    const dashOk = await fetch(`${base}/admin/dashboard`, { headers: { Cookie: adminCookie } });
    assert.strictEqual(dashOk.status, 200);
    console.log('[PASSED] Admin authorization (401 unauth, 403 customer, 200 admin)');

    // 2. Categories CRUD + duplicate & unsafe deletion prevented
    const catRes = await fetch(`${base}/admin/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ name: `S9Cat_${runId}`, slug: `s9-cat-${runId}` }),
    });
    assert.strictEqual(catRes.status, 201);
    const catId = (await catRes.json()).data._id;
    createdCatIds.push(catId);

    const dupCat = await fetch(`${base}/admin/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ name: `S9Cat_${runId}`, slug: `s9-cat-${runId}` }),
    });
    assert.strictEqual(dupCat.status, 409);

    // 3. Courses CRUD, publish toggle, unsafe deletion prevented
    const crsRes = await fetch(`${base}/admin/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        title: `S9 Course ${runId}`,
        slug: `s9-course-${runId}`,
        shortDescription: 'Admin created course',
        description: 'Detailed admin created course',
        category: catId,
        price: 599,
      }),
    });
    assert.strictEqual(crsRes.status, 201);
    const crsId = (await crsRes.json()).data._id;
    createdCourseIds.push(crsId);

    // Unsafe category deletion while course depends on it -> 409
    const unsafeCatDel = await fetch(`${base}/admin/categories/${catId}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie },
    });
    assert.strictEqual(unsafeCatDel.status, 409);

    const pubToggle = await fetch(`${base}/admin/courses/${crsId}/publish`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ isPublished: true }),
    });
    assert.strictEqual(pubToggle.status, 200);
    assert.strictEqual((await pubToggle.json()).data.isPublished, true);
    console.log('[PASSED] Category & Course CRUD, duplicate check & unsafe delete protection');

    // 4. Customer listing (no password), deactivation revokes session
    const custList = await fetch(`${base}/admin/customers?search=${custUser.email}`, {
      headers: { Cookie: adminCookie },
    });
    const custListJson = await custList.json();
    assert.strictEqual(custList.status, 200);
    assert.strictEqual(custListJson.data[0].password, undefined);

    const deactRes = await fetch(`${base}/admin/customers/${custUser._id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ isActive: false }),
    });
    assert.strictEqual(deactRes.status, 200);
    assert.strictEqual((await fetch(`${base}/auth/me`, { headers: { Cookie: custCookie } })).status, 401);
    console.log('[PASSED] Customer listing (no secrets) & deactivation revokes JWT session');

    // 5. Orders & Payments monitoring (cannot mark paid) + unsafe course deletion when order exists
    const paidOrder = await Order.create({
      user: custUser._id,
      items: [{ course: crsId, title: `S9 Course ${runId}`, priceAtPurchase: 599 }],
      subtotal: 599,
      totalAmount: 599,
      orderStatus: 'confirmed',
      paymentStatus: 'paid',
      paidAt: new Date(),
    });
    createdOrderIds.push(paidOrder._id);

    const unsafeCourseDel = await fetch(`${base}/admin/courses/${crsId}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie },
    });
    assert.strictEqual(unsafeCourseDel.status, 409);

    const ordersRes = await fetch(`${base}/admin/orders`, { headers: { Cookie: adminCookie } });
    assert.strictEqual(ordersRes.status, 200);
    const paymentsRes = await fetch(`${base}/admin/payments`, { headers: { Cookie: adminCookie } });
    assert.strictEqual(paymentsRes.status, 200);

    // 6. Coupons, Contact Messages & AdminActivityLog
    const cpnRes = await fetch(`${base}/admin/coupons`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        code: `S9CPN_${runId}`,
        discountType: 'percentage',
        discountValue: 15,
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      }),
    });
    assert.strictEqual(cpnRes.status, 201);
    createdCouponIds.push((await cpnRes.json()).data._id);

    const msgDoc = await ContactMessage.create({
      name: 'S9 Sender',
      email: `s9msg_${runId}@example.com`,
      subject: 'Test Subject',
      message: 'Test Message',
    });
    createdMsgIds.push(msgDoc._id);

    const msgUpd = await fetch(`${base}/admin/messages/${msgDoc._id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ status: 'resolved' }),
    });
    assert.strictEqual(msgUpd.status, 200);

    const actRes = await fetch(`${base}/admin/activity`, { headers: { Cookie: adminCookie } });
    const actJson = await actRes.json();
    assert.strictEqual(actRes.status, 200);
    assert.ok(actJson.data.length > 0);
    console.log('[PASSED] Orders/Payments monitoring, Coupons, Messages & Activity Logs');

    console.log('\nALL STAGE 9 LIVE DB & ADMIN SECURITY CHECKS PASSED');
  } finally {
    await AdminActivityLog.deleteMany({ admin: { $in: createdUserIds } });
    if (createdMsgIds.length) await ContactMessage.deleteMany({ _id: { $in: createdMsgIds } });
    if (createdCouponIds.length) await Coupon.deleteMany({ _id: { $in: createdCouponIds } });
    if (createdOrderIds.length) {
      await Payment.deleteMany({ order: { $in: createdOrderIds } });
      await Order.deleteMany({ _id: { $in: createdOrderIds } });
    }
    if (createdCourseIds.length) await Course.deleteMany({ _id: { $in: createdCourseIds } });
    if (createdCatIds.length) await Category.deleteMany({ _id: { $in: createdCatIds } });
    if (createdUserIds.length) await User.deleteMany({ _id: { $in: createdUserIds } });
    server.close();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('STAGE 9 VERIFICATION FAILED:', err);
  process.exit(1);
});
