const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    razorpayOrderId: { type: String, required: true, index: true },
    razorpayPaymentId: { type: String },
    razorpaySignature: { type: String, default: null, select: false },
    amount: { type: Number, required: true, min: 0 },
    amountPaise: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['created', 'authorized', 'captured', 'failed', 'cancelled', 'refunded'],
      default: 'created',
    },
    paidAt: { type: Date, default: null },
    failureReason: { type: String, default: null },
    webhookEventId: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index(
  { razorpayPaymentId: 1 },
  { unique: true, partialFilterExpression: { razorpayPaymentId: { $type: 'string' } } }
);
paymentSchema.index(
  { webhookEventId: 1 },
  { unique: true, partialFilterExpression: { webhookEventId: { $type: 'string' } } }
);

module.exports = mongoose.model('Payment', paymentSchema);
