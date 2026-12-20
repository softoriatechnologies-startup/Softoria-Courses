const mongoose = require('mongoose');

const downloadSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    downloadedAt: { type: Date, default: Date.now },
    downloadStatus: {
      type: String,
      enum: ['success', 'failed'],
      default: 'success',
    },
  },
  { timestamps: true }
);

downloadSchema.index({ user: 1, downloadedAt: -1 });

module.exports = mongoose.model('Download', downloadSchema);
