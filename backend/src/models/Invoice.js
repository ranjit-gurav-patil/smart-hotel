import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    invoiceNumber: { type: String, required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderNumber: { type: String, required: true },
    tableNumber: { type: String, required: true },
    customerName: { type: String, default: 'Guest' },
    customerPhone: { type: String, default: '' },
    hotelSnapshot: {
      name: String,
      address: String,
      city: String,
      state: String,
      pincode: String,
      phone: String,
      email: String,
      gstNumber: String,
      fssaiNumber: String,
      logoUrl: String,
      currencySymbol: { type: String, default: '₹' },
      footerNote: String,
    },
    itemsSnapshot: [
      {
        name: String,
        foodType: String,
        quantity: Number,
        unitPrice: Number,
        variantName: String,
        addOns: [{ name: String, price: Number }],
        totalPrice: Number,
      },
    ],
    subtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    discountLabel: { type: String, default: '' },
    serviceChargeRate: { type: Number, default: 0 },
    serviceChargeAmount: { type: Number, default: 0 },
    cgstRate: { type: Number, default: 0 },
    cgstAmount: { type: Number, default: 0 },
    sgstRate: { type: Number, default: 0 },
    sgstAmount: { type: Number, default: 0 },
    totalTaxAmount: { type: Number, default: 0 },
    taxesBreakdown: [
      {
        name: String,
        rate: Number,
        amount: Number,
      },
    ],
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: ['unpaid', 'partial', 'paid'], default: 'unpaid' },
    paymentsSnapshot: [
      {
        amount: Number,
        method: String,
        transactionRef: String,
        splitLabel: String,
        paidAt: Date,
      },
    ],
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

invoiceSchema.index({ tenantId: 1, invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ tenantId: 1, issuedAt: -1 });

export const Invoice = mongoose.model('Invoice', invoiceSchema);
