import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'new',
  'accepted',
  'preparing',
  'ready',
  'served',
  'payment_pending',
  'paid',
  'closed',
  'cancelled',
];

export const ITEM_STATUSES = ['new', 'accepted', 'preparing', 'ready', 'served', 'cancelled'];

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true, trim: true },
    categoryName: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    foodType: { type: String, enum: ['veg', 'non_veg', 'vegan', 'egg'], default: 'veg' },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 100 },
    variant: {
      name: { type: String, default: '' },
      price: { type: Number, default: 0 },
    },
    addOns: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
      },
    ],
    specialInstructions: { type: String, default: '', maxlength: 300 },
    prepTimeMinutes: { type: Number, default: 15, min: 1 },
    status: { type: String, enum: ITEM_STATUSES, default: 'new' },
    roundNumber: { type: Number, default: 1 },
    addedBy: { type: String, enum: ['customer', 'waiter', 'manager', 'hotel_admin'], default: 'customer' },
    totalPrice: { type: Number, required: true, min: 0 },
    prepStartedAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
    servedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    changedBy: { type: String, default: 'system' },
    changedByRole: { type: String, default: 'system' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    orderNumber: { type: String, required: true },
    tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', required: true, index: true },
    tableNumber: { type: String, required: true },
    tableLabel: { type: String, default: '' },
    section: { type: String, default: 'Main Hall' },
    customerName: { type: String, trim: true, default: 'Guest' },
    customerPhone: { type: String, trim: true, default: '' },
    guestCount: { type: Number, default: 2, min: 1, max: 30 },
    source: { type: String, enum: ['qr', 'waiter', 'pos'], default: 'qr' },
    status: { type: String, enum: ORDER_STATUSES, default: 'new', index: true },
    priority: { type: String, enum: ['normal', 'high', 'rush'], default: 'normal' },
    items: [orderItemSchema],
    subtotal: { type: Number, default: 0, min: 0 },
    discountType: { type: String, enum: ['none', 'percent', 'flat'], default: 'none' },
    discountValue: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    discountLabel: { type: String, default: '' },
    serviceChargeRate: { type: Number, default: 0, min: 0 },
    serviceChargeAmount: { type: Number, default: 0, min: 0 },
    taxRate: { type: Number, default: 5, min: 0 },
    cgstRate: { type: Number, default: 2.5, min: 0 },
    sgstRate: { type: Number, default: 2.5, min: 0 },
    cgstAmount: { type: Number, default: 0, min: 0 },
    sgstAmount: { type: Number, default: 0, min: 0 },
    totalTaxAmount: { type: Number, default: 0, min: 0 },
    taxesBreakdown: [
      {
        name: { type: String, required: true },
        rate: { type: Number, required: true },
        amount: { type: Number, required: true },
      },
    ],
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    dueAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partial', 'paid', 'refunded'],
      default: 'unpaid',
      index: true,
    },
    estimatedPrepMinutes: { type: Number, default: 18 },
    actualPrepMinutes: { type: Number, default: null },
    notes: { type: String, default: '', maxlength: 500 },
    currentRound: { type: Number, default: 1 },
    clientRequestId: { type: String, default: undefined },
    assignedWaiterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null },
    cancellationReason: { type: String, default: '' },
    cancelledBy: { type: String, default: '' },
    statusHistory: [statusHistorySchema],
    acceptedAt: { type: Date, default: null },
    preparingAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
    servedAt: { type: Date, default: null },
    paymentPendingAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

orderSchema.index({ tenantId: 1, orderNumber: 1 }, { unique: true });
orderSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
orderSchema.index({ tenantId: 1, createdAt: -1 });
orderSchema.index(
  { tenantId: 1, clientRequestId: 1 },
  { unique: true, sparse: true, partialFilterExpression: { clientRequestId: { $type: 'string' } } }
);

export const Order = mongoose.model('Order', orderSchema);
