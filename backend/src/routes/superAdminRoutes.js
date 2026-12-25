import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Hotel } from '../models/Hotel.js';
import { User, ROLES } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Table } from '../models/Table.js';
import { AuditLog } from '../models/AuditLog.js';
import { DemoRequest } from '../models/DemoRequest.js';
import { generateUniqueHotelSlug } from '../utils/slug.js';
import { logAudit } from '../utils/audit.js';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { emitToSuperAdmin } from '../sockets/index.js';

const router = express.Router();

router.use(requireAuth, requireRole(ROLES.SUPER_ADMIN));

const PLAN_PRICING = {
  starter: { priceMonthly: 1499, maxTables: 15, maxStaff: 10 },
  growth: { priceMonthly: 2999, maxTables: 50, maxStaff: 30 },
  enterprise: { priceMonthly: 6999, maxTables: 200, maxStaff: 120 },
};

// Global Analytics Dashboard
router.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalHotels,
      activeHotels,
      suspendedHotels,
      trialHotels,
      totalUsers,
      totalTables,
      orderAgg,
      paymentAgg,
      revenueTrend,
      hotelsByPlan,
      pendingDemos,
      topHotels,
    ] = await Promise.all([
      Hotel.countDocuments(),
      Hotel.countDocuments({ status: 'active' }),
      Hotel.countDocuments({ status: 'suspended' }),
      Hotel.countDocuments({ status: 'trial' }),
      User.countDocuments({ role: { $ne: ROLES.SUPER_ADMIN } }),
      Table.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            grossOrderValue: { $sum: '$grandTotal' },
            activeOrders: {
              $sum: {
                $cond: [{ $in: ['$status', ['new', 'accepted', 'preparing', 'ready', 'served', 'payment_pending']] }, 1, 0],
              },
            },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed', paidAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } },
            revenue: { $sum: '$amount' },
            transactions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Hotel.aggregate([{ $group: { _id: '$subscription.plan', count: { $sum: 1 }, mrr: { $sum: '$subscription.priceMonthly' } } }]),
      DemoRequest.countDocuments({ status: 'new' }),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: '$tenantId', orders: { $sum: 1 }, revenue: { $sum: '$grandTotal' } } },
        { $sort: { revenue: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'hotels',
            localField: '_id',
            foreignField: '_id',
            as: 'hotel',
          },
        },
        { $unwind: '$hotel' },
        {
          $project: {
            _id: 1,
            name: '$hotel.name',
            slug: '$hotel.slug',
            city: '$hotel.city',
            status: '$hotel.status',
            orders: 1,
            revenue: 1,
          },
        },
      ]),
    ]);

    const mrr = hotelsByPlan.reduce((s, p) => s + (p.mrr || 0), 0);

    res.json({
      success: true,
      kpis: {
        totalHotels,
        activeHotels,
        suspendedHotels,
        trialHotels,
        totalUsers,
        totalTables,
        totalOrders: orderAgg[0]?.totalOrders || 0,
        activeOrders: orderAgg[0]?.activeOrders || 0,
        totalRevenue: Math.round((paymentAgg[0]?.totalRevenue || 0) * 100) / 100,
        grossOrderValue: Math.round((orderAgg[0]?.grossOrderValue || 0) * 100) / 100,
        mrr,
        pendingDemos,
      },
      revenueTrend: revenueTrend.map((d) => ({ date: d._id, revenue: Math.round(d.revenue), transactions: d.transactions })),
      hotelsByPlan: hotelsByPlan.map((p) => ({ plan: p._id || 'growth', count: p.count, mrr: p.mrr })),
      topHotels,
    });
  })
);

