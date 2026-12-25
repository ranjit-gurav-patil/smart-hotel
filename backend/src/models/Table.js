import mongoose from 'mongoose';
import crypto from 'crypto';

const tableSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    tableNumber: { type: String, required: true, trim: true, maxlength: 20 },
    label: { type: String, trim: true, default: '' },
    section: { type: String, trim: true, default: 'Main Hall' },
    capacity: { type: Number, required: true, default: 4, min: 1, max: 30 },
    qrToken: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomBytes(12).toString('hex'),
    },
    status: {
      type: String,
      enum: ['available', 'occupied', 'bill_requested', 'reserved', 'cleaning'],
      default: 'available',
      index: true,
    },
    activeOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    occupiedSince: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

tableSchema.index({ tenantId: 1, tableNumber: 1 }, { unique: true });
tableSchema.index({ tenantId: 1, section: 1 });

export const Table = mongoose.model('Table', tableSchema);
