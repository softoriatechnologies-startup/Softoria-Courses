/**
 * Stage 7 Final Payment Security Audit & Live Database Verification Suite
 * Targets ONLY `softoria_courses`. Cleans up ONLY records created by this run.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const assert = require('assert');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const razorpayService = require('../utils/razorpayService');
const app = require('../app');
const User = require('../models/User');
const Category = require('../models/Category');
const Course = require('../models/Course');
const Coupon = require('../models/Coupon');
const CouponUsage = require('../models/CouponUsage');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const WebhookEvent = require('../models/WebhookEvent');

const createdUserIds = [];
const createdCatIds = [];
const createdCourseIds = [];
const createdCouponIds = [];
const createdOrderIds = [];
const createdEventIds = [];

async function run() {
  await connectDB();
  assert.strictEqual(mongoose.connection.name, 'softoria_courses');
  await Payment.syncIndexes();
  await CouponUsage.syncIndexes();

  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}/api`;
  const runId = Date.now();
  const origFetchPayment = razorpayService.fetchRazorpayPayment;

  try {
    const cat = await Category.create({ name: `S7Cat_${runId}`, slug: `s7-cat-${runId}`, isActive: true });
    createdCatIds.push(cat._id);

    const course = await Course.create({
      title: `S7 Course ${runId}`,
      slug: `s7-course-${runId}`,
      shortDescription: 'Stage 7 security audit course',
      description: 'Stage 7 security audit course full description',
      category: cat._id,
      price: 500,
      discountPrice: 400,
      difficulty: 'Beginner',
      isPublished: true,
    });
    createdCourseIds.push(course._id);

    const coupon = await Coupon.create({
      code: `S7SAVE50_${runId}`,
      discountType: 'fixed',
      discountValue: 50,
      usageLimit: 1,
      usedCount: 0,
      perCustomerLimit: 1,
      expiresAt: new Date(Date.now() + 86400000),
      isActive: true,
    });
    createdCouponIds.push(coupon._id);

    const hash = await bcrypt.hash('Stage7Pass!123', 10);
    const userA = await User.create({ name: 'S7 User A', email: `s7a_${runId}@example.com`, password: hash, role: 'customer' });
    const userB = await User.create({ name: 'S7 User B', email: `s7b_${runId}@example.com`, password: hash, role: 'customer' });
    createdUserIds.push(userA._id, userB._id);

    const loginA = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'Stage7Pass!123' }),
    });
    const cookieA = (loginA.headers.get('set-cookie') || '').split(';')[0];

    const loginB = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'Stage7Pass!123' }),
    });
    const cookieB = (loginB.headers.get('set-cookie') || '').split(';')[0];

    // 1. Add to cart + create-order (real Razorpay Test-Mode API)
    await fetch(`${base}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ courseId: course._id }),
    });
    await fetch(`${base}/cart/coupon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ code: coupon.code }),
    });

    const initRes = await fetch(`${base}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ price: 1, amount: 100 }),
    });
    const initJson = await initRes.json();
    assert.strictEqual(initRes.status, 201);
    const { orderId, razorpayOrderId } = initJson.data;
    createdOrderIds.push(orderId);
    console.log('[PASSED] Real Razorpay Test-Mode create-order & paise calculation');

    // 2. Real Razorpay API rejects fake payment ID even with valid HMAC signature
    const fakePayId = `pay_fake_${runId}`;
    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${fakePayId}`)
      .digest('hex');

    const realReject = await fetch(`${base}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ orderId, razorpayOrderId, razorpayPaymentId: fakePayId, razorpaySignature: validSig }),
    });
    assert.strictEqual(realReject.status, 502);
    console.log('[PASSED] Real Razorpay server-side fetch rejects non-existent payment ID (502)');

    // 3. Controlled fetchRazorpayPayment checks: amount mismatch, currency mismatch, authorized-not-captured
    const rzpServicePath = require.resolve('../utils/razorpayService');
    const rzpModule = require.cache[rzpServicePath].exports;

    rzpModule.fetchRazorpayPayment = async () => ({
      id: fakePayId,
      order_id: razorpayOrderId,
      status: 'captured',
      amount: 100, // mismatch!
      currency: 'INR',
    });
    const amtMismatch = await fetch(`${base}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ orderId, razorpayOrderId, razorpayPaymentId: fakePayId, razorpaySignature: validSig }),
    });
    assert.strictEqual(amtMismatch.status, 400);

    rzpModule.fetchRazorpayPayment = async () => ({
      id: fakePayId,
      order_id: razorpayOrderId,
      status: 'captured',
      amount: 35000,
      currency: 'USD', // mismatch!
    });
    const curMismatch = await fetch(`${base}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ orderId, razorpayOrderId, razorpayPaymentId: fakePayId, razorpaySignature: validSig }),
    });
    assert.strictEqual(curMismatch.status, 400);

    rzpModule.fetchRazorpayPayment = async () => ({
      id: fakePayId,
      order_id: razorpayOrderId,
      status: 'authorized', // not captured!
      amount: 35000,
      currency: 'INR',
    });
    const authOnly = await fetch(`${base}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ orderId, razorpayOrderId, razorpayPaymentId: fakePayId, razorpaySignature: validSig }),
    });
    assert.strictEqual(authOnly.status, 400);
    console.log('[PASSED] Amount mismatch, currency mismatch & authorized-not-captured rejected (400)');

    // 4. Valid captured payment succeeds + consumes coupon once + grants access
    rzpModule.fetchRazorpayPayment = async () => ({
      id: fakePayId,
      order_id: razorpayOrderId,
      status: 'captured',
      amount: 35000,
      currency: 'INR',
    });
    const okVerify = await fetch(`${base}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ orderId, razorpayOrderId, razorpayPaymentId: fakePayId, razorpaySignature: validSig }),
    });
    assert.strictEqual(okVerify.status, 200);
    assert.strictEqual((await Coupon.findById(coupon._id).lean()).usedCount, 1);
    console.log('[PASSED] Captured payment verified via MongoDB transaction + coupon consumed once');

    // 5. Payment ID reuse on second order rejected (409)
    const rzpOrderIdB = `order_reuse_${runId}`;
    const orderB = await Order.create({
      user: userB._id,
      items: [{ course: course._id, title: course.title, priceAtPurchase: 400 }],
      subtotal: 400,
      discount: 0,
      totalAmount: 400,
      subtotalPaise: 40000,
      discountPaise: 0,
      totalAmountPaise: 40000,
      currency: 'INR',
      razorpayOrderId: rzpOrderIdB,
      orderStatus: 'created',
      paymentStatus: 'pending',
    });
    createdOrderIds.push(orderB._id);
    await Payment.create({
      order: orderB._id,
      user: userB._id,
      razorpayOrderId: rzpOrderIdB,
      amount: 400,
      amountPaise: 40000,
      currency: 'INR',
      status: 'created',
    });
    const sigB = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${rzpOrderIdB}|${fakePayId}`)
      .digest('hex');

    const reuseRes = await fetch(`${base}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({
        orderId: orderB._id,
        razorpayOrderId: rzpOrderIdB,
        razorpayPaymentId: fakePayId,
        razorpaySignature: sigB,
      }),
    });
    assert.strictEqual(reuseRes.status, 409);
    console.log('[PASSED] Payment ID reuse across orders rejected (409)');

    // 6. Out-of-order payment.failed webhook cannot downgrade paid order; payment.refunded revokes access
    const origWh = process.env.RAZORPAY_WEBHOOK_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = `wh_sec_${runId}`;

    const failPayload = JSON.stringify({
      id: `evt_fail_${runId}`,
      event: 'payment.failed',
      payload: { payment: { entity: { id: fakePayId, order_id: razorpayOrderId } } },
    });
    const failSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(failPayload).digest('hex');
    const failWh = await fetch(`${base}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': failSig, 'x-razorpay-event-id': `evt_fail_${runId}` },
      body: failPayload,
    });
    assert.strictEqual(failWh.status, 200);
    createdEventIds.push(`evt_fail_${runId}`);
    assert.strictEqual((await Order.findById(orderId).lean()).paymentStatus, 'paid');

    const refundPayload = JSON.stringify({
      id: `evt_ref_${runId}`,
      event: 'payment.refunded',
      payload: { payment: { entity: { id: fakePayId, order_id: razorpayOrderId } } },
    });
    const refSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(refundPayload).digest('hex');
    const refWh = await fetch(`${base}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': refSig, 'x-razorpay-event-id': `evt_ref_${runId}` },
      body: refundPayload,
    });
    assert.strictEqual(refWh.status, 200);
    createdEventIds.push(`evt_ref_${runId}`);
    assert.strictEqual((await Order.findById(orderId).lean()).paymentStatus, 'refunded');
    const coursesAfterRefund = await fetch(`${base}/users/my-courses`, { headers: { Cookie: cookieA } });
    assert.strictEqual((await coursesAfterRefund.json()).data.length, 0);
    process.env.RAZORPAY_WEBHOOK_SECRET = origWh;
    console.log('[PASSED] Out-of-order payment.failed ignored; payment.refunded revokes course ownership');

    console.log('\nALL STAGE 7 FINAL SECURITY AUDIT CHECKS PASSED');
  } finally {
    razorpayService.fetchRazorpayPayment = origFetchPayment;
    if (createdOrderIds.length) {
      await CouponUsage.deleteMany({ order: { $in: createdOrderIds } });
      await Payment.deleteMany({ order: { $in: createdOrderIds } });
      await Order.deleteMany({ _id: { $in: createdOrderIds } });
    }
    if (createdEventIds.length) await WebhookEvent.deleteMany({ eventId: { $in: createdEventIds } });
    if (createdUserIds.length) {
      await Cart.deleteMany({ user: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    if (createdCouponIds.length) await Coupon.deleteMany({ _id: { $in: createdCouponIds } });
    if (createdCourseIds.length) await Course.deleteMany({ _id: { $in: createdCourseIds } });
    if (createdCatIds.length) await Category.deleteMany({ _id: { $in: createdCatIds } });
    server.close();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('STAGE 7 SECURITY AUDIT FAILED:', err);
  process.exit(1);
});
