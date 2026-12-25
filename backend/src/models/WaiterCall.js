import mongoose from 'mongoose';

const waiterCallSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true },
    tableNumber: { type: String, required: true },
    section: { type: String, default: 'Main Hall' },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    type: {
      type: String,
      enum: ['assistance', 'water', 'cutlery', 'bill', 'clean', 'custom'],
      default: 'assistance',
    },
    message: { type: String, default: '', maxlength: 250 },
    status: {
      type: String,
      enum: ['pending', 'acknowledged', 'resolved'],
      default: 'pending',
      index: true,
    },
    acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

waiterCallSchema.index({ tenantId: 1, status: 1, createdAt: -1 });

export const WaiterCall = mongoose.model('WaiterCall', waiterCallSchema);
