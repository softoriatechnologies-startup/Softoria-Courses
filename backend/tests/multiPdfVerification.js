/**
 * Isolated verification suite for single-PDF (legacy) and multi-PDF course flows.
 * Does NOT read .env, connect to production MongoDB, or call Cloudinary/external services.
 * Run with: node tests/multiPdfVerification.js
 */
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// Ensure isolated test environment with no external credentials
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-test-jwt-secret-multi-pdf-only';
process.env.MAX_DOWNLOADS_PER_ORDER = '3';
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;

const Course = require('../models/Course');
const User = require('../models/User');
const Order = require('../models/Order');
const Download = require('../models/Download');
const AdminActivityLog = require('../models/AdminActivityLog');
const { privateUploadsDir } = require('../utils/pdfStorage');

// In-memory isolated store
const adminId = new mongoose.Types.ObjectId();
const buyerId = new mongoose.Types.ObjectId();
const nonBuyerId = new mongoose.Types.ObjectId();
const categoryId = new mongoose.Types.ObjectId();
const orderId = new mongoose.Types.ObjectId();

const users = new Map([
  [String(adminId), { _id: adminId, name: 'Test Admin', email: 'admin@test.local', role: 'admin', isActive: true, tokenVersion: 0 }],
  [String(buyerId), { _id: buyerId, name: 'Test Buyer', email: 'buyer@test.local', role: 'customer', isActive: true, tokenVersion: 0 }],
  [String(nonBuyerId), { _id: nonBuyerId, name: 'Test NonBuyer', email: 'other@test.local', role: 'customer', isActive: true, tokenVersion: 0 }],
]);

const legacyCourseId = new mongoose.Types.ObjectId();
const multiCourseId = new mongoose.Types.ObjectId();
const tempFilesToClean = [];

const createTempPdf = (name, bodyText) => {
  if (!fs.existsSync(privateUploadsDir)) fs.mkdirSync(privateUploadsDir, { recursive: true });
  const filename = `test-multipdf-${Date.now()}-${Math.round(Math.random() * 1e6)}-${name}`;
  const fullPath = path.join(privateUploadsDir, filename);
  const content = `%PDF-1.4\n% ${bodyText}\n1 0 obj << >> endobj\n%%EOF\n`;
  fs.writeFileSync(fullPath, content);
  tempFilesToClean.push(fullPath);
  return { filename, fullPath, content };
};

const legacyPdf = createTempPdf('legacy.pdf', 'LEGACY_SINGLE_PDF_CONTENT');
const previewPdf = createTempPdf('preview.pdf', 'PREVIEW_PDF_CONTENT');

const courses = new Map([
  [
    String(legacyCourseId),
    {
      _id: legacyCourseId,
      title: 'Legacy Single PDF Course',
      slug: 'legacy-single-pdf',
      shortDescription: 'Legacy course',
      description: 'Legacy course description',
      category: { _id: categoryId, name: 'Frontend', slug: 'frontend' },
      price: 199,
      isPublished: true,
      pdfFileReference: legacyPdf.filename,
      previewPdfReference: previewPdf.filename,
      pdfFiles: [],
    },
  ],
  [
    String(multiCourseId),
    {
      _id: multiCourseId,
      title: 'Multi PDF Course',
      slug: 'multi-pdf-course',
      shortDescription: 'Multi course',
      description: 'Multi course description',
      category: { _id: categoryId, name: 'Backend', slug: 'backend' },
      price: 299,
      isPublished: true,
      pdfFileReference: '',
      previewPdfReference: previewPdf.filename,
      pdfFiles: [],
    },
  ],
]);

const downloads = [];
const orders = [
  {
    _id: orderId,
    user: buyerId,
    paymentStatus: 'paid',
    orderStatus: 'confirmed',
    items: [{ course: legacyCourseId }, { course: multiCourseId }],
    createdAt: new Date(),
  },
];

// Helper to build chainable Mongoose query mock
const makeQuery = (resolver) => {
  const q = {
    select() { return q; },
    populate() { return q; },
    sort() { return q; },
    skip() { return q; },
    limit() { return q; },
    async lean() { return resolver(); },
    then(resolve, reject) { return Promise.resolve(resolver()).then(resolve, reject); },
  };
  return q;
};

// Wrap a course plain object to support pdfFiles.push / .id() / .pull() / .save()
const wrapCourseDoc = (raw) => {
  if (!raw) return null;
  const pdfFiles = raw.pdfFiles;
  pdfFiles.id = (pid) => pdfFiles.find((p) => String(p._id) === String(pid)) || null;
  pdfFiles.pull = (pid) => {
    const idx = pdfFiles.findIndex((p) => String(p._id) === String(pid));
    if (idx !== -1) pdfFiles.splice(idx, 1);
  };
  return {
    ...raw,
    pdfFiles,
    async save() {
      // Ensure every pdfFile has an _id and track temp files for cleanup
      for (const p of pdfFiles) {
        if (!p._id) p._id = new mongoose.Types.ObjectId();
        if (p.fileReference && !p.fileReference.startsWith('cloudinary:')) {
          const full = path.join(privateUploadsDir, p.fileReference);
          if (!tempFilesToClean.includes(full)) tempFilesToClean.push(full);
        }
      }
      raw.pdfFiles = pdfFiles;
      return this;
    },
  };
};

