import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Hotel } from '../models/Hotel.js';
import { User, ROLES } from '../models/User.js';
import { MenuCategory } from '../models/MenuCategory.js';
import { MenuItem } from '../models/MenuItem.js';
import { Table } from '../models/Table.js';
import { Order, ORDER_STATUSES, ITEM_STATUSES } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Invoice } from '../models/Invoice.js';
import { WaiterCall } from '../models/WaiterCall.js';
import { AuditLog } from '../models/AuditLog.js';
import { calculateOrderTotals, generateCode, roundMoney } from '../utils/calcTotals.js';
import { generateUniqueCategorySlug } from '../utils/slug.js';
import { buildTableMenuUrl, generateQrDataUrl } from '../utils/qr.js';
import { logAudit } from '../utils/audit.js';
import { streamSalesReportPdf, streamSalesReportExcel, streamInvoicesReportPdf, streamInvoicesReportExcel } from '../utils/reports.js';
import { issueOrUpdateInvoice } from './publicRoutes.js';
import { emitToTenant, emitToTable } from '../sockets/index.js';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { requireAuth, requireRole, enforceTenantBySlug } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router({ mergeParams: true });

// Every route under /api/hotels/:slug requires valid auth AND strict tenant ownership!
router.use(requireAuth, enforceTenantBySlug);

const ADMIN_MANAGER = [ROLES.SUPER_ADMIN, ROLES.HOTEL_ADMIN, ROLES.MANAGER];
const FLOOR_STAFF = [ROLES.SUPER_ADMIN, ROLES.HOTEL_ADMIN, ROLES.MANAGER, ROLES.WAITER];
const KITCHEN_ACCESS = [ROLES.SUPER_ADMIN, ROLES.HOTEL_ADMIN, ROLES.MANAGER, ROLES.KITCHEN, ROLES.WAITER];

// ------------------------------------------------------------
// Hotel Profile & Settings
// ------------------------------------------------------------
router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    res.json({ success: true, hotel: req.hotel });
  })
);

router.patch(
  '/profile',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const hotel = req.hotel;
    const allowed = [
      'name', 'tagline', 'description', 'logoUrl', 'coverImageUrl',
      'address', 'city', 'state', 'pincode', 'phone', 'secondaryPhone',
      'email', 'website', 'gstNumber', 'fssaiNumber', 'cuisineTypes',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) hotel[key] = req.body[key];
    }
    if (req.body.settings && typeof req.body.settings === 'object') {
      hotel.settings = {
        ...hotel.settings.toObject(),
        ...req.body.settings,
      };
    }
    await hotel.save();
    await logAudit({
      req,
      tenantId: hotel._id,
      action: 'HOTEL_SETTINGS_UPDATED',
      entityType: 'Hotel',
      entityId: hotel._id,
      description: `Updated profile/settings for ${hotel.name}`,
    });
    res.json({ success: true, hotel, message: 'Hotel settings saved successfully.' });
  })
);

// ------------------------------------------------------------
// Menu Categories CRUD
// ------------------------------------------------------------
router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const categories = await MenuCategory.find({ tenantId: req.tenantId }).sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, categories });
  })
);

const categorySchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().max(300).optional().default(''),
  imageUrl: z.string().optional().default(''),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

router.post(
  '/categories',
  requireRole(...ADMIN_MANAGER),
  validate(categorySchema),
  asyncHandler(async (req, res) => {
    const slug = await generateUniqueCategorySlug(MenuCategory, req.tenantId, req.body.name);
    const category = await MenuCategory.create({
      tenantId: req.tenantId,
      slug,
      ...req.body,
    });
    res.status(201).json({ success: true, category, message: 'Category created.' });
  })
);

router.patch(
  '/categories/:id',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const category = await MenuCategory.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!category) throw new ApiError(404, 'Category not found.');
    const allowed = ['name', 'description', 'imageUrl', 'sortOrder', 'isActive'];
    for (const k of allowed) if (req.body[k] !== undefined) category[k] = req.body[k];
    if (req.body.name) category.slug = await generateUniqueCategorySlug(MenuCategory, req.tenantId, req.body.name, category._id);
    await category.save();
    res.json({ success: true, category });
  })
);

router.delete(
  '/categories/:id',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const inUse = await MenuItem.countDocuments({ tenantId: req.tenantId, categoryId: req.params.id });
    if (inUse > 0) {
      throw new ApiError(400, `Cannot delete category with ${inUse} menu items. Move or delete them first.`);
    }
    await MenuCategory.deleteOne({ _id: req.params.id, tenantId: req.tenantId });
    res.json({ success: true, message: 'Category deleted.' });
  })
);

// ------------------------------------------------------------
// Menu Items CRUD
// ------------------------------------------------------------
router.get(
  '/menu-items',
  asyncHandler(async (req, res) => {
    const { categoryId, foodType, available, search } = req.query;
    const filter = { tenantId: req.tenantId };
    if (categoryId && categoryId !== 'all') filter.categoryId = categoryId;
    if (foodType && foodType !== 'all') filter.foodType = foodType;
    if (available === 'true') filter.isAvailable = true;
    if (available === 'false') filter.isAvailable = false;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const items = await MenuItem.find(filter)
      .populate('categoryId', 'name slug')
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    res.json({ success: true, items });
  })
);

const menuItemSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional().default(''),
  price: z.number().min(0),
  originalPrice: z.number().min(0).nullable().optional(),
  imageUrl: z.string().optional().default(''),
  foodType: z.enum(['veg', 'non_veg', 'vegan', 'egg']).default('veg'),
  spiceLevel: z.enum(['mild', 'medium', 'hot', 'extra_hot']).default('medium'),
  prepTimeMinutes: z.number().int().min(1).max(180).default(15),
  isAvailable: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isSpecial: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([]),
  variants: z.array(z.object({ name: z.string().min(1), price: z.number().min(0) })).optional().default([]),
  addOns: z.array(z.object({ name: z.string().min(1), price: z.number().min(0) })).optional().default([]),
});

router.post(
  '/menu-items',
  requireRole(...ADMIN_MANAGER),
  validate(menuItemSchema),
  asyncHandler(async (req, res) => {
    const cat = await MenuCategory.exists({ _id: req.body.categoryId, tenantId: req.tenantId });
    if (!cat) throw new ApiError(400, 'Selected category does not belong to this hotel.');
    const item = await MenuItem.create({ tenantId: req.tenantId, ...req.body });
    await logAudit({
      req,
      tenantId: req.tenantId,
      action: 'MENU_ITEM_CREATED',
      entityType: 'MenuItem',
      entityId: item._id,
      description: `Added dish "${item.name}" (${item.price})`,
    });
    res.status(201).json({ success: true, item, message: 'Menu item added.' });
  })
);

router.patch(
  '/menu-items/:id',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const item = await MenuItem.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!item) throw new ApiError(404, 'Menu item not found.');
    const allowed = [
      'categoryId', 'name', 'description', 'price', 'originalPrice', 'imageUrl',
      'foodType', 'spiceLevel', 'prepTimeMinutes', 'isAvailable', 'isFeatured',
      'isSpecial', 'isBestSeller', 'tags', 'variants', 'addOns', 'sortOrder',
    ];
    for (const k of allowed) if (req.body[k] !== undefined) item[k] = req.body[k];
    await item.save();
    res.json({ success: true, item, message: 'Menu item updated.' });
  })
);

router.delete(
  '/menu-items/:id',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const deleted = await MenuItem.findOneAndDelete({ _id: req.params.id, tenantId: req.tenantId });
    if (!deleted) throw new ApiError(404, 'Menu item not found.');
    res.json({ success: true, message: 'Menu item deleted.' });
  })
);

// ------------------------------------------------------------
// Tables & QR Management
// ------------------------------------------------------------
router.get(
  '/tables',
  asyncHandler(async (req, res) => {
    const tables = await Table.find({ tenantId: req.tenantId })
      .populate('activeOrderId', 'orderNumber status grandTotal dueAmount paymentStatus guestCount createdAt items')
      .sort({ section: 1, tableNumber: 1 })
      .lean();

    const sorted = tables.sort((a, b) => {
      const na = parseInt(a.tableNumber, 10);
      const nb = parseInt(b.tableNumber, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.tableNumber.localeCompare(b.tableNumber);
    });

    const withUrls = sorted.map((t) => ({
      ...t,
      qrUrl: buildTableMenuUrl(req.hotel.slug, t.qrToken),
    }));

    res.json({ success: true, tables: withUrls });
  })
);

router.get(
  '/tables/qr-sheet',
  requireRole(...ADMIN_MANAGER, ROLES.WAITER),
  asyncHandler(async (req, res) => {
    const tables = await Table.find({ tenantId: req.tenantId, isActive: true }).lean();
    const sorted = tables.sort((a, b) => {
      const na = parseInt(a.tableNumber, 10);
      const nb = parseInt(b.tableNumber, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.tableNumber.localeCompare(b.tableNumber);
    });
    const sheet = await Promise.all(
      sorted.map(async (t) => {
        const qrUrl = buildTableMenuUrl(req.hotel.slug, t.qrToken);
        const qrDataUrl = await generateQrDataUrl(qrUrl, '#1C1917');
        return { ...t, qrUrl, qrDataUrl };
      })
    );
    res.json({ success: true, hotel: req.hotel, tables: sheet });
  })
);

router.get(
  '/tables/:id/qr',
  asyncHandler(async (req, res) => {
    const table = await Table.findOne({ _id: req.params.id, tenantId: req.tenantId }).lean();
    if (!table) throw new ApiError(404, 'Table not found.');
    const qrUrl = buildTableMenuUrl(req.hotel.slug, table.qrToken);
    const qrDataUrl = await generateQrDataUrl(qrUrl, '#1C1917');
    res.json({ success: true, table, qrUrl, qrDataUrl });
  })
);

const createTableSchema = z.object({
  tableNumber: z.string().min(1).max(20),
  label: z.string().max(40).optional().default(''),
  section: z.string().min(1).max(50).default('Main Hall'),
  capacity: z.number().int().min(1).max(30).default(4),
});

router.post(
  '/tables',
  requireRole(...ADMIN_MANAGER),
  validate(createTableSchema),
  asyncHandler(async (req, res) => {
    const table = await Table.create({
      tenantId: req.tenantId,
      tableNumber: req.body.tableNumber,
      label: req.body.label || `Table ${req.body.tableNumber}`,
      section: req.body.section,
      capacity: req.body.capacity,
    });
    const qrUrl = buildTableMenuUrl(req.hotel.slug, table.qrToken);
    const qrDataUrl = await generateQrDataUrl(qrUrl);
    res.status(201).json({ success: true, table: { ...table.toObject(), qrUrl, qrDataUrl }, message: 'Table created with unique QR code.' });
  })
);

router.post(
  '/tables/bulk',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const section = String(req.body.section || 'Main Hall').trim();
    const capacity = Math.min(Math.max(Number(req.body.capacity) || 4, 1), 30);

    let targetCount = Number(req.body.count) || 0;
    let startNumber = Math.max(Number(req.body.startNumber) || 1, 1);

    if (req.body.targetTotal) {
      const total = Math.min(Math.max(Number(req.body.targetTotal) || 1, 1), 200);
      const existing = await Table.find({ tenantId: req.tenantId }).select('tableNumber').lean();
      const existingNums = new Set(existing.map((e) => String(e.tableNumber)));
      const created = [];
      for (let num = 1; num <= total; num++) {
        if (existingNums.has(String(num))) continue;
        const t = await Table.create({
          tenantId: req.tenantId,
          tableNumber: String(num),
          label: `Table ${num}`,
          section,
          capacity,
        });
        created.push(t);
      }
      return res.status(201).json({
        success: true,
        created,
        message: created.length
          ? `Generated ${created.length} new table(s) & unique QR codes (total up to Table ${total}).`
          : `All tables 1–${total} already exist.`,
      });
    }

    const count = Math.min(Math.max(targetCount || 4, 1), 100);
    const created = [];
    for (let i = 0; i < count; i++) {
      const tableNumber = String(startNumber + i);
      const exists = await Table.exists({ tenantId: req.tenantId, tableNumber });
      if (exists) continue;
      const t = await Table.create({
        tenantId: req.tenantId,
        tableNumber,
        label: `Table ${tableNumber}`,
        section,
        capacity,
      });
      created.push(t);
    }
    res.status(201).json({ success: true, created, message: `Created ${created.length} new tables with unique QR codes.` });
  })
);

