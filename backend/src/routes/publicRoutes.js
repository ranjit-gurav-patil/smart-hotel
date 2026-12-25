import express from 'express';
import { z } from 'zod';
import { Hotel } from '../models/Hotel.js';
import { MenuCategory } from '../models/MenuCategory.js';
import { MenuItem } from '../models/MenuItem.js';
import { Table } from '../models/Table.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Invoice } from '../models/Invoice.js';
import { WaiterCall } from '../models/WaiterCall.js';
import { DemoRequest } from '../models/DemoRequest.js';
import { calculateOrderTotals, generateCode, roundMoney } from '../utils/calcTotals.js';
import { emitToTenant, emitToTable } from '../sockets/index.js';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { validate } from '../middleware/validate.js';
import { orderLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public showcase hotels (for landing page live QR demo links)
router.get(
  '/showcase',
  asyncHandler(async (_req, res) => {
    const hotels = await Hotel.find({ status: { $in: ['active', 'trial'] } })
      .select('name slug tagline logoUrl coverImageUrl city cuisineTypes settings.currencySymbol settings.operatingHours')
      .sort({ createdAt: 1 })
      .limit(6)
      .lean();

    const result = await Promise.all(
      hotels.map(async (h) => {
        const sampleTable = await Table.findOne({ tenantId: h._id, isActive: true })
          .sort({ tableNumber: 1 })
          .select('tableNumber label section qrToken capacity')
          .lean();
        return { ...h, sampleTable };
      })
    );

    res.json({ success: true, hotels: result });
  })
);

// Public demo request submission from landing page
const demoSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(7).max(25),
  hotelName: z.string().min(2).max(140),
  city: z.string().max(80).optional().default(''),
  tableCount: z.string().max(30).optional().default('10-30'),
  message: z.string().max(1000).optional().default(''),
});

router.post(
  '/demo-requests',
  validate(demoSchema),
  asyncHandler(async (req, res) => {
    const doc = await DemoRequest.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Thank you! Our onboarding specialist will contact you within 2 hours.',
      demoRequest: doc,
    });
  })
);

// Helper: load active hotel by slug
async function loadActiveHotelBySlug(slug) {
  const hotel = await Hotel.findOne({ slug: String(slug).toLowerCase().trim() })
    .select(
      'name slug tagline description logoUrl coverImageUrl galleryImages address city state pincode phone email gstNumber fssaiNumber cuisineTypes status settings'
    )
    .lean();
  if (!hotel) throw new ApiError(404, 'Restaurant not found.');
  if (hotel.status === 'suspended') {
    throw new ApiError(403, 'This restaurant menu is temporarily unavailable.');
  }
  return hotel;
}

// Helper: load table scoped strictly to hotel
async function loadTableForHotel(hotelId, qrToken) {
  const table = await Table.findOne({ tenantId: hotelId, qrToken: String(qrToken).trim(), isActive: true }).lean();
  if (!table) throw new ApiError(404, 'Invalid or inactive table QR code.');
  return table;
}