// Stub mongoose model methods (set readyState AFTER requiring app so model compilation works)
const app = require('../app');
Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

User.findById = (id) => makeQuery(() => users.get(String(id)) || null);
AdminActivityLog.create = async () => ({ _id: new mongoose.Types.ObjectId() });

Course.findById = (id) => {
  const raw = courses.get(String(id)) || null;
  const q = makeQuery(() => (raw ? { ...raw, pdfFiles: raw.pdfFiles.map((p) => ({ ...p })) } : null));
  q.then = (resolve, reject) => Promise.resolve(wrapCourseDoc(raw)).then(resolve, reject);
  return q;
};

Course.findOne = (filter) => {
  let match = null;
  for (const c of courses.values()) {
    if (filter._id && String(c._id) !== String(filter._id)) continue;
    if (filter.isPublished !== undefined && c.isPublished !== filter.isPublished) continue;
    match = { ...c, pdfFiles: c.pdfFiles.map((p) => ({ ...p })) };
    break;
  }
  return makeQuery(() => match);
};

Course.find = (filter) => {
  const ids = filter?._id?.$in?.map(String);
  const list = [];
  for (const c of courses.values()) {
    if (ids && !ids.includes(String(c._id))) continue;
    list.push({ ...c, pdfFiles: c.pdfFiles.map((p) => ({ ...p })) });
  }
  return makeQuery(() => list);
};

Order.find = (filter) =>
  makeQuery(() =>
    orders.filter(
      (o) =>
        (!filter.user || String(o.user) === String(filter.user)) &&
        (!filter.paymentStatus || o.paymentStatus === filter.paymentStatus)
    )
  );

Order.findOne = (filter) =>
  makeQuery(() =>
    orders.find(
      (o) =>
        String(o.user) === String(filter.user) &&
        o.paymentStatus === filter.paymentStatus &&
        o.orderStatus === filter.orderStatus &&
        o.items.some((it) => String(it.course) === String(filter['items.course']))
    ) || null
  );

Download.countDocuments = async (filter) =>
  downloads.filter(
    (d) =>
      String(d.user) === String(filter.user) &&
      String(d.course) === String(filter.course) &&
      String(d.order) === String(filter.order) &&
      d.downloadStatus === filter.downloadStatus
  ).length;

Download.create = async (doc) => {
  const created = { _id: new mongoose.Types.ObjectId(), ...doc };
  downloads.push(created);
  return created;
};

const makeToken = (userId, role) =>
  jwt.sign({ id: userId, role, tokenVersion: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });

const adminToken = makeToken(adminId, 'admin');
const buyerToken = makeToken(buyerId, 'customer');
const nonBuyerToken = makeToken(nonBuyerId, 'customer');

const buildMultipart = ({ fileField = 'pdf', filename = 'module.pdf', mime = 'application/pdf', fileBuffer, fields = {} }) => {
  const boundary = `----TestBoundary${Date.now()}${Math.round(Math.random() * 1e6)}`;
  const chunks = [];
  for (const [key, val] of Object.entries(fields)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`
      )
    );
  }
  chunks.push(
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${fileField}"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`
    )
  );
  chunks.push(fileBuffer);
  chunks.push(Buffer.from(`\r\n--${boundary}--\r\n`));
  return {
    contentType: `multipart/form-data; boundary=${boundary}`,
    body: Buffer.concat(chunks),
  };
};

