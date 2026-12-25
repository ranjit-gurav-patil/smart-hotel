import mongoose from 'mongoose';

const demoRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true, maxlength: 25 },
    hotelName: { type: String, required: true, trim: true, maxlength: 140 },
    city: { type: String, trim: true, default: '' },
    tableCount: { type: String, default: '10-30' },
    message: { type: String, trim: true, default: '', maxlength: 1000 },
    status: {
      type: String,
      enum: ['new', 'contacted', 'converted', 'closed'],
      default: 'new',
      index: true,
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const DemoRequest = mongoose.model('DemoRequest', demoRequestSchema);
