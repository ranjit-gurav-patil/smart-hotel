import { verifyToken } from '../utils/jwt.js';
import { User, ROLES } from '../models/User.js';
import { Hotel } from '../models/Hotel.js';
import { ApiError } from './errorHandler.js';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      throw new ApiError(401, 'Authentication required. Please sign in.');
    }

    const payload = verifyToken(token);
    const user = await User.findById(payload.sub).lean();
    if (!user || !user.isActive) {
      throw new ApiError(401, 'Account is inactive or no longer exists.');
    }

    // Check hotel suspension status for non-super-admin users
    if (user.role !== ROLES.SUPER_ADMIN && user.tenantId) {
      const hotel = await Hotel.findById(user.tenantId).select('status slug name').lean();
      if (!hotel) {
        throw new ApiError(403, 'Associated hotel account was not found.');
      }
      if (hotel.status === 'suspended') {
        throw new ApiError(403, 'This hotel account has been suspended. Please contact Savora support.');
      }
      req.hotel = hotel;
    }

    req.user = user;
    req.tenantId = user.tenantId ? user.tenantId.toString() : null;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Session expired or invalid token. Please sign in again.'));
    }
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
}

/**
 * Ensures the authenticated user has access to the tenant identified by :slug param.
 * - Super Admins may access any tenant by slug.
 * - Hotel staff MUST belong to the exact tenantId resolved from :slug.
 */
export async function enforceTenantBySlug(req, _res, next) {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    if (!slug) {
      throw new ApiError(400, 'Hotel identifier is required.');
    }

    const hotel = await Hotel.findOne({ slug });
    if (!hotel) {
      throw new ApiError(404, 'Hotel not found.');
    }

    if (req.user.role !== ROLES.SUPER_ADMIN) {
      if (!req.user.tenantId || req.user.tenantId.toString() !== hotel._id.toString()) {
        throw new ApiError(403, 'Cross-tenant access denied.');
      }
      if (hotel.status === 'suspended') {
        throw new ApiError(403, 'This hotel account is currently suspended.');
      }
    }

    req.hotel = hotel;
    req.tenantId = hotel._id.toString();
    next();
  } catch (err) {
    next(err);
  }
}
