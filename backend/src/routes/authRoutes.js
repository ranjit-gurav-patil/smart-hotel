import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User, ROLES } from '../models/User.js';
import { Hotel } from '../models/Hotel.js';
import { signToken } from '../utils/jwt.js';
import { logAudit } from '../utils/audit.js';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(4),
  hotelSlug: z.string().optional().nullable(),
});

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password, hotelSlug } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated. Contact your administrator.');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    let hotel = null;
    if (user.role !== ROLES.SUPER_ADMIN) {
      hotel = await Hotel.findById(user.tenantId).select('name slug logoUrl status settings subscription').lean();
      if (!hotel) {
        throw new ApiError(403, 'Hotel workspace not found.');
      }
      if (hotelSlug && hotel.slug !== hotelSlug.toLowerCase().trim()) {
        throw new ApiError(403, `This account belongs to ${hotel.name}, not "${hotelSlug}".`);
      }
      if (hotel.status === 'suspended') {
        throw new ApiError(403, 'This hotel account is currently suspended. Contact Savora support.');
      }
    } else if (hotelSlug) {
      hotel = await Hotel.findOne({ slug: hotelSlug.toLowerCase().trim() })
        .select('name slug logoUrl status settings subscription')
        .lean();
    }

    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

    const token = signToken(user);
    await logAudit({
      req,
      tenantId: user.tenantId,
      actor: user,
      action: 'AUTH_LOGIN',
      entityType: 'User',
      entityId: user._id,
      description: `${user.name} (${user.role}) signed in`,
    });

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        tenantId: user.tenantId,
        assignedSections: user.assignedSections,
        avatarUrl: user.avatarUrl,
      },
      hotel,
    });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    let hotel = null;
    if (req.user.tenantId) {
      hotel = await Hotel.findById(req.user.tenantId)
        .select('name slug logoUrl coverImageUrl status settings subscription city phone email gstNumber')
        .lean();
    }
    res.json({
      success: true,
      user: req.user,
      hotel,
    });
  })
);

const changePasswordSchema = z.object({
  currentPassword: z.string().min(4),
  newPassword: z.string().min(6).max(100),
});

router.post(
  '/change-password',
  requireAuth,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('+passwordHash');
    const valid = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
    if (!valid) {
      throw new ApiError(400, 'Current password is incorrect.');
    }
    user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    await user.save();

    await logAudit({
      req,
      tenantId: user.tenantId,
      actor: user,
      action: 'AUTH_PASSWORD_CHANGED',
      entityType: 'User',
      entityId: user._id,
      description: `${user.name} updated their password`,
    });

    res.json({ success: true, message: 'Password updated successfully.' });
  })
);

export default router;
