import mongoose from 'mongoose';

const addOnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const variantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const menuItemSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuCategory', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, default: '', maxlength: 500 },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0, default: null },
    imageUrl: { type: String, default: '' },
    foodType: {
      type: String,
      enum: ['veg', 'non_veg', 'vegan', 'egg'],
      default: 'veg',
      index: true,
    },
    spiceLevel: {
      type: String,
      enum: ['mild', 'medium', 'hot', 'extra_hot'],
      default: 'medium',
    },
    prepTimeMinutes: { type: Number, default: 15, min: 1, max: 180 },
    isAvailable: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false },
    isSpecial: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    allergens: [{ type: String, trim: true }],
    tags: [{ type: String, trim: true }],
    variants: [variantSchema],
    addOns: [addOnSchema],
    sortOrder: { type: Number, default: 0 },
    totalOrderedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

menuItemSchema.index({ tenantId: 1, categoryId: 1, isAvailable: 1 });
menuItemSchema.index({ tenantId: 1, name: 'text', description: 'text' });

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