// Hotels CRUD
router.get(
  '/hotels',
  asyncHandler(async (req, res) => {
    const { search, status, plan } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (plan && plan !== 'all') filter['subscription.plan'] = plan;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { slug: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const hotels = await Hotel.find(filter).sort({ createdAt: -1 }).lean();
    const enriched = await Promise.all(
      hotels.map(async (h) => {
        const [staffCount, tableCount, orderStats] = await Promise.all([
          User.countDocuments({ tenantId: h._id }),
          Table.countDocuments({ tenantId: h._id }),
          Order.aggregate([
            { $match: { tenantId: h._id, status: { $ne: 'cancelled' } } },
            { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$grandTotal' } } },
          ]),
        ]);
        return {
          ...h,
          stats: {
            staffCount,
            tableCount,
            ordersCount: orderStats[0]?.count || 0,
            revenue: Math.round(orderStats[0]?.revenue || 0),
          },
        };
      })
    );

    res.json({ success: true, hotels: enriched });
  })
);

const createHotelSchema = z.object({
  name: z.string().min(2).max(140),
  slug: z.string().optional(),
  tagline: z.string().max(200).optional().default(''),
  logoUrl: z.string().optional().default(''),
  coverImageUrl: z.string().optional().default(''),
  address: z.string().optional().default(''),
  city: z.string().optional().default(''),
  state: z.string().optional().default(''),
  pincode: z.string().optional().default(''),
  phone: z.string().optional().default(''),
  secondaryPhone: z.string().optional().default(''),
  email: z.string().email().or(z.literal('')).optional().default(''),
  gstNumber: z.string().optional().default(''),
  fssaiNumber: z.string().optional().default(''),
  plan: z.enum(['starter', 'growth', 'enterprise']).default('growth'),
  status: z.enum(['active', 'trial', 'suspended', 'pending']).default('active'),
  adminName: z.string().min(2).max(100),
  adminEmail: z.string().email(),
  adminPassword: z.string().min(6).max(100),
  adminPhone: z.string().optional().default(''),
  initialTables: z.number().int().min(0).max(100).optional().default(8),
});

router.post(
  '/hotels',
  validate(createHotelSchema),
  asyncHandler(async (req, res) => {
    const data = req.body;
    const existingAdmin = await User.exists({ email: data.adminEmail.toLowerCase() });
    if (existingAdmin) {
      throw new ApiError(409, 'A user with this Hotel Admin email already exists.');
    }

    const slug = await generateUniqueHotelSlug(Hotel, data.slug || data.name);
    const planMeta = PLAN_PRICING[data.plan] || PLAN_PRICING.growth;

    const hotel = await Hotel.create({
      name: data.name,
      slug,
      tagline: data.tagline || 'Warm hospitality & digital table dining',
      logoUrl: data.logoUrl,
      coverImageUrl: data.coverImageUrl || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
      address: data.address,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      phone: data.phone,
      secondaryPhone: data.secondaryPhone,
      email: data.email || data.adminEmail,
      gstNumber: data.gstNumber,
      fssaiNumber: data.fssaiNumber,
      status: data.status,
      subscription: {
        plan: data.plan,
        status: data.status === 'trial' ? 'trialing' : 'active',
        ...planMeta,
      },
      settings: {
        upiPayeeName: data.name,
        invoicePrefix: slug.slice(0, 3).toUpperCase(),
      },
    });

    const adminUser = await User.create({
      tenantId: hotel._id,
      name: data.adminName,
      email: data.adminEmail.toLowerCase(),
      phone: data.adminPhone || data.phone,
      passwordHash: await bcrypt.hash(data.adminPassword, 10),
      role: ROLES.HOTEL_ADMIN,
      isActive: true,
    });

    // Provision starter tables with unique QR tokens
    if (data.initialTables > 0) {
      const tableDocs = Array.from({ length: data.initialTables }, (_, idx) => ({
        tenantId: hotel._id,
        tableNumber: String(idx + 1),
        label: `Table ${idx + 1}`,
        section: idx < Math.ceil(data.initialTables * 0.6) ? 'Main Hall' : 'AC Lounge',
        capacity: idx % 3 === 0 ? 6 : 4,
      }));
      await Table.insertMany(tableDocs);
    }

    await logAudit({
      req,
      tenantId: hotel._id,
      action: 'HOTEL_CREATED',
      entityType: 'Hotel',
      entityId: hotel._id,
      description: `Onboarded hotel "${hotel.name}" (/${hotel.slug}) on ${data.plan} plan`,
    });
    emitToSuperAdmin('hotel:created', { _id: hotel._id, name: hotel.name, slug: hotel.slug });

    res.status(201).json({
      success: true,
      hotel,
      admin: adminUser,
      message: `Hotel "${hotel.name}" onboarded with slug /hotel/${hotel.slug}`,
    });
  })
);

router.patch(
  '/hotels/:id',
  asyncHandler(async (req, res) => {
    const hotel = await Hotel.findById(req.params.id);
    if (!hotel) throw new ApiError(404, 'Hotel not found.');

    const allowed = [
      'name', 'tagline', 'description', 'logoUrl', 'coverImageUrl',
      'address', 'city', 'state', 'pincode', 'phone', 'secondaryPhone',
      'email', 'website', 'gstNumber', 'fssaiNumber', 'status',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) hotel[key] = req.body[key];
    }

    if (req.body.slug && req.body.slug !== hotel.slug) {
      hotel.slug = await generateUniqueHotelSlug(Hotel, req.body.slug, hotel._id);
    }

    if (req.body.subscription) {
      const plan = req.body.subscription.plan || hotel.subscription.plan;
      const planMeta = PLAN_PRICING[plan] || PLAN_PRICING.growth;
      hotel.subscription = {
        ...hotel.subscription.toObject(),
        ...planMeta,
        ...req.body.subscription,
      };
    }

    await hotel.save();
    await logAudit({
      req,
      tenantId: hotel._id,
      action: 'HOTEL_UPDATED',
      entityType: 'Hotel',
      entityId: hotel._id,
      description: `Updated hotel "${hotel.name}" (status: ${hotel.status})`,
    });

    res.json({ success: true, hotel, message: 'Hotel updated successfully.' });
  })
);

router.patch(
  '/hotels/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['active', 'suspended', 'trial', 'pending'].includes(status)) {
      throw new ApiError(400, 'Invalid hotel status.');
    }
    const hotel = await Hotel.findByIdAndUpdate(req.params.id, { $set: { status } }, { new: true });
    if (!hotel) throw new ApiError(404, 'Hotel not found.');

    await logAudit({
      req,
      tenantId: hotel._id,
      action: status === 'suspended' ? 'HOTEL_SUSPENDED' : 'HOTEL_ACTIVATED',
      entityType: 'Hotel',
      entityId: hotel._id,
      description: `Changed "${hotel.name}" status to ${status}`,
    });

    res.json({ success: true, hotel, message: `Hotel status updated to ${status}.` });
  })
);

