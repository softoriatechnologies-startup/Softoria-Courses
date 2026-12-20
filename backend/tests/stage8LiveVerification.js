/**
 * Stage 8 Live Database & Secure PDF Delivery Verification Suite
 * Targets ONLY `softoria_courses`. Cleans up ONLY its own test files and DB records.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const app = require('../app');
const User = require('../models/User');
const Category = require('../models/Category');
const Course = require('../models/Course');
const Order = require('../models/Order');
const Download = require('../models/Download');
const {
  privateUploadsDir,
  privatePreviewsDir,
  resolveSafePrivatePath,
} = require('../utils/pdfStorage');

const createdUserIds = [];
const createdCatIds = [];
const createdCourseIds = [];
const createdOrderIds = [];
const createdFiles = [];

async function run() {
  await connectDB();
  assert.strictEqual(mongoose.connection.name, 'softoria_courses');
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}/api`;
  const rootUrl = `http://localhost:${server.address().port}`;
  const runId = Date.now();
  const origLimit = process.env.MAX_DOWNLOADS_PER_ORDER;
  process.env.MAX_DOWNLOADS_PER_ORDER = '2';

  try {
    if (!fs.existsSync(privatePreviewsDir)) {
      fs.mkdirSync(privatePreviewsDir, { recursive: true });
    }

    const paidPdfName = `s8_paid_${runId}.pdf`;
    const previewPdfName = `s8_preview_${runId}.pdf`;
    const fakePdfName = `s8_not_pdf_${runId}.pdf`;

    const paidPdfPath = path.join(privateUploadsDir, paidPdfName);
    const previewPdfPath = path.join(privatePreviewsDir, previewPdfName);
    const fakePdfPath = path.join(privateUploadsDir, fakePdfName);

    fs.writeFileSync(paidPdfPath, '%PDF-1.4\n%PaidFullCourseTest\n%%EOF\n');
    fs.writeFileSync(previewPdfPath, '%PDF-1.4\n%PreviewSampleOnly\n%%EOF\n');
    fs.writeFileSync(fakePdfPath, 'NOT_A_REAL_PDF_FILE');
    createdFiles.push(paidPdfPath, previewPdfPath, fakePdfPath);

    // 1. Storage & path traversal security
    assert.strictEqual(resolveSafePrivatePath('../.env'), null);
    assert.strictEqual(resolveSafePrivatePath('sub/file.pdf'), null);
    assert.strictEqual(resolveSafePrivatePath('..\\file.pdf'), null);
    const pubAttempt = await fetch(`${rootUrl}/private_uploads/${paidPdfName}`);
    assert.strictEqual(pubAttempt.status, 404);
    console.log('[PASSED] Private storage inaccessible publicly (404) & path traversal blocked');

    const cat = await Category.create({ name: `S8Cat_${runId}`, slug: `s8-cat-${runId}`, isActive: true });
    createdCatIds.push(cat._id);

    const course = await Course.create({
      title: `S8 Course ${runId}`,
      slug: `s8-course-${runId}`,
      shortDescription: 'Stage 8 PDF delivery test',
      description: 'Stage 8 PDF delivery test full description',
      category: cat._id,
      price: 499,
      difficulty: 'Beginner',
      pageCount: 25,
      pdfFileReference: paidPdfName,
      previewPdfReference: previewPdfName,
      previewPages: [1, 2],
      isPublished: true,
    });
    const corruptCourse = await Course.create({
      title: `S8 Corrupt ${runId}`,
      slug: `s8-corrupt-${runId}`,
      shortDescription: 'Invalid PDF signature test',
      description: 'Invalid PDF signature test',
      category: cat._id,
      price: 100,
      pdfFileReference: fakePdfName,
      isPublished: true,
    });
    createdCourseIds.push(course._id, corruptCourse._id);

    const hash = await bcrypt.hash('Stage8Pass!123', 10);
    const userA = await User.create({ name: 'S8 User A', email: `s8a_${runId}@example.com`, password: hash, role: 'customer' });
    const userB = await User.create({ name: 'S8 User B', email: `s8b_${runId}@example.com`, password: hash, role: 'customer' });
    createdUserIds.push(userA._id, userB._id);

    const loginA = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'Stage8Pass!123' }),
    });
    const cookieA = (loginA.headers.get('set-cookie') || '').split(';')[0];

    const loginB = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'Stage8Pass!123' }),
    });
    const cookieB = (loginB.headers.get('set-cookie') || '').split(';')[0];

    // 2. Preview endpoint tests
    const prevOk = await fetch(`${base}/courses/${course.slug}/preview?page=1`);
    assert.strictEqual(prevOk.status, 200);
    const prevJson = await prevOk.json();
    assert.strictEqual(prevJson.data.previewPdfUrl, `/api/courses/${course.slug}/preview-file`);

    const prevDenied = await fetch(`${base}/courses/${course.slug}/preview?page=99`);
    assert.strictEqual(prevDenied.status, 403);

    const prevStream = await fetch(`${base}/courses/${course.slug}/preview-file`);
    assert.strictEqual(prevStream.status, 200);
    const prevBytes = await prevStream.text();
    assert.ok(prevBytes.includes('%PreviewSampleOnly') && !prevBytes.includes('%PaidFullCourseTest'));
    console.log('[PASSED] Approved preview pages allowed, non-approved rejected (403), full PDF never exposed');

    // 3. Unauthorized downloads rejected
    const unauthDl = await fetch(`${base}/downloads/${course._id}`);
    assert.strictEqual(unauthDl.status, 401);

    const noOrderDl = await fetch(`${base}/downloads/${course._id}`, { headers: { Cookie: cookieA } });
    assert.strictEqual(noOrderDl.status, 403);

    // Pending, failed, cancelled, refunded orders must all be rejected (403)
    for (const [oStatus, pStatus] of [
      ['created', 'pending'],
      ['created', 'failed'],
      ['cancelled', 'cancelled'],
      ['refunded', 'refunded'],
    ]) {
      const ord = await Order.create({
        user: userA._id,
        items: [{ course: course._id, title: course.title, priceAtPurchase: 499 }],
        subtotal: 499,
        totalAmount: 499,
        orderStatus: oStatus,
        paymentStatus: pStatus,
      });
      createdOrderIds.push(ord._id);
      const r = await fetch(`${base}/downloads/${course._id}`, { headers: { Cookie: cookieA } });
      assert.strictEqual(r.status, 403, `Expected 403 for ${oStatus}/${pStatus}, got ${r.status}`);
    }
    assert.strictEqual(await Download.countDocuments({ user: userA._id }), 0);
    console.log('[PASSED] Unauthenticated, unpaid, pending, failed, cancelled & refunded downloads rejected without recording');

    // 4. Paid & confirmed order succeeds, records download, isolates User B, enforces limit
    const paidOrder = await Order.create({
      user: userA._id,
      items: [{ course: course._id, title: course.title, priceAtPurchase: 499 }],
      subtotal: 499,
      totalAmount: 499,
      orderStatus: 'confirmed',
      paymentStatus: 'paid',
      paidAt: new Date(),
    });
    createdOrderIds.push(paidOrder._id);

    // User B cannot download User A's purchased course
    const crossUserDl = await fetch(`${base}/downloads/${course._id}`, { headers: { Cookie: cookieB } });
    assert.strictEqual(crossUserDl.status, 403);

    // User A downloads twice (limit = 2)
    for (let i = 1; i <= 2; i++) {
      const dlRes = await fetch(`${base}/downloads/${course._id}`, { headers: { Cookie: cookieA } });
      assert.strictEqual(dlRes.status, 200);
      assert.strictEqual(dlRes.headers.get('content-type'), 'application/pdf');
      assert.strictEqual(dlRes.headers.get('x-content-type-options'), 'nosniff');
      const body = await dlRes.text();
      assert.ok(body.includes('%PaidFullCourseTest'));
    }

    // Small pause for res.on('finish') DB write
    await new Promise((r) => setTimeout(r, 300));
    const dlCount = await Download.countDocuments({ user: userA._id, course: course._id, order: paidOrder._id });
    assert.strictEqual(dlCount, 2);

    // 3rd download hits limit (429)
    const limitRes = await fetch(`${base}/downloads/${course._id}`, { headers: { Cookie: cookieA } });
    assert.strictEqual(limitRes.status, 429);

    // Corrupt / non-PDF file rejected even for paid order
    const corruptOrder = await Order.create({
      user: userA._id,
      items: [{ course: corruptCourse._id, title: corruptCourse.title, priceAtPurchase: 100 }],
      subtotal: 100,
      totalAmount: 100,
      orderStatus: 'confirmed',
      paymentStatus: 'paid',
    });
    createdOrderIds.push(corruptOrder._id);
    const corruptRes = await fetch(`${base}/downloads/${corruptCourse._id}`, { headers: { Cookie: cookieA } });
    assert.strictEqual(corruptRes.status, 500);
    console.log('[PASSED] Authorized streaming, cross-user isolation, download tracking, limit (429) & PDF magic-byte check');

    console.log('\nALL STAGE 8 LIVE DB & PDF SECURITY CHECKS PASSED');
  } finally {
    process.env.MAX_DOWNLOADS_PER_ORDER = origLimit;
    for (const f of createdFiles) {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
    if (createdUserIds.length) {
      await Download.deleteMany({ user: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    if (createdOrderIds.length) await Order.deleteMany({ _id: { $in: createdOrderIds } });
    if (createdCourseIds.length) await Course.deleteMany({ _id: { $in: createdCourseIds } });
    if (createdCatIds.length) await Category.deleteMany({ _id: { $in: createdCatIds } });
    server.close();
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('STAGE 8 VERIFICATION FAILED:', err);
  process.exit(1);
});
