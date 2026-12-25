import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null },
    amount: { type: Number, required: true, min: 0.01 },
    method: {
      type: String,
      enum: ['upi', 'card', 'cash', 'bank_transfer', 'wallet'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'completed',
      index: true,
    },
    transactionRef: { type: String, trim: true, default: '' },
    idempotencyKey: { type: String, default: undefined },
    splitLabel: { type: String, default: '' },
    paidByName: { type: String, default: 'Guest' },
    collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    gateway: {
      type: String,
      enum: ['manual', 'upi_qr', 'demo_checkout', 'razorpay', 'stripe'],
      default: 'manual',
    },
    notes: { type: String, default: '' },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

paymentSchema.index(
  { tenantId: 1, idempotencyKey: 1 },
  { unique: true, sparse: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
paymentSchema.index({ tenantId: 1, paidAt: -1 });

export const Payment = mongoose.model('Payment', paymentSchema);