// Global Users Directory
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { role, tenantId, search } = req.query;
    const filter = { role: { $ne: ROLES.SUPER_ADMIN } };
    if (role && role !== 'all') filter.role = role;
    if (tenantId && tenantId !== 'all') filter.tenantId = tenantId;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    const users = await User.find(filter)
      .populate('tenantId', 'name slug status')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, users });
  })
);

router.patch(
  '/users/:id/toggle',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user || user.role === ROLES.SUPER_ADMIN) {
      throw new ApiError(404, 'Staff user not found.');
    }
    user.isActive = !user.isActive;
    await user.save();
    await logAudit({
      req,
      tenantId: user.tenantId,
      action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      entityType: 'User',
      entityId: user._id,
      description: `${user.isActive ? 'Activated' : 'Deactivated'} user ${user.email}`,
    });
    res.json({ success: true, user });
  })
);

// Global Audit Logs
router.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const { limit = 80, tenantId, action } = req.query;
    const filter = {};
    if (tenantId && tenantId !== 'all') filter.tenantId = tenantId;
    if (action) filter.action = { $regex: action, $options: 'i' };

    const logs = await AuditLog.find(filter)
      .populate('tenantId', 'name slug')
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 80, 300))
      .lean();
    res.json({ success: true, logs });
  })
);

// Demo Requests Inbox
router.get(
  '/demo-requests',
  asyncHandler(async (_req, res) => {
    const requests = await DemoRequest.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, requests });
  })
);

router.patch(
  '/demo-requests/:id',
  asyncHandler(async (req, res) => {
    const { status, notes } = req.body;
    const doc = await DemoRequest.findByIdAndUpdate(
      req.params.id,
      { $set: { ...(status ? { status } : {}), ...(notes !== undefined ? { notes } : {}) } },
      { new: true }
    );
    if (!doc) throw new ApiError(404, 'Demo request not found.');
    res.json({ success: true, request: doc });
  })
);

export default router;