// Public branded hotel menu (preview without table QR)
router.get(
  '/hotel/:slug',
  asyncHandler(async (req, res) => {
    const hotel = await loadActiveHotelBySlug(req.params.slug);
    const [categories, items] = await Promise.all([
      MenuCategory.find({ tenantId: hotel._id, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
      MenuItem.find({ tenantId: hotel._id }).sort({ isFeatured: -1, sortOrder: 1, name: 1 }).lean(),
    ]);
    res.json({ success: true, hotel, categories, items });
  })
);

// Customer QR Landing: strictly scoped to hotel + table token
router.get(
  '/hotel/:slug/table/:qrToken',
  asyncHandler(async (req, res) => {
    const hotel = await loadActiveHotelBySlug(req.params.slug);
    const table = await loadTableForHotel(hotel._id, req.params.qrToken);

    const [categories, items] = await Promise.all([
      MenuCategory.find({ tenantId: hotel._id, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
      MenuItem.find({ tenantId: hotel._id }).sort({ isFeatured: -1, isBestSeller: -1, sortOrder: 1, name: 1 }).lean(),
    ]);

    let activeOrder = null;
    if (table.activeOrderId) {
      activeOrder = await Order.findOne({ _id: table.activeOrderId, tenantId: hotel._id }).lean();
      if (activeOrder && ['closed', 'cancelled'].includes(activeOrder.status)) {
        activeOrder = null;
      }
    }

    let payments = [];
    let invoice = null;
    let openCalls = [];
    if (activeOrder) {
      [payments, invoice, openCalls] = await Promise.all([
        Payment.find({ tenantId: hotel._id, orderId: activeOrder._id, status: 'completed' }).sort({ paidAt: -1 }).lean(),
        activeOrder.invoiceId ? Invoice.findOne({ _id: activeOrder.invoiceId, tenantId: hotel._id }).lean() : null,
        WaiterCall.find({ tenantId: hotel._id, tableId: table._id, status: { $ne: 'resolved' } }).sort({ createdAt: -1 }).lean(),
      ]);
    }

    res.json({
      success: true,
      hotel,
      table,
      categories,
      items,
      activeOrder,
      payments,
      invoice,
      openCalls,
    });
  })
);

const orderItemInputSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  variantName: z.string().optional().default(''),
  addOnNames: z.array(z.string()).optional().default([]),
  specialInstructions: z.string().max(300).optional().default(''),
});

const placeOrderSchema = z.object({
  items: z.array(orderItemInputSchema).min(1),
  customerName: z.string().max(100).optional().default('Guest'),
  customerPhone: z.string().max(25).optional().default(''),
  guestCount: z.number().int().min(1).max(30).optional().default(2),
  notes: z.string().max(500).optional().default(''),
  clientRequestId: z.string().min(6).max(100),
});

async function resolveOrderItems(tenantId, rawItems, roundNumber = 1, addedBy = 'customer') {
  const ids = rawItems.map((r) => r.menuItemId);
  const menuDocs = await MenuItem.find({ _id: { $in: ids }, tenantId })
    .populate('categoryId', 'name')
    .lean();
  const menuMap = new Map(menuDocs.map((m) => [m._id.toString(), m]));

  const resolved = [];
  for (const input of rawItems) {
    const doc = menuMap.get(input.menuItemId);
    if (!doc) throw new ApiError(400, 'One or more selected items are unavailable.');
    if (!doc.isAvailable) throw new ApiError(400, `"${doc.name}" is currently sold out.`);

    let unitPrice = doc.price;
    let variant = { name: '', price: 0 };
    if (input.variantName && doc.variants?.length) {
      const matched = doc.variants.find((v) => v.name === input.variantName);
      if (matched) {
        unitPrice = matched.price;
        variant = { name: matched.name, price: matched.price };
      }
    }

    const addOns = [];
    let addOnSum = 0;
    if (input.addOnNames?.length && doc.addOns?.length) {
      for (const name of input.addOnNames) {
        const matched = doc.addOns.find((a) => a.name === name);
        if (matched) {
          addOns.push({ name: matched.name, price: matched.price });
          addOnSum += matched.price;
        }
      }
    }

    const totalPrice = roundMoney((unitPrice + addOnSum) * input.quantity);
    resolved.push({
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
      status: 'new',
      roundNumber,
      addedBy,
      totalPrice,
    });
  }
  return resolved;
}

// Place new order OR add to active table order (idempotent via clientRequestId!)
router.post(
  '/hotel/:slug/table/:qrToken/orders',
  orderLimiter,
  validate(placeOrderSchema),
  asyncHandler(async (req, res) => {
    const hotel = await loadActiveHotelBySlug(req.params.slug);
    const table = await loadTableForHotel(hotel._id, req.params.qrToken);
    const { items, customerName, customerPhone, guestCount, notes, clientRequestId } = req.body;

    // Prevent duplicate orders using unique clientRequestId
    const existingByKey = await Order.findOne({ tenantId: hotel._id, clientRequestId }).lean();
    if (existingByKey) {
      return res.json({
        success: true,
        duplicatePrevented: true,
        order: existingByKey,
        message: 'Order already received.',
      });
    }

    let activeOrder = null;
    if (table.activeOrderId) {
      activeOrder = await Order.findOne({ _id: table.activeOrderId, tenantId: hotel._id });
      if (activeOrder && ['closed', 'cancelled', 'paid'].includes(activeOrder.status)) {
        activeOrder = null;
      }
    }

    if (activeOrder) {
      // Append additional items to existing table order
      const nextRound = (activeOrder.currentRound || 1) + 1;
      const newItems = await resolveOrderItems(hotel._id, items, nextRound, 'customer');
      activeOrder.items.push(...newItems);
      activeOrder.currentRound = nextRound;
      if (notes) activeOrder.notes = [activeOrder.notes, notes].filter(Boolean).join(' | ');
      if (['ready', 'served', 'payment_pending'].includes(activeOrder.status)) {
        activeOrder.status = 'new';
      }
      activeOrder.clientRequestId = clientRequestId;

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
        note: `Guest added ${newItems.reduce((s, i) => s + i.quantity, 0)} more item(s) (Round ${nextRound})`,
        changedBy: customerName || 'Guest',
        changedByRole: 'customer',
      });

      await activeOrder.save();
      await Promise.all(
        newItems.map((ni) => MenuItem.updateOne({ _id: ni.menuItemId }, { $inc: { totalOrderedCount: ni.quantity } }))
      );

      emitToTenant(hotel._id, 'order:updated', activeOrder);
      emitToTable(table._id, 'order:updated', activeOrder);

      return res.status(200).json({
        success: true,
        addedToExisting: true,
        order: activeOrder,
        message: 'Additional items added to your order!',
      });
    }

    // Create fresh order
    const resolvedItems = await resolveOrderItems(hotel._id, items, 1, 'customer');
    const totals = calculateOrderTotals({
      items: resolvedItems,
      discountType: (hotel.settings?.defaultDiscountPercent || 0) > 0 ? 'percent' : 'none',
      discountValue: hotel.settings?.defaultDiscountPercent || 0,
      serviceChargeRate: hotel.settings?.serviceChargeRate || 0,
      taxRate: hotel.settings?.taxRate ?? 5,
      taxMaster: hotel.settings?.taxMaster,
      paidAmount: 0,
    });

    const initialStatus = hotel.settings?.autoAcceptOrders ? 'accepted' : 'new';
    const order = await Order.create({
      tenantId: hotel._id,
      orderNumber: generateCode('ORD'),
      tableId: table._id,
      tableNumber: table.tableNumber,
      tableLabel: table.label,
      section: table.section,
      customerName: customerName || 'Guest',
      customerPhone: customerPhone || '',
      guestCount,
      source: 'qr',
      status: initialStatus,
      priority: 'normal',
      items: resolvedItems.map((i) => ({ ...i, status: initialStatus })),
      notes,
      clientRequestId,
      acceptedAt: initialStatus === 'accepted' ? new Date() : null,
      statusHistory: [
        {
          status: initialStatus,
          note: initialStatus === 'accepted' ? 'Order auto-accepted and sent to kitchen' : 'Order placed via QR menu',
          changedBy: customerName || 'Guest',
          changedByRole: 'customer',
        },
      ],
      ...totals,
    });

    await Table.updateOne(
      { _id: table._id },
      { $set: { status: 'occupied', activeOrderId: order._id, occupiedSince: new Date() } }
    );
    await Promise.all(
      resolvedItems.map((ni) => MenuItem.updateOne({ _id: ni.menuItemId }, { $inc: { totalOrderedCount: ni.quantity } }))
    );

    emitToTenant(hotel._id, 'order:new', order);
    emitToTenant(hotel._id, 'table:updated', { tableId: table._id, status: 'occupied', activeOrderId: order._id });
    emitToTable(table._id, 'order:updated', order);

    res.status(201).json({
      success: true,
      order,
      message: 'Order placed successfully! Kitchen has received your order.',
    });
  })
);