router.patch(
  '/tables/:id',
  requireRole(...ADMIN_MANAGER, ROLES.WAITER),
  asyncHandler(async (req, res) => {
    const table = await Table.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!table) throw new ApiError(404, 'Table not found.');
    const allowed = req.user.role === ROLES.WAITER ? ['status'] : ['tableNumber', 'label', 'section', 'capacity', 'status', 'isActive'];
    for (const k of allowed) if (req.body[k] !== undefined) table[k] = req.body[k];
    await table.save();
    emitToTenant(req.tenantId, 'table:updated', { tableId: table._id, status: table.status });
    res.json({ success: true, table });
  })
);

router.delete(
  '/tables/:id',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const table = await Table.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!table) throw new ApiError(404, 'Table not found.');
    if (table.activeOrderId) {
      throw new ApiError(400, 'Cannot delete a table with an active order.');
    }
    await Table.deleteOne({ _id: table._id });
    res.json({ success: true, message: 'Table deleted.' });
  })
);

// ------------------------------------------------------------
// Staff / Employee Management
// ------------------------------------------------------------
router.get(
  '/staff',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const staff = await User.find({ tenantId: req.tenantId }).sort({ role: 1, name: 1 }).lean();
    res.json({ success: true, staff });
  })
);

const createStaffSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().max(25).optional().default(''),
  password: z.string().min(6).max(100),
  role: z.enum([ROLES.HOTEL_ADMIN, ROLES.MANAGER, ROLES.WAITER, ROLES.KITCHEN]),
  assignedSections: z.array(z.string()).optional().default([]),
});

router.post(
  '/staff',
  requireRole(...ADMIN_MANAGER),
  validate(createStaffSchema),
  asyncHandler(async (req, res) => {
    const exists = await User.exists({ email: req.body.email.toLowerCase() });
    if (exists) throw new ApiError(409, 'A user with this email already exists.');

    const user = await User.create({
      tenantId: req.tenantId,
      name: req.body.name,
      email: req.body.email.toLowerCase(),
      phone: req.body.phone,
      passwordHash: await bcrypt.hash(req.body.password, 10),
      role: req.body.role,
      assignedSections: req.body.assignedSections,
      isActive: true,
    });
    await logAudit({
      req,
      tenantId: req.tenantId,
      action: 'STAFF_CREATED',
      entityType: 'User',
      entityId: user._id,
      description: `Added ${user.role} "${user.name}" (${user.email})`,
    });
    res.status(201).json({ success: true, user, message: 'Staff member added.' });
  })
);

router.patch(
  '/staff/:id',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!user) throw new ApiError(404, 'Staff member not found.');
    const allowed = ['name', 'phone', 'role', 'isActive', 'assignedSections'];
    for (const k of allowed) if (req.body[k] !== undefined) user[k] = req.body[k];
    if (req.body.password && req.body.password.length >= 6) {
      user.passwordHash = await bcrypt.hash(req.body.password, 10);
    }
    await user.save();
    res.json({ success: true, user });
  })
);

// ------------------------------------------------------------
// Orders & Lifecycle Management (Admin, Manager, Waiter, KDS)
// ------------------------------------------------------------
router.get(
  '/orders',
  requireRole(...KITCHEN_ACCESS),
  asyncHandler(async (req, res) => {
    const { status, scope, tableId, search, limit = 100 } = req.query;
    const filter = { tenantId: req.tenantId };
    if (scope === 'live') {
      filter.status = { $in: ['new', 'accepted', 'preparing', 'ready', 'served', 'payment_pending', 'paid'] };
    } else if (scope === 'kitchen') {
      filter.status = { $in: ['new', 'accepted', 'preparing', 'ready'] };
    } else if (status && status !== 'all') {
      filter.status = status;
    }
    if (tableId) filter.tableId = tableId;
    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
        { tableNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
      ];
    }

    const orders = await Order.find(filter)
      .sort(scope === 'kitchen' ? { priority: -1, createdAt: 1 } : { createdAt: -1 })
      .limit(Math.min(Number(limit) || 100, 300))
      .lean();

    res.json({ success: true, orders });
  })
);