const request = (server, { method = 'GET', urlPath, token, body, contentType }) =>
  new Promise((resolve, reject) => {
    const { port } = server.address();
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (contentType) headers['Content-Type'] = contentType;
    if (body) headers['Content-Length'] = body.length;

    const req = http.request({ hostname: '127.0.0.1', port, path: urlPath, method, headers }, (res) => {
      const parts = [];
      res.on('data', (c) => parts.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(parts);
        resolve({ status: res.statusCode, headers: res.headers, body: buf, text: buf.toString('utf8') });
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });

const waitTick = () => new Promise((r) => setTimeout(r, 40));

async function run() {
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));

  try {
    // 1. Legacy single-PDF course admin inspection (no internal ref leak)
    const legacyAdminRes = await request(server, {
      urlPath: `/api/admin/courses/${legacyCourseId}`,
      token: adminToken,
    });
    assert.strictEqual(legacyAdminRes.status, 200);
    const legacyAdminData = JSON.parse(legacyAdminRes.text).data;
    assert.strictEqual(legacyAdminData.hasPdf, true);
    assert.strictEqual(legacyAdminData.hasLegacyPdf, true);
    assert.strictEqual(legacyAdminData.hasPreviewPdf, true);
    assert.strictEqual(legacyAdminData.pdfCount, 1);
    assert.strictEqual(legacyAdminData.pdfFileReference, undefined);
    assert.strictEqual(legacyAdminData.previewPdfReference, undefined);
    console.log('PASS 1: Legacy single-PDF course admin metadata intact & no ref leak');

    // 2. Unauthenticated download rejected (401) & non-buyer rejected (403)
    const unauthRes = await request(server, { urlPath: `/api/downloads/${legacyCourseId}` });
    assert.strictEqual(unauthRes.status, 401);
    const nonBuyerRes = await request(server, { urlPath: `/api/downloads/${legacyCourseId}`, token: nonBuyerToken });
    assert.strictEqual(nonBuyerRes.status, 403);
    console.log('PASS 2: Unauthenticated (401) and non-buyer (403) access controls enforced');

    // 3. Legacy single-PDF download works for buyer
    const legacyDlRes = await request(server, { urlPath: `/api/downloads/${legacyCourseId}`, token: buyerToken });
    assert.strictEqual(legacyDlRes.status, 200);
    assert.strictEqual(legacyDlRes.headers['content-type'], 'application/pdf');
    assert.strictEqual(legacyDlRes.headers['x-content-type-options'], 'nosniff');
    assert.strictEqual(legacyDlRes.headers['cache-control'], 'no-store');
    assert.ok(legacyDlRes.text.includes('LEGACY_SINGLE_PDF_CONTENT'));
    await waitTick();
    console.log('PASS 3: Legacy single-PDF download works with security headers');

    // 4. Customer cannot upload or delete PDFs (403)
    const pdf1Buf = Buffer.from('%PDF-1.4\n% PART_ONE_CONTENT\n%%EOF\n');
    const badUpload = buildMultipart({ filename: 'part1.pdf', fileBuffer: pdf1Buf, fields: { title: 'Part 1' } });
    const forbiddenUpload = await request(server, {
      method: 'POST',
      urlPath: `/api/admin/courses/${multiCourseId}/pdfs`,
      token: buyerToken,
      body: badUpload.body,
      contentType: badUpload.contentType,
    });
    assert.strictEqual(forbiddenUpload.status, 403);
    console.log('PASS 4: Customer blocked from admin PDF upload endpoint (403)');

    // 5. Invalid PDF magic bytes rejected (400)
    const fakePdf = buildMultipart({
      filename: 'fake.pdf',
      fileBuffer: Buffer.from('NOT A REAL PDF'),
      fields: { title: 'Fake' },
    });
    const fakeRes = await request(server, {
      method: 'POST',
      urlPath: `/api/admin/courses/${multiCourseId}/pdfs`,
      token: adminToken,
      body: fakePdf.body,
      contentType: fakePdf.contentType,
    });
    assert.strictEqual(fakeRes.status, 400);
    console.log('PASS 5: Invalid PDF signature rejected (400)');

    // 6. Admin uploads TWO PDFs to multi-PDF course
    const upload1 = buildMultipart({ filename: 'part1.pdf', fileBuffer: pdf1Buf, fields: { title: 'Module 1 - Basics' } });
    const up1Res = await request(server, {
      method: 'POST',
      urlPath: `/api/admin/courses/${multiCourseId}/pdfs`,
      token: adminToken,
      body: upload1.body,
      contentType: upload1.contentType,
    });
    assert.strictEqual(up1Res.status, 201);
    const pdf1 = JSON.parse(up1Res.text).data.pdf;
    assert.strictEqual(pdf1.title, 'Module 1 - Basics');
    assert.strictEqual(pdf1.fileReference, undefined);

    const pdf2Buf = Buffer.from('%PDF-1.4\n% PART_TWO_CONTENT\n%%EOF\n');
    const upload2 = buildMultipart({ filename: 'part2.pdf', fileBuffer: pdf2Buf, fields: { title: 'Module 2 - Advanced' } });
    const up2Res = await request(server, {
      method: 'POST',
      urlPath: `/api/admin/courses/${multiCourseId}/pdfs`,
      token: adminToken,
      body: upload2.body,
      contentType: upload2.contentType,
    });
    assert.strictEqual(up2Res.status, 201);
    const up2Json = JSON.parse(up2Res.text).data;
    const pdf2 = up2Json.pdf;
    assert.strictEqual(up2Json.pdfFiles.length, 2);
    assert.strictEqual(up2Json.pdfFiles[0].fileReference, undefined);
    assert.strictEqual(up2Json.pdfFiles[1].fileReference, undefined);
    console.log('PASS 6: Admin uploaded 2 distinct PDFs to one course without leaking refs');

    // 7. Customer library returns safe multi-PDF metadata & legacy metadata
    const myCoursesRes = await request(server, { urlPath: '/api/users/my-courses', token: buyerToken });
    assert.strictEqual(myCoursesRes.status, 200);
    const myCourses = JSON.parse(myCoursesRes.text).data;
    const myMulti = myCourses.find((c) => String(c._id) === String(multiCourseId));
    assert.strictEqual(myMulti.hasLegacyPdf, false);
    assert.strictEqual(myMulti.pdfFiles.length, 2);
    assert.strictEqual(myMulti.pdfFiles[0].fileReference, undefined);
    assert.strictEqual(myMulti.pdfFileReference, undefined);
    console.log('PASS 7: Customer library exposes safe pdfFiles metadata only');

    // 8. Non-buyer blocked from downloading specific PDF (403)
    const nonBuyerMulti = await request(server, {
      urlPath: `/api/downloads/${multiCourseId}/${pdf1._id}`,
      token: nonBuyerToken,
    });
    assert.strictEqual(nonBuyerMulti.status, 403);

    // 9. Buyer downloads PDF #1 and PDF #2 distinctly + legacy route fallback works
    const dl1 = await request(server, { urlPath: `/api/downloads/${multiCourseId}/${pdf1._id}`, token: buyerToken });
    assert.strictEqual(dl1.status, 200);
    assert.ok(dl1.text.includes('PART_ONE_CONTENT'));
    assert.ok(dl1.headers['content-disposition'].includes('module-1'));
    assert.ok(dl1.headers['content-disposition'].includes('basics'));
    await waitTick();

    const dl2 = await request(server, { urlPath: `/api/downloads/${multiCourseId}/${pdf2._id}`, token: buyerToken });
    assert.strictEqual(dl2.status, 200);
    assert.ok(dl2.text.includes('PART_TWO_CONTENT'));
    assert.ok(dl2.headers['content-disposition'].includes('module-2'));
    assert.ok(dl2.headers['content-disposition'].includes('advanced'));
    await waitTick();

    const dlFallback = await request(server, { urlPath: `/api/downloads/${multiCourseId}`, token: buyerToken });
    assert.strictEqual(dlFallback.status, 200);
    assert.ok(dlFallback.text.includes('PART_ONE_CONTENT'));
    await waitTick();
    console.log('PASS 8-9: Multi-PDF individual downloads + legacy fallback work with distinct content');

    // 10. Download limit (MAX_DOWNLOADS_PER_ORDER=3) enforced on multi-PDF downloads
    const dlLimit = await request(server, { urlPath: `/api/downloads/${multiCourseId}/${pdf2._id}`, token: buyerToken });
    assert.strictEqual(dlLimit.status, 429);
    console.log('PASS 10: Per-order download limit (429) enforced across multi-PDF downloads');

    // 11. Invalid/non-existent pdfId returns 400 / 404
    const badIdRes = await request(server, { urlPath: `/api/downloads/${multiCourseId}/not-an-id`, token: adminToken });
    assert.strictEqual(badIdRes.status, 400);
    const missingIdRes = await request(server, {
      urlPath: `/api/downloads/${multiCourseId}/${new mongoose.Types.ObjectId()}`,
      token: adminToken,
    });
    assert.strictEqual(missingIdRes.status, 404);
    console.log('PASS 11: Invalid (400) and missing (404) pdfId handled cleanly');

    // 12. Admin deletes PDF #1; PDF #2 remains intact
    const delRes = await request(server, {
      method: 'DELETE',
      urlPath: `/api/admin/courses/${multiCourseId}/pdfs/${pdf1._id}`,
      token: adminToken,
    });
    assert.strictEqual(delRes.status, 200);
    const remaining = JSON.parse(delRes.text).data.pdfFiles;
    assert.strictEqual(remaining.length, 1);
    assert.strictEqual(String(remaining[0]._id), String(pdf2._id));
    console.log('PASS 12: Admin deleted single PDF item while keeping remaining PDF intact');

    // 13. Download history recorded pdfId and pdfTitle
    const multiLogs = downloads.filter((d) => String(d.course) === String(multiCourseId));
    assert.strictEqual(multiLogs.length, 3);
    assert.strictEqual(multiLogs[0].pdfTitle, 'Module 1 - Basics');
    assert.strictEqual(multiLogs[1].pdfTitle, 'Module 2 - Advanced');
    console.log('PASS 13: Download history records pdfId and pdfTitle');

    console.log('\nALL MULTI-PDF & LEGACY SINGLE-PDF VERIFICATION CHECKS PASSED!');
  } finally {
    server.close();
    for (const fp of tempFilesToClean) {
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
  }
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