// Call Waiter / Request Assistance
const waiterCallSchema = z.object({
  type: z.enum(['assistance', 'water', 'cutlery', 'bill', 'clean', 'custom']).default('assistance'),
  message: z.string().max(250).optional().default(''),
});

router.post(
  '/hotel/:slug/table/:qrToken/waiter-call',
  orderLimiter,
  validate(waiterCallSchema),
  asyncHandler(async (req, res) => {
    const hotel = await loadActiveHotelBySlug(req.params.slug);
    const table = await loadTableForHotel(hotel._id, req.params.qrToken);

    const call = await WaiterCall.create({
      tenantId: hotel._id,
      tableId: table._id,
      tableNumber: table.tableNumber,
      section: table.section,
      orderId: table.activeOrderId || null,
      type: req.body.type,
      message: req.body.message,
    });

    if (req.body.type === 'bill' && table.activeOrderId) {
      await Table.updateOne({ _id: table._id }, { $set: { status: 'bill_requested' } });
      await Order.updateOne(
        { _id: table.activeOrderId, tenantId: hotel._id, status: { $in: ['ready', 'served'] } },
        {
          $set: { status: 'payment_pending', paymentPendingAt: new Date() },
          $push: {
            statusHistory: {
              status: 'payment_pending',
              note: 'Guest requested bill via QR menu',
              changedBy: 'Guest',
              changedByRole: 'customer',
            },
          },
        }
      );
      emitToTenant(hotel._id, 'table:updated', { tableId: table._id, status: 'bill_requested' });
    }

    emitToTenant(hotel._id, 'waiter:call', call);
    res.status(201).json({ success: true, call, message: 'Our waiter has been notified and will be with you shortly.' });
  })
);