router.get(
  '/orders/:id',
  requireRole(...KITCHEN_ACCESS),
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ _id: req.params.id, tenantId: req.tenantId }).lean();
    if (!order) throw new ApiError(404, 'Order not found.');
    const [payments, invoice] = await Promise.all([
      Payment.find({ tenantId: req.tenantId, orderId: order._id }).sort({ paidAt: -1 }).lean(),
      order.invoiceId ? Invoice.findOne({ _id: order.invoiceId, tenantId: req.tenantId }).lean() : null,
    ]);
    res.json({ success: true, order, payments, invoice });
  })
);

// Staff create or append order (Waiter / Manager / Admin POS)
const staffOrderSchema = z.object({
  tableId: z.string().min(1),
  items: z.array(
    z.object({
      menuItemId: z.string().min(1),
      quantity: z.number().int().min(1).max(50),
      variantName: z.string().optional().default(''),
      addOnNames: z.array(z.string()).optional().default([]),
      specialInstructions: z.string().max(300).optional().default(''),
    })
  ).min(1),
  customerName: z.string().max(100).optional().default('Guest'),
  guestCount: z.number().int().min(1).max(30).optional().default(2),
  priority: z.enum(['normal', 'high', 'rush']).optional().default('normal'),
  notes: z.string().max(500).optional().default(''),
});

router.post(
  '/orders',
  requireRole(...FLOOR_STAFF),
  validate(staffOrderSchema),
  asyncHandler(async (req, res) => {
    const hotel = req.hotel;
    const table = await Table.findOne({ _id: req.body.tableId, tenantId: req.tenantId });
    if (!table) throw new ApiError(404, 'Table not found.');

    const menuDocs = await MenuItem.find({
      _id: { $in: req.body.items.map((i) => i.menuItemId) },
      tenantId: req.tenantId,
    }).populate('categoryId', 'name').lean();
    const map = new Map(menuDocs.map((m) => [m._id.toString(), m]));

    let activeOrder = table.activeOrderId
      ? await Order.findOne({ _id: table.activeOrderId, tenantId: req.tenantId })
      : null;
    if (activeOrder && ['closed', 'cancelled', 'paid'].includes(activeOrder.status)) activeOrder = null;

    const round = activeOrder ? (activeOrder.currentRound || 1) + 1 : 1;
    const resolvedItems = req.body.items.map((input) => {
      const doc = map.get(input.menuItemId);
      if (!doc) throw new ApiError(400, 'Selected item not found.');
      let unitPrice = doc.price;
      let variant = { name: '', price: 0 };
      if (input.variantName && doc.variants?.length) {
        const v = doc.variants.find((x) => x.name === input.variantName);
        if (v) { unitPrice = v.price; variant = { name: v.name, price: v.price }; }
      }
      const addOns = (input.addOnNames || [])
        .map((n) => doc.addOns?.find((a) => a.name === n))
        .filter(Boolean)
        .map((a) => ({ name: a.name, price: a.price }));
      const addOnSum = addOns.reduce((s, a) => s + a.price, 0);
      return {
        menuItemId: doc._id,
        name: doc.name,
        categoryName: doc.categoryId?.name || '',
        imageUrl: doc.imageUrl || '',
        foodType: doc.foodType || 'veg',
        unitPrice,
        quantity: input.quantity,
        variant,
        addOns,
        specialInstructions: input.specialInstructions || '',
        prepTimeMinutes: doc.prepTimeMinutes || 15,
        status: 'accepted',
        roundNumber: round,
        addedBy: req.user.role === ROLES.WAITER ? 'waiter' : req.user.role === ROLES.MANAGER ? 'manager' : 'hotel_admin',
        totalPrice: roundMoney((unitPrice + addOnSum) * input.quantity),
      };
    });

    if (activeOrder) {
      activeOrder.items.push(...resolvedItems);
      activeOrder.currentRound = round;
      if (req.body.priority === 'rush') activeOrder.priority = 'rush';
      const totals = calculateOrderTotals({
        items: activeOrder.items,
        discountType: activeOrder.discountType,
        discountValue: activeOrder.discountValue,
        serviceChargeRate: activeOrder.serviceChargeRate,
        taxRate: activeOrder.taxRate,
        taxMaster: hotel.settings?.taxMaster,
        paidAmount: activeOrder.paidAmount,
      });
      Object.assign(activeOrder, totals);
      activeOrder.statusHistory.push({
        status: activeOrder.status,
        note: `${req.user.name} added ${resolvedItems.reduce((s, i) => s + i.quantity, 0)} item(s) (Round ${round})`,
        changedBy: req.user.name,
        changedByRole: req.user.role,
      });
      await activeOrder.save();
      emitToTenant(req.tenantId, 'order:updated', activeOrder);
      emitToTable(table._id, 'order:updated', activeOrder);
      return res.json({ success: true, addedToExisting: true, order: activeOrder });
    }

    const totals = calculateOrderTotals({
      items: resolvedItems,
      serviceChargeRate: hotel.settings?.serviceChargeRate || 0,
      taxRate: hotel.settings?.taxRate ?? 5,
      taxMaster: hotel.settings?.taxMaster,
      paidAmount: 0,
    });

    const order = await Order.create({
      tenantId: req.tenantId,
      orderNumber: generateCode('ORD'),
      tableId: table._id,
      tableNumber: table.tableNumber,
      tableLabel: table.label,
      section: table.section,
      customerName: req.body.customerName,
      guestCount: req.body.guestCount,
      source: req.user.role === ROLES.WAITER ? 'waiter' : 'pos',
      status: 'accepted',
      priority: req.body.priority,
      items: resolvedItems,
      notes: req.body.notes,
      assignedWaiterId: req.user._id,
      acceptedAt: new Date(),
      statusHistory: [
        {
          status: 'accepted',
          note: `Order created by ${req.user.name}`,
          changedBy: req.user.name,
          changedByRole: req.user.role,
        },
      ],
      ...totals,
    });

    table.status = 'occupied';
    table.activeOrderId = order._id;
    table.occupiedSince = new Date();
    await table.save();

    emitToTenant(req.tenantId, 'order:new', order);
    emitToTenant(req.tenantId, 'table:updated', { tableId: table._id, status: 'occupied', activeOrderId: order._id });
    emitToTable(table._id, 'order:updated', order);

    res.status(201).json({ success: true, order, message: 'Order created and sent to kitchen.' });
  })
);

