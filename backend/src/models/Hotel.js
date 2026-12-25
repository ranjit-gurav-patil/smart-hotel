import mongoose from 'mongoose';

const hotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    tagline: { type: String, trim: true, default: 'Fine dining & seamless table service', maxlength: 200 },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    logoUrl: { type: String, default: '' },
    coverImageUrl: { type: String, default: '' },
    galleryImages: [{ type: String }],
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    secondaryPhone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    website: { type: String, trim: true, default: '' },
    gstNumber: { type: String, trim: true, uppercase: true, default: '' },
    fssaiNumber: { type: String, trim: true, default: '' },
    cuisineTypes: [{ type: String, trim: true }],
    status: {
      type: String,
      enum: ['active', 'suspended', 'trial', 'pending'],
      default: 'active',
      index: true,
    },
    subscription: {
      plan: {
        type: String,
        enum: ['starter', 'growth', 'enterprise'],
        default: 'growth',
      },
      status: {
        type: String,
        enum: ['active', 'trialing', 'past_due', 'cancelled'],
        default: 'active',
      },
      priceMonthly: { type: Number, default: 2999 },
      startsAt: { type: Date, default: Date.now },
      expiresAt: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
      maxTables: { type: Number, default: 50 },
      maxStaff: { type: Number, default: 30 },
    },
    settings: {
      currency: { type: String, default: 'INR' },
      currencySymbol: { type: String, default: '₹' },
      taxRate: { type: Number, default: 5, min: 0, max: 50 }, // total GST % (split equally into CGST + SGST)
      serviceChargeRate: { type: Number, default: 5, min: 0, max: 25 },
      defaultDiscountPercent: { type: Number, default: 0, min: 0, max: 90 },
      allowCustomerPayment: { type: Boolean, default: true },
      acceptCash: { type: Boolean, default: true },
      acceptUpi: { type: Boolean, default: true },
      acceptCard: { type: Boolean, default: true },
      upiId: { type: String, default: '' },
      upiPayeeName: { type: String, default: '' },
      invoicePrefix: { type: String, default: 'INV' },
      defaultPrepMinutes: { type: Number, default: 18 },
      invoiceFormat: { type: String, enum: ['a4', 'thermal_80', 'thermal_58'], default: 'thermal_80' },
      taxMaster: {
        type: [
          {
            name: { type: String, required: true, trim: true },
            rate: { type: Number, required: true, min: 0, max: 100 },
            splitCgstSgst: { type: Boolean, default: true },
            isActive: { type: Boolean, default: true },
          },
        ],
        default: [
          { name: 'GST 5%', rate: 5, splitCgstSgst: true, isActive: true },
        ],
      },
      themePalette: { type: String, default: 'saffron' },
      accentColor: { type: String, default: '#EA580C' },
      surfaceMode: { type: String, enum: ['cream', 'light', 'dark'], default: 'cream' },
      operatingHours: { type: String, default: '11:00 AM – 11:30 PM' },
      wifiName: { type: String, default: '' },
      wifiPassword: { type: String, default: '' },
      autoAcceptOrders: { type: Boolean, default: false },
      allowSplitBill: { type: Boolean, default: true },
      tableSections: {
        type: [String],
        default: ['Main Hall', 'AC Lounge', 'Rooftop', 'Garden', 'Private Dining'],
      },
      footerNote: { type: String, default: 'Thank you for dining with us! Visit again.' },
    },
  },
  { timestamps: true }
);

hotelSchema.index({ name: 'text', city: 'text', slug: 'text' });

export const Hotel = mongoose.model('Hotel', hotelSchema);
