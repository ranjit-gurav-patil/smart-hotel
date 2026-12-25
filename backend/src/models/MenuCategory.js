import mongoose from 'mongoose';

const menuCategorySchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, trim: true, default: '', maxlength: 300 },
    imageUrl: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

menuCategorySchema.index({ tenantId: 1, slug: 1 }, { unique: true });
menuCategorySchema.index({ tenantId: 1, sortOrder: 1 });

export const MenuCategory = mongoose.model('MenuCategory', menuCategorySchema);