// Update Order Status
router.patch(
  '/orders/:id/status',
  requireRole(...KITCHEN_ACCESS),
  asyncHandler(async (req, res) => {
    const { status, note = '', priority, reason = '' } = req.body;
    const order = await Order.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!order) throw new ApiError(404, 'Order not found.');

    if (priority && ['normal', 'high', 'rush'].includes(priority)) {
      order.priority = priority;
    }

    if (status) {
      if (!ORDER_STATUSES.includes(status)) throw new ApiError(400, 'Invalid order status.');

      if (status === 'cancelled' && ![ROLES.SUPER_ADMIN, ROLES.HOTEL_ADMIN, ROLES.MANAGER].includes(req.user.role)) {
        throw new ApiError(403, 'Only Hotel Admins and Managers can cancel orders.');
      }

      if (status === 'closed' && order.paymentStatus !== 'paid' && order.dueAmount > 0) {
        throw new ApiError(400, 'Order cannot be closed until full payment is received.');
      }

      const now = new Date();
      order.status = status;
      if (status === 'accepted') {
        order.acceptedAt = order.acceptedAt || now;
        order.items.forEach((i) => { if (i.status === 'new') i.status = 'accepted'; });
      }
      if (status === 'preparing') {
        order.preparingAt = order.preparingAt || now;
        order.items.forEach((i) => {
          if (['new', 'accepted'].includes(i.status)) {
            i.status = 'preparing';
            i.prepStartedAt = i.prepStartedAt || now;
          }
        });
      }
      if (status === 'ready') {
        order.readyAt = now;
        if (order.preparingAt || order.acceptedAt || order.createdAt) {
          const ref = order.preparingAt || order.acceptedAt || order.createdAt;
          order.actualPrepMinutes = Math.max(1, Math.round((now - new Date(ref)) / 60000));
        }
        order.items.forEach((i) => {
          if (['new', 'accepted', 'preparing'].includes(i.status)) {
            i.status = 'ready';
            i.readyAt = now;
          }
        });
      }
      if (status === 'served') {
        order.servedAt = now;
        order.items.forEach((i) => {
          if (['new', 'accepted', 'preparing', 'ready'].includes(i.status)) {
            i.status = 'served';
            i.servedAt = now;
          }
        });
      }
      if (status === 'payment_pending') order.paymentPendingAt = now;
      if (status === 'paid') order.paidAt = now;
      if (status === 'closed') {
        order.closedAt = now;
        await Table.updateOne(
          { _id: order.tableId },
          { $set: { status: 'available', activeOrderId: null, occupiedSince: null } }
        );
        emitToTenant(req.tenantId, 'table:updated', { tableId: order.tableId, status: 'available', activeOrderId: null });
      }
      if (status === 'cancelled') {
        order.cancellationReason = reason || note || 'Cancelled by staff';
        order.cancelledBy = req.user.name;
        await Table.updateOne(
          { _id: order.tableId, activeOrderId: order._id },
          { $set: { status: 'available', activeOrderId: null, occupiedSince: null } }
        );
        emitToTenant(req.tenantId, 'table:updated', { tableId: order.tableId, status: 'available', activeOrderId: null });
      }

      order.statusHistory.push({
        status,
        note: note || reason || `Status updated to ${status.replace('_', ' ')}`,
        changedBy: req.user.name,
        changedByRole: req.user.role,
        timestamp: now,
      });
    }

    await order.save();
    await logAudit({
      req,
      tenantId: req.tenantId,
      action: status === 'cancelled' ? 'ORDER_CANCELLED' : 'ORDER_STATUS_UPDATED',
      entityType: 'Order',
      entityId: order._id,
      description: `Order ${order.orderNumber} → ${order.status}${priority ? ` (priority: ${priority})` : ''}`,
    });

    emitToTenant(req.tenantId, 'order:updated', order);
    emitToTable(order.tableId, 'order:updated', order);
    res.json({ success: true, order });
  })
);