// Helper to issue or refresh GST invoice for an order
export async function issueOrUpdateInvoice(hotel, order) {
  const payments = await Payment.find({ tenantId: hotel._id, orderId: order._id, status: 'completed' })
    .sort({ paidAt: 1 })
    .lean();

  const invoicePayload = {
    tenantId: hotel._id,
    orderId: order._id,
    orderNumber: order.orderNumber,
    tableNumber: order.tableNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    hotelSnapshot: {
      name: hotel.name,
      address: hotel.address,
      city: hotel.city,
      state: hotel.state,
      pincode: hotel.pincode,
      phone: hotel.phone,
      email: hotel.email,
      gstNumber: hotel.gstNumber,
      fssaiNumber: hotel.fssaiNumber,
      logoUrl: hotel.logoUrl,
      currencySymbol: hotel.settings?.currencySymbol || '₹',
      invoiceFormat: hotel.settings?.invoiceFormat || 'thermal_80',
      footerNote: hotel.settings?.footerNote || 'Thank you for dining with us!',
    },
    itemsSnapshot: order.items
      .filter((i) => i.status !== 'cancelled')
      .map((i) => ({
        name: i.name,
        foodType: i.foodType,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        variantName: i.variant?.name || '',
        addOns: i.addOns || [],
        totalPrice: i.totalPrice,
      })),
    subtotal: order.subtotal,
    discountAmount: order.discountAmount,
    discountLabel: order.discountLabel,
    serviceChargeRate: order.serviceChargeRate,
    serviceChargeAmount: order.serviceChargeAmount,
    cgstRate: order.cgstRate,
    cgstAmount: order.cgstAmount,
    sgstRate: order.sgstRate,
    sgstAmount: order.sgstAmount,
    totalTaxAmount: order.totalTaxAmount,
    taxesBreakdown: order.taxesBreakdown || [],
    roundOff: order.roundOff,
    grandTotal: order.grandTotal,
    paidAmount: order.paidAmount,
    dueAmount: order.dueAmount,
    paymentStatus: order.paymentStatus,
    paymentsSnapshot: payments.map((p) => ({
      amount: p.amount,
      method: p.method,
      transactionRef: p.transactionRef,
      splitLabel: p.splitLabel,
      paidAt: p.paidAt,
    })),
    issuedAt: new Date(),
  };

  let invoice = null;
  if (order.invoiceId) {
    invoice = await Invoice.findOneAndUpdate({ _id: order.invoiceId, tenantId: hotel._id }, invoicePayload, { new: true });
  }
  if (!invoice) {
    const prefix = hotel.settings?.invoicePrefix || 'INV';
    invoice = await Invoice.create({
      ...invoicePayload,
      invoiceNumber: generateCode(prefix),
    });
    order.invoiceId = invoice._id;
    await order.save();
  }
  return invoice;
}

