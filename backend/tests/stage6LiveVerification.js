/**
 * Stage 6 Live Database Verification Suite
 * Targets ONLY `softoria_courses`. Cleans up ONLY records created by this test run.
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
const Coupon = require('../models/Coupon');
const Cart = require('../models/Cart');

const createdUserIds = [];
const createdCategoryIds = [];
const createdCourseIds = [];
const createdCouponIds = [];

async function run() {
  await connectDB();
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}/api`;
  const runId = Date.now();

  try {
    // Seed isolated test category, courses (published + unpublished), coupons, and 2 users
    const cat = await Category.create({
      name: `Stage6Cat_${runId}`,
      slug: `stage6-cat-${runId}`,
      isActive: true,
    });
    createdCategoryIds.push(cat._id);

    const pubCourse = await Course.create({
      title: `Stage6 Published ${runId}`,
      slug: `stage6-pub-${runId}`,
      shortDescription: 'Published test course',
      description: 'Detailed test course',
      category: cat._id,
      price: 1000,
      discountPrice: 800,
      difficulty: 'Beginner',
      isPublished: true,
    });
    const unpubCourse = await Course.create({
      title: `Stage6 Unpublished ${runId}`,
      slug: `stage6-unpub-${runId}`,
      shortDescription: 'Unpublished test course',
      description: 'Detailed test course',
      category: cat._id,
      price: 500,
      difficulty: 'Beginner',
      isPublished: false,
    });
    createdCourseIds.push(pubCourse._id, unpubCourse._id);

    const passHash = await bcrypt.hash('Stage6Pass!123', 10);
    const userA = await User.create({
      name: 'Stage6 User A',
      email: `s6a_${runId}@example.com`,
      password: passHash,
      role: 'customer',
    });
    const userB = await User.create({
      name: 'Stage6 User B',
      email: `s6b_${runId}@example.com`,
      password: passHash,
      role: 'customer',
    });
    createdUserIds.push(userA._id, userB._id);

    const loginA = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'Stage6Pass!123' }),
    });
    const cookieA = (loginA.headers.get('set-cookie') || '').split(';')[0];

    const loginB = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'Stage6Pass!123' }),
    });
    const cookieB = (loginB.headers.get('set-cookie') || '').split(';')[0];

    // 1. Add published course to User A's cart
    const addRes = await fetch(`${base}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ courseId: pubCourse._id }),
    });
    assert.strictEqual(addRes.status, 201);
    const addJson = await addRes.json();
    assert.strictEqual(addJson.data.subtotalPaise, 80000);
    console.log('[PASSED] Add published course & integer paise subtotal (80000)');

    // 2. Duplicate prevention -> 409
    const dupRes = await fetch(`${base}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ courseId: pubCourse._id }),
    });
    assert.strictEqual(dupRes.status, 409);
    console.log('[PASSED] Duplicate course prevention (409)');

    // 3. Unpublished course rejection -> 404
    const unpubRes = await fetch(`${base}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ courseId: unpubCourse._id }),
    });
    assert.strictEqual(unpubRes.status, 404);
    console.log('[PASSED] Unpublished course rejection (404)');

    // 4. Customer cart isolation (User B's cart is empty)
    const cartBRes = await fetch(`${base}/cart`, { headers: { Cookie: cookieB } });
    const cartBJson = await cartBRes.json();
    assert.strictEqual(cartBJson.data.items.length, 0);
    console.log('[PASSED] Customer cart isolation');

    // 5. Coupons: invalid, expired, usage limit, min purchase, percentage + cap, fixed
    const pctCoupon = await Coupon.create({
      code: `PCT20_${runId}`,
      discountType: 'percentage',
      discountValue: 20,
      maximumDiscount: 100, // 20% of 800 = 160, capped at 100 -> final 700
      minimumPurchase: 500,
      expiresAt: new Date(Date.now() + 86400000),
      isActive: true,
    });
    const expCoupon = await Coupon.create({
      code: `EXP_${runId}`,
      discountType: 'fixed',
      discountValue: 100,
      expiresAt: new Date(Date.now() - 10000),
      isActive: true,
    });
    const limitCoupon = await Coupon.create({
      code: `LIM_${runId}`,
      discountType: 'fixed',
      discountValue: 50,
      usageLimit: 1,
      usedCount: 1,
      expiresAt: new Date(Date.now() + 86400000),
      isActive: true,
    });
    const minCoupon = await Coupon.create({
      code: `MIN_${runId}`,
      discountType: 'fixed',
      discountValue: 100,
      minimumPurchase: 2000,
      expiresAt: new Date(Date.now() + 86400000),
      isActive: true,
    });
    createdCouponIds.push(pctCoupon._id, expCoupon._id, limitCoupon._id, minCoupon._id);

    // Invalid coupon
    const invCpn = await fetch(`${base}/cart/coupon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ code: 'NONEXISTENT' }),
    });
    assert.strictEqual(invCpn.status, 400);

    // Expired coupon
    const expCpn = await fetch(`${base}/cart/coupon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ code: expCoupon.code }),
    });
    assert.strictEqual(expCpn.status, 400);

    // Exhausted usage limit
    const limCpn = await fetch(`${base}/cart/coupon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ code: limitCoupon.code }),
    });
    assert.strictEqual(limCpn.status, 400);

    // Minimum order amount
    const minCpn = await fetch(`${base}/cart/coupon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ code: minCoupon.code }),
    });
    assert.strictEqual(minCpn.status, 400);

    // Valid percentage coupon with maxDiscount cap
    const okCpn = await fetch(`${base}/cart/coupon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ code: pctCoupon.code }),
    });
    assert.strictEqual(okCpn.status, 200);
    const okCpnJson = await okCpn.json();
    assert.strictEqual(okCpnJson.data.discountPaise, 10000);
    assert.strictEqual(okCpnJson.data.finalAmountPaise, 70000);
    console.log('[PASSED] Coupon validation (invalid, expired, limit, minPurchase, percentage cap)');

    // 6. Server-side price tampering ignored
    const tamperRes = await fetch(`${base}/cart/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseIds: [pubCourse._id],
        price: 1,
        discount: 99999,
        finalAmount: 0,
      }),
    });
    const tamperJson = await tamperRes.json();
    assert.strictEqual(tamperJson.data.finalAmountPaise, 80000);
    console.log('[PASSED] Server-side price tampering ignored');

    // 7. Checkout preparation recalculation
    const prepRes = await fetch(`${base}/checkout/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    });
    assert.strictEqual(prepRes.status, 200);
    const prepJson = await prepRes.json();
    assert.strictEqual(prepJson.data.orderSummary.finalAmountPaise, 70000);
    assert.strictEqual(prepJson.data.paymentReady, false);
    console.log('[PASSED] Checkout preparation recalculation (70000 paise, paymentReady: false)');

    // 8. Remove from cart
    const delRes = await fetch(`${base}/cart/items/${pubCourse._id}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert.strictEqual(delRes.status, 200);
    assert.strictEqual((await delRes.json()).data.items.length, 0);
    console.log('[PASSED] Remove cart item');

    console.log('\nALL STAGE 6 LIVE DB CHECKS PASSED');
  } finally {
    if (createdUserIds.length) {
      await Cart.deleteMany({ user: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    if (createdCouponIds.length) await Coupon.deleteMany({ _id: { $in: createdCouponIds } });
    if (createdCourseIds.length) await Course.deleteMany({ _id: { $in: createdCourseIds } });
    if (createdCategoryIds.length) await Category.deleteMany({ _id: { $in: createdCategoryIds } });
    server.close();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('STAGE 6 VERIFICATION FAILED:', err);
  process.exit(1);
});