// Update Individual Item Status (great for KDS!)
router.patch(
  '/orders/:id/items/:itemId/status',
  requireRole(...KITCHEN_ACCESS),
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!ITEM_STATUSES.includes(status)) throw new ApiError(400, 'Invalid item status.');

    const order = await Order.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!order) throw new ApiError(404, 'Order not found.');
    const item = order.items.id(req.params.itemId);
    if (!item) throw new ApiError(404, 'Order item not found.');

    const now = new Date();
    item.status = status;
    if (status === 'preparing') item.prepStartedAt = item.prepStartedAt || now;
    if (status === 'ready') item.readyAt = now;
    if (status === 'served') item.servedAt = now;

    // Auto-roll up order status based on active items
    const activeItems = order.items.filter((i) => i.status !== 'cancelled');
    if (activeItems.length === 0) {
      order.status = 'cancelled';
    } else if (activeItems.every((i) => i.status === 'served')) {
      order.status = 'served';
      order.servedAt = order.servedAt || now;
    } else if (activeItems.every((i) => ['ready', 'served'].includes(i.status))) {
      order.status = 'ready';
      order.readyAt = now;
    } else if (activeItems.some((i) => i.status === 'preparing')) {
      if (['new', 'accepted'].includes(order.status)) {
        order.status = 'preparing';
        order.preparingAt = order.preparingAt || now;
      }
    }

    if (status === 'cancelled') {
      const totals = calculateOrderTotals({
        items: order.items,
        discountType: order.discountType,
        discountValue: order.discountValue,
        serviceChargeRate: order.serviceChargeRate,
        taxRate: order.taxRate,
        taxMaster: req.hotel.settings?.taxMaster,
        paidAmount: order.paidAmount,
      });
      Object.assign(order, totals);
    }

    await order.save();
    emitToTenant(req.tenantId, 'order:updated', order);
    emitToTable(order.tableId, 'order:updated', order);
    res.json({ success: true, order });
  })
);

// Apply Discount to Order
router.patch(
  '/orders/:id/discount',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const { discountType = 'none', discountValue = 0, discountLabel = '' } = req.body;
    const order = await Order.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!order) throw new ApiError(404, 'Order not found.');

    order.discountType = discountType;
    order.discountValue = Number(discountValue) || 0;
    order.discountLabel = discountLabel;
    const totals = calculateOrderTotals({
      items: order.items,
      discountType: order.discountType,
      discountValue: order.discountValue,
      serviceChargeRate: order.serviceChargeRate,
      taxRate: order.taxRate,
      taxMaster: req.hotel.settings?.taxMaster,
      paidAmount: order.paidAmount,
    });
    Object.assign(order, totals);
    await order.save();

    emitToTenant(req.tenantId, 'order:updated', order);
    emitToTable(order.tableId, 'order:updated', order);
    res.json({ success: true, order });
  })
);

// ------------------------------------------------------------
// Waiter Calls (Assistance Requests)
// ------------------------------------------------------------
router.get(
  '/waiter-calls',
  requireRole(...FLOOR_STAFF),
  asyncHandler(async (req, res) => {
    const calls = await WaiterCall.find({
      tenantId: req.tenantId,
      status: { $ne: 'resolved' },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ success: true, calls });
  })
);

router.patch(
  '/waiter-calls/:id',
  requireRole(...FLOOR_STAFF),
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!['acknowledged', 'resolved'].includes(status)) throw new ApiError(400, 'Invalid status.');
    const update = { status };
    if (status === 'acknowledged') update.acknowledgedBy = req.user._id;
    if (status === 'resolved') { update.resolvedBy = req.user._id; update.resolvedAt = new Date(); }

    const call = await WaiterCall.findOneAndUpdate(
      { _id: req.params.id, tenantId: req.tenantId },
      { $set: update },
      { new: true }
    );
    if (!call) throw new ApiError(404, 'Request not found.');
    emitToTenant(req.tenantId, 'waiter:call_updated', call);
    res.json({ success: true, call });
  })
);

// ------------------------------------------------------------
// Payments & Split Bill Settlement (Staff / POS / Waiter)
// ------------------------------------------------------------
router.post(
  '/orders/:id/payments',
  requireRole(...FLOOR_STAFF),
  asyncHandler(async (req, res) => {
    const { amount, method = 'cash', splitLabel = '', paidByName = 'Guest', transactionRef = '', closeOrder = true, pendingPaymentId } = req.body;
    const order = await Order.findOne({ _id: req.params.id, tenantId: req.tenantId });
    if (!order) throw new ApiError(404, 'Order not found.');
    if (order.status === 'closed') throw new ApiError(400, 'Order is already closed.');

    let payment;
    if (pendingPaymentId) {
      payment = await Payment.findOneAndUpdate(
        { _id: pendingPaymentId, tenantId: req.tenantId, orderId: order._id },
        { $set: { status: 'completed', collectedBy: req.user._id, paidAt: new Date() } },
        { new: true }
      );
      if (!payment) throw new ApiError(404, 'Pending payment not found.');
    } else {
      const payAmt = roundMoney(Math.min(Number(amount) || order.dueAmount, order.dueAmount));
      if (payAmt <= 0) throw new ApiError(400, 'Payment amount must be greater than zero.');
      payment = await Payment.create({
        tenantId: req.tenantId,
        orderId: order._id,
        amount: payAmt,
        method,
        status: 'completed',
        transactionRef: transactionRef || `${method.toUpperCase()}-${Date.now().toString().slice(-6)}`,
        splitLabel,
        paidByName,
        collectedBy: req.user._id,
        gateway: 'manual',
      });
    }

    const totalPaid = roundMoney(order.paidAmount + payment.amount);
    order.paidAmount = totalPaid;
    order.dueAmount = Math.max(0, roundMoney(order.grandTotal - totalPaid));
    order.paymentStatus = order.dueAmount <= 0 ? 'paid' : 'partial';

    if (order.paymentStatus === 'paid') {
      order.paidAt = new Date();
      order.status = closeOrder ? 'closed' : 'paid';
      if (closeOrder) order.closedAt = new Date();
      order.statusHistory.push({
        status: order.status,
        note: `Collected ${req.hotel.settings?.currencySymbol || '₹'}${payment.amount} (${payment.method.toUpperCase()}) by ${req.user.name}`,
        changedBy: req.user.name,
        changedByRole: req.user.role,
      });
    } else {
      order.status = 'payment_pending';
      order.statusHistory.push({
        status: 'payment_pending',
        note: `Partial payment ${req.hotel.settings?.currencySymbol || '₹'}${payment.amount} (${payment.method.toUpperCase()}) collected by ${req.user.name}`,
        changedBy: req.user.name,
        changedByRole: req.user.role,
      });
    }

    await order.save();
    const invoice = await issueOrUpdateInvoice(req.hotel, order);
    payment.invoiceId = invoice._id;
    await payment.save();

    if (order.status === 'closed') {
      await Table.updateOne(
        { _id: order.tableId, activeOrderId: order._id },
        { $set: { status: 'available', activeOrderId: null, occupiedSince: null } }
      );
      emitToTenant(req.tenantId, 'table:updated', { tableId: order.tableId, status: 'available', activeOrderId: null });
    }

    await logAudit({
      req,
      tenantId: req.tenantId,
      action: 'PAYMENT_RECORDED',
      entityType: 'Payment',
      entityId: payment._id,
      description: `Recorded ${payment.method} payment of ${payment.amount} for ${order.orderNumber}`,
    });

    emitToTenant(req.tenantId, 'order:updated', order);
    emitToTenant(req.tenantId, 'payment:received', { orderId: order._id, payment });
    emitToTable(order.tableId, 'order:updated', order);

    res.status(201).json({ success: true, payment, order, invoice });
  })
);