// Customer Payment (supports full, split, partial + strict idempotency!)
const customerPaySchema = z.object({
  orderId: z.string().min(1),
  amount: z.number().positive(),
  method: z.enum(['upi', 'card', 'cash', 'wallet']),
  idempotencyKey: z.string().min(6).max(120),
  splitLabel: z.string().max(60).optional().default(''),
  paidByName: z.string().max(100).optional().default('Guest'),
  transactionRef: z.string().max(100).optional().default(''),
});

router.post(
  '/hotel/:slug/table/:qrToken/pay',
  orderLimiter,
  validate(customerPaySchema),
  asyncHandler(async (req, res) => {
    const hotel = await loadActiveHotelBySlug(req.params.slug);
    const table = await loadTableForHotel(hotel._id, req.params.qrToken);
    const { orderId, amount, method, idempotencyKey, splitLabel, paidByName, transactionRef } = req.body;

    // Duplicate payment guard
    const existingPay = await Payment.findOne({ tenantId: hotel._id, idempotencyKey }).lean();
    if (existingPay) {
      const order = await Order.findOne({ _id: existingPay.orderId, tenantId: hotel._id }).lean();
      const invoice = order?.invoiceId ? await Invoice.findById(order.invoiceId).lean() : null;
      return res.json({
        success: true,
        duplicatePrevented: true,
        payment: existingPay,
        order,
        invoice,
        message: 'Payment already processed.',
      });
    }

    const order = await Order.findOne({ _id: orderId, tenantId: hotel._id, tableId: table._id });
    if (!order) throw new ApiError(404, 'Order not found for this table.');
    if (['closed', 'cancelled'].includes(order.status)) {
      throw new ApiError(400, 'This order is already closed.');
    }
    if (order.dueAmount <= 0) {
      throw new ApiError(400, 'This order is already fully paid.');
    }

    const payAmount = roundMoney(Math.min(amount, order.dueAmount));
    const isCash = method === 'cash';

    const payment = await Payment.create({
      tenantId: hotel._id,
      orderId: order._id,
      amount: payAmount,
      method,
      status: isCash ? 'pending' : 'completed',
      transactionRef: transactionRef || (isCash ? 'CASH-AT-TABLE' : `SAV-${Date.now().toString().slice(-8)}`),
      idempotencyKey,
      splitLabel,
      paidByName,
      gateway: isCash ? 'manual' : method === 'upi' ? 'upi_qr' : 'demo_checkout',
      notes: isCash ? 'Guest selected Pay Cash at table — awaiting waiter confirmation' : 'Instant demo checkout confirmation',
    });

    if (isCash) {
      order.status = 'payment_pending';
      order.paymentPendingAt = new Date();
      order.statusHistory.push({
        status: 'payment_pending',
        note: `Guest requested cash payment of ${hotel.settings?.currencySymbol || '₹'}${payAmount}`,
        changedBy: paidByName,
        changedByRole: 'customer',
      });
      await order.save();
      await Table.updateOne({ _id: table._id }, { $set: { status: 'bill_requested' } });
      emitToTenant(hotel._id, 'order:updated', order);
      emitToTenant(hotel._id, 'payment:cash_requested', { order, payment });
      emitToTable(table._id, 'order:updated', order);

      return res.status(201).json({
        success: true,
        payment,
        order,
        pendingConfirmation: true,
        message: 'Waiter notified to collect cash payment.',
      });
    }

    // Completed digital payment (demo/UPI/card architecture-ready for Razorpay/Stripe)
    const totalPaid = roundMoney(order.paidAmount + payAmount);
    order.paidAmount = totalPaid;
    order.dueAmount = Math.max(0, roundMoney(order.grandTotal - totalPaid));
    order.paymentStatus = order.dueAmount <= 0 ? 'paid' : 'partial';

    if (order.paymentStatus === 'paid') {
      order.status = 'closed';
      order.paidAt = new Date();
      order.closedAt = new Date();
      order.statusHistory.push({
        status: 'paid',
        note: `Paid ${hotel.settings?.currencySymbol || '₹'}${payAmount} via ${method.toUpperCase()}${splitLabel ? ` (${splitLabel})` : ''}`,
        changedBy: paidByName,
        changedByRole: 'customer',
      });
      order.statusHistory.push({
        status: 'closed',
        note: 'Order settled & table released automatically',
        changedBy: 'System',
        changedByRole: 'system',
      });
    } else {
      order.status = 'payment_pending';
      order.statusHistory.push({
        status: 'payment_pending',
        note: `Partial payment of ${hotel.settings?.currencySymbol || '₹'}${payAmount} via ${method.toUpperCase()} (${splitLabel || 'Split'})`,
        changedBy: paidByName,
        changedByRole: 'customer',
      });
    }

    await order.save();
    const invoice = await issueOrUpdateInvoice(hotel, order);
    payment.invoiceId = invoice._id;
    await payment.save();

    // Release table ONLY after full payment and closure
    if (order.status === 'closed') {
      await Table.updateOne(
        { _id: table._id },
        { $set: { status: 'available', activeOrderId: null, occupiedSince: null } }
      );
      emitToTenant(hotel._id, 'table:updated', { tableId: table._id, status: 'available', activeOrderId: null });
    } else {
      await Table.updateOne({ _id: table._id }, { $set: { status: 'bill_requested' } });
    }

    const payments = await Payment.find({ tenantId: hotel._id, orderId: order._id, status: 'completed' })
      .sort({ paidAt: -1 })
      .lean();

    emitToTenant(hotel._id, 'order:updated', order);
    emitToTenant(hotel._id, 'payment:received', { orderId: order._id, payment });
    emitToTable(table._id, 'order:updated', order);

    res.status(201).json({
      success: true,
      payment,
      order,
      payments,
      invoice,
      tableReleased: order.status === 'closed',
      message: order.status === 'closed'
        ? 'Payment successful! Your digital invoice is ready.'
        : `Partial payment received. Remaining due: ${hotel.settings?.currencySymbol || '₹'}${order.dueAmount}`,
    });
  })
);

// Retrieve invoice publicly by invoiceId + table qrToken
router.get(
  '/hotel/:slug/table/:qrToken/invoices/:invoiceId',
  asyncHandler(async (req, res) => {
    const hotel = await loadActiveHotelBySlug(req.params.slug);
    const table = await loadTableForHotel(hotel._id, req.params.qrToken);
    const invoice = await Invoice.findOne({ _id: req.params.invoiceId, tenantId: hotel._id }).lean();
    if (!invoice) throw new ApiError(404, 'Invoice not found.');
    if (invoice.tableNumber !== table.tableNumber) {
      throw new ApiError(403, 'Invoice does not belong to this table.');
    }
    res.json({ success: true, invoice });
  })
);

export default router;
