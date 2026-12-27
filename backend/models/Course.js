const mongoose = require('mongoose');

const coursePdfSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    fileReference: { type: String, required: true, select: false },
    originalFilename: { type: String, default: '', trim: true, maxlength: 200 },
    fileSize: { type: Number, default: 0, min: 0 },
    sortOrder: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    thumbnail: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0, default: null },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    language: { type: String, default: 'English' },
    pageCount: { type: Number, min: 1, default: 1 },
    fileFormat: { type: String, default: 'PDF' },
    learningObjectives: [{ type: String, trim: true }],
    prerequisites: [{ type: String, trim: true }],
    courseContents: [{ type: String, trim: true }],
    pdfFileReference: { type: String, default: '', select: false },
    pdfFiles: { type: [coursePdfSchema], default: [] },
    previewPdfReference: { type: String, default: '', select: false },
    previewPages: [{ type: Number, min: 1 }],
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: true }
);

courseSchema.index({ isPublished: 1, category: 1 });

module.exports = mongoose.model('Course', courseSchema);