router.get(
  '/invoices',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const { from, to } = req.query;
    const filter = { tenantId: req.tenantId };
    if (from || to) {
      filter.issuedAt = {};
      if (from) { const s = new Date(from); s.setHours(0, 0, 0, 0); filter.issuedAt.$gte = s; }
      if (to) { const e = new Date(to); e.setHours(23, 59, 59, 999); filter.issuedAt.$lte = e; }
    }
    const invoices = await Invoice.find(filter).sort({ issuedAt: -1 }).limit(500).lean();
    res.json({ success: true, invoices });
  })
);

router.get(
  '/invoices/export',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const { from, to, format = 'pdf' } = req.query;
    const filter = { tenantId: req.tenantId };
    let dateLabel = 'All Dates';
    if (from || to) {
      filter.issuedAt = {};
      if (from) { const s = new Date(from); s.setHours(0, 0, 0, 0); filter.issuedAt.$gte = s; }
      if (to) { const e = new Date(to); e.setHours(23, 59, 59, 999); filter.issuedAt.$lte = e; }
      dateLabel = `${from || 'Start'} to ${to || 'Today'}`;
    }
    const invoices = await Invoice.find(filter).sort({ issuedAt: -1 }).limit(1000).lean();
    if (format === 'excel') {
      await streamInvoicesReportExcel(res, { hotel: req.hotel, dateLabel, invoices });
    } else {
      streamInvoicesReportPdf(res, { hotel: req.hotel, dateLabel, invoices });
    }
  })
);

router.get(
  '/invoices/:id',
  requireRole(...FLOOR_STAFF),
  asyncHandler(async (req, res) => {
    const invoice = await Invoice.findOne({ _id: req.params.id, tenantId: req.tenantId }).lean();
    if (!invoice) throw new ApiError(404, 'Invoice not found.');
    res.json({ success: true, invoice });
  })
);

// ------------------------------------------------------------
// Analytics, Reports & PDF/Excel Exports
// ------------------------------------------------------------
function parseDateRange(query) {
  const { period = '30d', from, to } = query;
  const now = new Date();
  let start = new Date();
  let end = new Date();
  end.setHours(23, 59, 59, 999);

  if (from && to) {
    start = new Date(from);
    start.setHours(0, 0, 0, 0);
    end = new Date(to);
    end.setHours(23, 59, 59, 999);
    return { start, end, label: `${from} to ${to}` };
  }
  if (period === 'today') {
    start.setHours(0, 0, 0, 0);
    return { start, end, label: 'Today' };
  }
  if (period === '7d') {
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return { start, end, label: 'Last 7 Days' };
  }
  if (period === '90d') {
    start.setDate(now.getDate() - 89);
    start.setHours(0, 0, 0, 0);
    return { start, end, label: 'Last 90 Days' };
  }
  start.setDate(now.getDate() - 29);
  start.setHours(0, 0, 0, 0);
  return { start, end, label: 'Last 30 Days' };
}

async function computeHotelReport(tenantId, dateRange) {
  const matchOrders = {
    tenantId: typeof tenantId === 'string' ? (await Hotel.findById(tenantId).select('_id'))._id : tenantId,
    status: { $ne: 'cancelled' },
    createdAt: { $gte: dateRange.start, $lte: dateRange.end },
  };
  const matchPayments = {
    tenantId: matchOrders.tenantId,
    status: 'completed',
    paidAt: { $gte: dateRange.start, $lte: dateRange.end },
  };

  const [orders, salesTrend, categoryRevenue, popularDishes, paymentBreakdown, staffActivity, prepAgg] =
    await Promise.all([
      Order.find(matchOrders).sort({ createdAt: -1 }).lean(),
      Order.aggregate([
        { $match: matchOrders },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$grandTotal' },
            orders: { $sum: 1 },
            tax: { $sum: '$totalTaxAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: matchOrders },
        { $unwind: '$items' },
        { $match: { 'items.status': { $ne: 'cancelled' } } },
        {
          $group: {
            _id: { $ifNull: ['$items.categoryName', 'Specials'] },
            revenue: { $sum: '$items.totalPrice' },
            quantity: { $sum: '$items.quantity' },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      Order.aggregate([
        { $match: matchOrders },
        { $unwind: '$items' },
        { $match: { 'items.status': { $ne: 'cancelled' } } },
        {
          $group: {
            _id: '$items.name',
            quantity: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.totalPrice' },
            foodType: { $first: '$items.foodType' },
            imageUrl: { $first: '$items.imageUrl' },
          },
        },
        { $sort: { quantity: -1 } },
        { $limit: 8 },
      ]),
      Payment.aggregate([
        { $match: matchPayments },
        { $group: { _id: '$method', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      AuditLog.aggregate([
        { $match: { tenantId: matchOrders.tenantId, createdAt: { $gte: dateRange.start, $lte: dateRange.end } } },
        { $group: { _id: { name: '$actorName', role: '$actorRole' }, actions: { $sum: 1 }, lastActionAt: { $max: '$createdAt' } } },
        { $sort: { actions: -1 } },
        { $limit: 10 },
      ]),
      Order.aggregate([
        { $match: { ...matchOrders, actualPrepMinutes: { $gt: 0 } } },
        { $group: { _id: null, avgPrep: { $avg: '$actualPrepMinutes' } } },
      ]),
    ]);

  const totalRevenue = roundMoney(orders.reduce((s, o) => s + (o.grandTotal || 0), 0));
  const totalOrders = orders.length;
  const summary = {
    totalRevenue,
    totalOrders,
    avgOrderValue: totalOrders ? roundMoney(totalRevenue / totalOrders) : 0,
    totalSubtotal: roundMoney(orders.reduce((s, o) => s + (o.subtotal || 0), 0)),
    totalDiscount: roundMoney(orders.reduce((s, o) => s + (o.discountAmount || 0), 0)),
    totalServiceCharge: roundMoney(orders.reduce((s, o) => s + (o.serviceChargeAmount || 0), 0)),
    totalCgst: roundMoney(orders.reduce((s, o) => s + (o.cgstAmount || 0), 0)),
    totalSgst: roundMoney(orders.reduce((s, o) => s + (o.sgstAmount || 0), 0)),
    totalTax: roundMoney(orders.reduce((s, o) => s + (o.totalTaxAmount || 0), 0)),
    avgPrepMinutes: Math.round(prepAgg[0]?.avgPrep || 16),
  };

  return {
    summary,
    orders,
    salesTrend: salesTrend.map((d) => ({ date: d._id, revenue: Math.round(d.revenue), orders: d.orders, tax: roundMoney(d.tax) })),
    categoryRevenue: categoryRevenue.map((c) => ({ category: c._id || 'Specials', revenue: Math.round(c.revenue), quantity: c.quantity })),
    popularDishes: popularDishes.map((d) => ({ name: d._id, quantity: d.quantity, revenue: Math.round(d.revenue), foodType: d.foodType, imageUrl: d.imageUrl })),
    paymentBreakdown: paymentBreakdown.map((p) => ({ method: p._id, total: roundMoney(p.total), count: p.count })),
    staffActivity: staffActivity.map((s) => ({ name: s._id.name, role: s._id.role, actions: s.actions, lastActionAt: s.lastActionAt })),
  };
}

router.get(
  '/dashboard',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const dateRange = parseDateRange(req.query);

    const [report, tables, liveOrdersCount, todayAgg, openCallsCount] = await Promise.all([
      computeHotelReport(req.hotel._id, dateRange),
      Table.find({ tenantId: req.tenantId }).select('status').lean(),
      Order.countDocuments({
        tenantId: req.tenantId,
        status: { $in: ['new', 'accepted', 'preparing', 'ready', 'served', 'payment_pending'] },
      }),
      Order.aggregate([
        { $match: { tenantId: req.hotel._id, status: { $ne: 'cancelled' }, createdAt: { $gte: todayStart } } },
        { $group: { _id: null, sales: { $sum: '$grandTotal' }, orders: { $sum: 1 } } },
      ]),
      WaiterCall.countDocuments({ tenantId: req.tenantId, status: 'pending' }),
    ]);

    const occupiedTables = tables.filter((t) => ['occupied', 'bill_requested'].includes(t.status)).length;
    const freeTables = tables.filter((t) => t.status === 'available').length;

    res.json({
      success: true,
      dateRange,
      liveKpis: {
        todaySales: roundMoney(todayAgg[0]?.sales || 0),
        todayOrders: todayAgg[0]?.orders || 0,
        liveOrders: liveOrdersCount,
        totalTables: tables.length,
        occupiedTables,
        freeTables,
        openWaiterCalls: openCallsCount,
      },
      ...report,
      orders: report.orders.slice(0, 20),
    });
  })
);

router.get(
  '/reports/export',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const format = req.query.format === 'excel' ? 'excel' : 'pdf';
    const dateRange = parseDateRange(req.query);
    const report = await computeHotelReport(req.hotel._id, dateRange);

    if (format === 'excel') {
      await streamSalesReportExcel(res, { hotel: req.hotel, dateRange, ...report });
    } else {
      streamSalesReportPdf(res, { hotel: req.hotel, dateRange, ...report });
    }
  })
);

router.get(
  '/audit-logs',
  requireRole(...ADMIN_MANAGER),
  asyncHandler(async (req, res) => {
    const logs = await AuditLog.find({ tenantId: req.tenantId }).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, logs });
  })
);

export default router;
