import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { Hotel } from './models/Hotel.js';
import { User, ROLES } from './models/User.js';
import { MenuCategory } from './models/MenuCategory.js';
import { MenuItem } from './models/MenuItem.js';
import { Table } from './models/Table.js';
import { Order } from './models/Order.js';
import { Payment } from './models/Payment.js';
import { Invoice } from './models/Invoice.js';
import { WaiterCall } from './models/WaiterCall.js';
import { AuditLog } from './models/AuditLog.js';
import { DemoRequest } from './models/DemoRequest.js';
import { calculateOrderTotals, generateCode } from './utils/calcTotals.js';

const FOOD_PHOTOS = {
  paneerTikka: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=80',
  butterChicken: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
  naan: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
  dalMakhani: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
  kebabs: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80',
  masalaDosa: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80',
  tandoori: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=800&q=80',
  gulabJamun: 'https://images.unsplash.com/photo-1666190094762-25484f316180?auto=format&fit=crop&w=800&q=80',
  mangoLassi: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=800&q=80',
  mojito: 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=800&q=80',
  coffee: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
  chocoLava: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
  seafood: 'https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=800&q=80',
  pasta: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80',
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
  pizza: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
  momos: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=800&q=80',
  curry: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
};

async function runSeed() {
  await connectDB();
  console.log('[Seed] Starting Savora demo data seeding...');

  const passSuper = await bcrypt.hash(env.superAdmin.password, 10);
  const passHotel = await bcrypt.hash('Hotel@123', 10);

  // 1. Super Admin
  await User.findOneAndUpdate(
    { email: env.superAdmin.email.toLowerCase() },
    {
      name: env.superAdmin.name,
      email: env.superAdmin.email.toLowerCase(),
      phone: '8208385994',
      passwordHash: passSuper,
      role: ROLES.SUPER_ADMIN,
      tenantId: null,
      isActive: true,
    },
    { upsert: true, new: true }
  );

  // 2. Royal Palace Hotel
  let royal = await Hotel.findOne({ slug: 'royal-palace' });
  if (!royal) {
    royal = await Hotel.create({
      name: 'Royal Palace Grand',
      slug: 'royal-palace',
      tagline: 'Heritage North Indian & Mughlai Fine Dining',
      description: 'An opulent dining destination blending century-old royal recipes with modern table-side QR ordering and effortless hospitality.',
      logoUrl: '',
      coverImageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80',
      address: '14 Heritage Boulevard, Civil Lines',
      city: 'Jaipur',
      state: 'Rajasthan',
      pincode: '302006',
      phone: '8208385994',
      secondaryPhone: '7058173255',
      email: 'hello@royalpalace.com',
      gstNumber: '08AAACR5055K1Z5',
      fssaiNumber: '12224026001234',
      cuisineTypes: ['North Indian', 'Mughlai', 'Tandoor', 'Desserts'],
      status: 'active',
      subscription: {
        plan: 'enterprise',
        status: 'active',
        priceMonthly: 6999,
        maxTables: 200,
        maxStaff: 120,
      },
      settings: {
        currency: 'INR',
        currencySymbol: '₹',
        taxRate: 5,
        serviceChargeRate: 5,
        allowCustomerPayment: true,
        acceptCash: true,
        acceptUpi: true,
        acceptCard: true,
        upiId: 'royalpalace@upi',
        upiPayeeName: 'Royal Palace Grand',
        invoicePrefix: 'RPG',
        defaultPrepMinutes: 18,
        themePalette: 'royal_gold',
        accentColor: '#B45309',
        surfaceMode: 'dark',
        operatingHours: '11:30 AM – 11:30 PM',
        wifiName: 'RoyalPalace_Guest',
        wifiPassword: 'dinewithus',
        autoAcceptOrders: false,
        allowSplitBill: true,
        tableSections: ['Main Hall', 'Rooftop', 'AC Lounge', 'Private Dining'],
        footerNote: 'Thank you for dining at Royal Palace Grand! We look forward to welcoming you again.',
      },
    });
  }

  // Royal Palace Staff
  const royalStaff = [
    { name: 'Ranjeet Gurav', email: 'admin@royalpalace.com', phone: '8208385994', role: ROLES.HOTEL_ADMIN },
    { name: 'Priya Sharma', email: 'manager@royalpalace.com', phone: '9820112233', role: ROLES.MANAGER },
    { name: 'Arjun Nair', email: 'waiter@royalpalace.com', phone: '9820112244', role: ROLES.WAITER, assignedSections: ['Main Hall', 'Rooftop'] },
    { name: 'Chef Vikram Singh', email: 'kitchen@royalpalace.com', phone: '9820112255', role: ROLES.KITCHEN },
  ];
  for (const s of royalStaff) {
    await User.findOneAndUpdate(
      { email: s.email },
      { ...s, tenantId: royal._id, passwordHash: passHotel, isActive: true },
      { upsert: true }
    );
  }

  // Royal Palace Tables
  const existingRoyalTables = await Table.countDocuments({ tenantId: royal._id });
  let royalTables = [];
  if (existingRoyalTables === 0) {
    const sections = ['Main Hall', 'Main Hall', 'Main Hall', 'Main Hall', 'AC Lounge', 'AC Lounge', 'Rooftop', 'Rooftop', 'Rooftop', 'Private Dining', 'Private Dining', 'Main Hall'];
    const caps = [4, 4, 6, 2, 4, 6, 4, 4, 2, 8, 10, 4];
    for (let i = 1; i <= 12; i++) {
      const t = await Table.create({
        tenantId: royal._id,
        tableNumber: String(i),
        label: `Table ${i}`,
        section: sections[i - 1],
        capacity: caps[i - 1],
        qrToken: i === 7 ? 'rp-table-7-demo' : `rp-table-${i}-qr-${Math.random().toString(36).slice(2, 7)}`,
        status: 'available',
      });
      royalTables.push(t);
    }
  } else {
    royalTables = await Table.find({ tenantId: royal._id }).sort({ tableNumber: 1 });
  }

  // Royal Palace Categories & Menu Items
  let rpCats = await MenuCategory.find({ tenantId: royal._id });
  let rpItems = await MenuItem.find({ tenantId: royal._id });
  if (rpCats.length === 0) {
    const catDefs = [
      { name: 'Signature Starters', slug: 'signature-starters', description: 'Charcoal-grilled kebabs & artisanal appetizers', sortOrder: 1, imageUrl: FOOD_PHOTOS.paneerTikka },
      { name: 'Royal Mains', slug: 'royal-mains', description: 'Slow-simmered curries crafted in copper handis', sortOrder: 2, imageUrl: FOOD_PHOTOS.butterChicken },
      { name: 'Biryani & Rice', slug: 'biryani-rice', description: 'Aromatic saffron basmati cooked on dum', sortOrder: 3, imageUrl: FOOD_PHOTOS.biryani },
      { name: 'Tandoor Breads', slug: 'tandoor-breads', description: 'Flaky, blistered breads fresh from the clay oven', sortOrder: 4, imageUrl: FOOD_PHOTOS.naan },
      { name: 'Artisan Beverages', slug: 'artisan-beverages', description: 'Refreshing mocktails, lassis & estate coffee', sortOrder: 5, imageUrl: FOOD_PHOTOS.mangoLassi },
      { name: 'Royal Desserts', slug: 'royal-desserts', description: 'Warm nostalgic sweets & contemporary finishes', sortOrder: 6, imageUrl: FOOD_PHOTOS.gulabJamun },
    ];
    rpCats = await MenuCategory.insertMany(catDefs.map((c) => ({ ...c, tenantId: royal._id })));
    const catBySlug = Object.fromEntries(rpCats.map((c) => [c.slug, c._id]));

    const itemDefs = [
      {
        categoryId: catBySlug['signature-starters'],
        name: 'Smoked Paneer Tikka',
        description: 'Malai cottage cheese marinated in hung curd, Kashmiri chili & char-grilled with bell peppers.',
        price: 340,
        originalPrice: 390,
        imageUrl: FOOD_PHOTOS.paneerTikka,
        foodType: 'veg',
        spiceLevel: 'medium',
        prepTimeMinutes: 14,
        isFeatured: true,
        isSpecial: true,
        isBestSeller: true,
        variants: [{ name: 'Half (6 pcs)', price: 340 }, { name: 'Full (10 pcs)', price: 520 }],
        addOns: [{ name: 'Mint Chutney Dip', price: 30 }, { name: 'Extra Charred Onion Salad', price: 45 }],
      },
      {
        categoryId: catBySlug['signature-starters'],
        name: 'Awadhi Seekh Kebab',
        description: 'Melt-in-mouth spiced skewers infused with rose petals, roasted cumin & smoked ghee.',
        price: 420,
        imageUrl: FOOD_PHOTOS.kebabs,
        foodType: 'non_veg',
        spiceLevel: 'medium',
        prepTimeMinutes: 16,
        isBestSeller: true,
        addOns: [{ name: 'Roomali Wrap', price: 60 }],
      },
      {
        categoryId: catBySlug['signature-starters'],
        name: 'Truffle Malai Momos',
        description: 'Steamed dumplings tossed in silky roasted garlic cream with crushed black pepper.',
        price: 280,
        imageUrl: FOOD_PHOTOS.momos,
        foodType: 'veg',
        spiceLevel: 'mild',
        prepTimeMinutes: 12,
      },
      {
        categoryId: catBySlug['signature-starters'],
        name: 'Tandoori Chicken Platter',
        description: 'Overnight marinated bone-in chicken roasted over live coals for smoky perfection.',
        price: 490,
        imageUrl: FOOD_PHOTOS.tandoori,
        foodType: 'non_veg',
        spiceLevel: 'hot',
        prepTimeMinutes: 22,
        isFeatured: true,
        variants: [{ name: 'Half Bird', price: 490 }, { name: 'Full Bird', price: 860 }],
      },
      {
        categoryId: catBySlug['royal-mains'],
        name: 'Old Delhi Butter Chicken',
        description: 'Charred chicken simmered in velvety heirloom tomato, fenugreek & cultured butter gravy.',
        price: 460,
        imageUrl: FOOD_PHOTOS.butterChicken,
        foodType: 'non_veg',
        spiceLevel: 'mild',
        prepTimeMinutes: 18,
        isFeatured: true,
        isBestSeller: true,
        addOns: [{ name: 'Extra Butter Drizzle', price: 40 }, { name: 'Garlic Butter Naan', price: 85 }],
      },
      {
        categoryId: catBySlug['royal-mains'],
        name: '24-Hour Dal Makhani',
        description: 'Slow-cooked black urad lentils finished overnight over embers with churned white butter.',
        price: 360,
        imageUrl: FOOD_PHOTOS.dalMakhani,
        foodType: 'veg',
        spiceLevel: 'mild',
        prepTimeMinutes: 12,
        isBestSeller: true,
        isFeatured: true,
      },
      {
        categoryId: catBySlug['royal-mains'],
        name: 'Royal Paneer Lababdar',
        description: 'Silky cashew-tomato reduction crowned with grated paneer & toasted coriander seeds.',
        price: 390,
        imageUrl: FOOD_PHOTOS.curry,
        foodType: 'veg',
        spiceLevel: 'medium',
        prepTimeMinutes: 16,
      },
      {
        categoryId: catBySlug['royal-mains'],
        name: 'Garden Harvest Masala Dosa',
        description: 'Crisp golden fermented crepe served with spiced potato & house-ground coconut chutneys.',
        price: 260,
        imageUrl: FOOD_PHOTOS.masalaDosa,
        foodType: 'vegan',
        spiceLevel: 'medium',
        prepTimeMinutes: 10,
      },
      {
        categoryId: catBySlug['biryani-rice'],
        name: 'Hyderabadi Dum Chicken Biryani',
        description: 'Aged basmati layered with saffron milk, caramelized shallots & tender spiced chicken.',
        price: 440,
        imageUrl: FOOD_PHOTOS.biryani,
        foodType: 'non_veg',
        spiceLevel: 'medium',
        prepTimeMinutes: 20,
        isFeatured: true,
        isBestSeller: true,
        variants: [{ name: 'Regular (Serves 1-2)', price: 440 }, { name: 'Handi (Serves 3-4)', price: 820 }],
        addOns: [{ name: 'Burhani Garlic Raita', price: 65 }, { name: 'Extra Boiled Egg', price: 35 }],
      },
      {
        categoryId: catBySlug['biryani-rice'],
        name: 'Subz Nizami Dum Biryani',
        description: 'Seasonal vegetables, jackfruit & paneer steamed under flaky pastry crust with mint.',
        price: 370,
        imageUrl: FOOD_PHOTOS.biryani,
        foodType: 'veg',
        spiceLevel: 'medium',
        prepTimeMinutes: 18,
      },
      {
        categoryId: catBySlug['tandoor-breads'],
        name: 'Truffle Butter Garlic Naan',
        description: 'Hand-stretched sourdough naan brushed with roasted garlic butter & sea salt flakes.',
        price: 95,
        imageUrl: FOOD_PHOTOS.naan,
        foodType: 'veg',
        spiceLevel: 'mild',
        prepTimeMinutes: 7,
        isBestSeller: true,
      },
      {
        categoryId: catBySlug['tandoor-breads'],
        name: 'Flaky Laccha Paratha',
        description: 'Multi-layered whole wheat flatbread crisp on the edges and soft inside.',
        price: 75,
        imageUrl: FOOD_PHOTOS.naan,
        foodType: 'veg',
        spiceLevel: 'mild',
        prepTimeMinutes: 7,
      },
      {
        categoryId: catBySlug['artisan-beverages'],
        name: 'Alphonso Saffron Mango Lassi',
        description: 'Thick chilled yogurt blended with Ratnagiri Alphonso mangoes, cardamom & pistachio.',
        price: 180,
        imageUrl: FOOD_PHOTOS.mangoLassi,
        foodType: 'veg',
        spiceLevel: 'mild',
        prepTimeMinutes: 5,
        isFeatured: true,
      },
      {
        categoryId: catBySlug['artisan-beverages'],
        name: 'Smoked Mint Virgin Mojito',
        description: 'Fresh muddled lime, garden mint leaves & sparkling citrus soda over crushed ice.',
        price: 165,
        imageUrl: FOOD_PHOTOS.mojito,
        foodType: 'vegan',
        spiceLevel: 'mild',
        prepTimeMinutes: 5,
      },
      {
        categoryId: catBySlug['artisan-beverages'],
        name: 'Single-Origin Filter Latte',
        description: 'Chikmagalur dark roast espresso poured into silky micro-foamed milk.',
        price: 195,
        imageUrl: FOOD_PHOTOS.coffee,
        foodType: 'veg',
        spiceLevel: 'mild',
        prepTimeMinutes: 6,
      },
      {
        categoryId: catBySlug['royal-desserts'],
        name: 'Saffron Rabri Gulab Jamun',
        description: 'Warm khoya dumplings bathed in cardamom syrup topped with chilled reduced rabri.',
        price: 220,
        imageUrl: FOOD_PHOTOS.gulabJamun,
        foodType: 'veg',
        spiceLevel: 'mild',
        prepTimeMinutes: 8,
        isBestSeller: true,
      },
      {
        categoryId: catBySlug['royal-desserts'],
        name: 'Molten Belgian Chocolate Lava',
        description: 'Warm dark chocolate cake with a flowing ganache center & vanilla bean gelato.',
        price: 295,
        imageUrl: FOOD_PHOTOS.chocoLava,
        foodType: 'egg',
        spiceLevel: 'mild',
        prepTimeMinutes: 12,
        isFeatured: true,
      },
    ];
    rpItems = await MenuItem.insertMany(itemDefs.map((d) => ({ ...d, tenantId: royal._id })));
  }

  const catNameMap = Object.fromEntries(rpCats.map((c) => [c._id.toString(), c.name]));

  // Seed rich historical + live orders for Royal Palace only if no orders exist
  const existingOrders = await Order.countDocuments({ tenantId: royal._id });
  if (existingOrders === 0 && rpItems.length && royalTables.length) {
    const methods = ['upi', 'card', 'upi', 'cash', 'upi'];
    const names = ['Aarav Mehta', 'Ananya Verma', 'Kabir Joshi', 'Meera Kapoor', 'Rohan Desai', 'Diya Patel', 'Siddharth Rao', 'Ishita Jain'];

    // 32 historical completed orders spanning past 28 days
    for (let i = 0; i < 32; i++) {
      const daysAgo = Math.floor((i / 32) * 26);
      const createdAt = new Date(Date.now() - daysAgo * 86400000 - Math.floor(Math.random() * 8) * 3600000);
      const table = royalTables[i % royalTables.length];
      const pickCount = 2 + (i % 3);
      const picked = [];
      for (let j = 0; j < pickCount; j++) {
        const mi = rpItems[(i * 3 + j * 2) % rpItems.length];
        const qty = 1 + ((i + j) % 2);
        picked.push({
          menuItemId: mi._id,
          name: mi.name,
          categoryName: catNameMap[mi.categoryId.toString()] || 'Mains',
          imageUrl: mi.imageUrl,
          foodType: mi.foodType,
          unitPrice: mi.price,
          quantity: qty,
          prepTimeMinutes: mi.prepTimeMinutes,
          status: 'served',
          roundNumber: 1,
          addedBy: i % 3 === 0 ? 'waiter' : 'customer',
          totalPrice: mi.price * qty,
          servedAt: new Date(createdAt.getTime() + 18 * 60000),
        });
      }

      const totals = calculateOrderTotals({
        items: picked,
        serviceChargeRate: 5,
        taxRate: 5,
        paidAmount: 0,
      });

      const method = methods[i % methods.length];
      const orderNum = `ORD-RP-${String(1001 + i)}`;
      const order = await Order.create({
        tenantId: royal._id,
        orderNumber: orderNum,
        tableId: table._id,
        tableNumber: table.tableNumber,
        tableLabel: table.label,
        section: table.section,
        customerName: names[i % names.length],
        guestCount: 2 + (i % 4),
        source: i % 3 === 0 ? 'waiter' : 'qr',
        status: 'closed',
        items: picked,
        ...totals,
        paidAmount: totals.grandTotal,
        dueAmount: 0,
        paymentStatus: 'paid',
        actualPrepMinutes: 12 + (i % 10),
        acceptedAt: new Date(createdAt.getTime() + 2 * 60000),
        preparingAt: new Date(createdAt.getTime() + 4 * 60000),
        readyAt: new Date(createdAt.getTime() + (14 + (i % 9)) * 60000),
        servedAt: new Date(createdAt.getTime() + 22 * 60000),
        paidAt: new Date(createdAt.getTime() + 50 * 60000),
        closedAt: new Date(createdAt.getTime() + 52 * 60000),
        createdAt,
        updatedAt: createdAt,
        statusHistory: [
          { status: 'new', note: 'Placed via QR menu', changedBy: names[i % names.length], changedByRole: 'customer', timestamp: createdAt },
          { status: 'closed', note: `Paid via ${method.toUpperCase()}`, changedBy: 'System', changedByRole: 'system', timestamp: new Date(createdAt.getTime() + 52 * 60000) },
        ],
      });

      const inv = await Invoice.create({
        tenantId: royal._id,
        invoiceNumber: `RPG-INV-${String(2001 + i)}`,
        orderId: order._id,
        orderNumber: order.orderNumber,
        tableNumber: table.tableNumber,
        customerName: order.customerName,
        hotelSnapshot: {
          name: royal.name,
          address: royal.address,
          city: royal.city,
          state: royal.state,
          pincode: royal.pincode,
          phone: royal.phone,
          email: royal.email,
          gstNumber: royal.gstNumber,
          fssaiNumber: royal.fssaiNumber,
          currencySymbol: '₹',
          footerNote: royal.settings.footerNote,
        },
        itemsSnapshot: picked.map((p) => ({ name: p.name, foodType: p.foodType, quantity: p.quantity, unitPrice: p.unitPrice, totalPrice: p.totalPrice })),
        subtotal: totals.subtotal,
        discountAmount: totals.discountAmount,
        serviceChargeRate: totals.serviceChargeRate,
        serviceChargeAmount: totals.serviceChargeAmount,
        cgstRate: totals.cgstRate,
        cgstAmount: totals.cgstAmount,
        sgstRate: totals.sgstRate,
        sgstAmount: totals.sgstAmount,
        totalTaxAmount: totals.totalTaxAmount,
        roundOff: totals.roundOff,
        grandTotal: totals.grandTotal,
        paidAmount: totals.grandTotal,
        dueAmount: 0,
        paymentStatus: 'paid',
        paymentsSnapshot: [{ amount: totals.grandTotal, method, transactionRef: `TXN-${100000 + i}`, paidAt: order.paidAt }],
        issuedAt: order.paidAt,
      });

      order.invoiceId = inv._id;
      await order.save();

      await Payment.create({
        tenantId: royal._id,
        orderId: order._id,
        invoiceId: inv._id,
        amount: totals.grandTotal,
        method,
        status: 'completed',
        transactionRef: `TXN-${100000 + i}`,
        paidByName: order.customerName,
        gateway: method === 'upi' ? 'upi_qr' : 'manual',
        paidAt: order.paidAt,
      });
    }

    // 4 Live Active Orders (New, Preparing, Ready, Served) for immediate live KDS / Waiter showcase!
    const liveDefs = [
      { tableIdx: 1, status: 'new', priority: 'rush', minsAgo: 3, name: 'Vikram Malhotra', itemIdxs: [0, 4, 10] },
      { tableIdx: 3, status: 'preparing', priority: 'high', minsAgo: 9, name: 'Neha Kulkarni', itemIdxs: [8, 5, 12] },
      { tableIdx: 4, status: 'ready', priority: 'normal', minsAgo: 15, name: 'Karan Singhania', itemIdxs: [3, 10, 13] },
      { tableIdx: 8, status: 'served', priority: 'normal', minsAgo: 28, name: 'Sanya Mirza', itemIdxs: [1, 6, 15] },
    ];

    for (const def of liveDefs) {
      const tbl = royalTables[def.tableIdx];
      const createdAt = new Date(Date.now() - def.minsAgo * 60000);
      const items = def.itemIdxs.map((idx) => {
        const mi = rpItems[idx % rpItems.length];
        const qty = idx === 10 ? 2 : 1;
        return {
          menuItemId: mi._id,
          name: mi.name,
          categoryName: catNameMap[mi.categoryId.toString()] || 'Mains',
          imageUrl: mi.imageUrl,
          foodType: mi.foodType,
          unitPrice: mi.price,
          quantity: qty,
          prepTimeMinutes: mi.prepTimeMinutes,
          status: def.status,
          roundNumber: 1,
          addedBy: 'customer',
          totalPrice: mi.price * qty,
          prepStartedAt: ['preparing', 'ready', 'served'].includes(def.status) ? createdAt : null,
        };
      });
      const totals = calculateOrderTotals({ items, serviceChargeRate: 5, taxRate: 5, paidAmount: 0 });
      const ord = await Order.create({
        tenantId: royal._id,
        orderNumber: generateCode('ORD'),
        tableId: tbl._id,
        tableNumber: tbl.tableNumber,
        tableLabel: tbl.label,
        section: tbl.section,
        customerName: def.name,
        guestCount: 3,
        source: 'qr',
        status: def.status,
        priority: def.priority,
        items,
        ...totals,
        createdAt,
        acceptedAt: def.status !== 'new' ? createdAt : null,
        preparingAt: ['preparing', 'ready', 'served'].includes(def.status) ? createdAt : null,
        statusHistory: [{ status: def.status, note: 'Live demo order', changedBy: def.name, changedByRole: 'customer', timestamp: createdAt }],
      });
      await Table.updateOne({ _id: tbl._id }, { $set: { status: 'occupied', activeOrderId: ord._id, occupiedSince: createdAt } });
    }

    await WaiterCall.create({
      tenantId: royal._id,
      tableId: royalTables[8]._id,
      tableNumber: royalTables[8].tableNumber,
      section: royalTables[8].section,
      type: 'water',
      message: 'Please bring chilled sparkling water & extra napkins.',
      status: 'pending',
    });
  }

  // 3. Second Tenant: Coastal Breeze Bistro (demonstrates strict multi-tenant isolation!)
  let coastal = await Hotel.findOne({ slug: 'coastal-breeze' });
  if (!coastal) {
    coastal = await Hotel.create({
      name: 'Coastal Breeze Bistro',
      slug: 'coastal-breeze',
      tagline: 'Fresh Seafood, Wood-Fired Pizzas & Sunset Cocktails',
      description: 'Laid-back beachside dining in North Goa featuring catch-of-the-day grills and artisan continental plates.',
      coverImageUrl: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1400&q=80',
      address: '22 Candolim Beach Road',
      city: 'Goa',
      state: 'Goa',
      pincode: '403515',
      phone: '7058173255',
      email: 'hello@coastalbreeze.com',
      gstNumber: '30AABCC9088E1Z2',
      cuisineTypes: ['Seafood', 'Italian', 'Continental', 'Cocktails'],
      status: 'active',
      subscription: { plan: 'growth', status: 'active', priceMonthly: 2999, maxTables: 50, maxStaff: 30 },
      settings: {
        currency: 'INR',
        currencySymbol: '₹',
        taxRate: 5,
        serviceChargeRate: 0,
        invoicePrefix: 'CBB',
        upiId: 'coastalbreeze@upi',
        upiPayeeName: 'Coastal Breeze Bistro',
        operatingHours: '12:00 PM – 12:30 AM',
      },
    });
  }

  const coastalStaff = [
    { name: 'Riya Fernandes', email: 'admin@coastalbreeze.com', role: ROLES.HOTEL_ADMIN },
    { name: 'Marcus Dsouza', email: 'waiter@coastalbreeze.com', role: ROLES.WAITER },
    { name: 'Chef Devika Rao', email: 'kitchen@coastalbreeze.com', role: ROLES.KITCHEN },
  ];
  for (const s of coastalStaff) {
    await User.findOneAndUpdate(
      { email: s.email },
      { ...s, tenantId: coastal._id, passwordHash: passHotel, isActive: true },
      { upsert: true }
    );
  }

  if ((await Table.countDocuments({ tenantId: coastal._id })) === 0) {
    for (let i = 1; i <= 8; i++) {
      await Table.create({
        tenantId: coastal._id,
        tableNumber: String(i),
        label: `Table ${i}`,
        section: i <= 4 ? 'Deck' : 'Cabana',
        capacity: i % 2 === 0 ? 4 : 2,
        qrToken: i === 1 ? 'cb-table-1-demo' : `cb-table-${i}-qr-${Math.random().toString(36).slice(2, 7)}`,
      });
    }
  }

  if ((await MenuCategory.countDocuments({ tenantId: coastal._id })) === 0) {
    const cCats = await MenuCategory.insertMany([
      { tenantId: coastal._id, name: 'Wood-Fired Pizzas', slug: 'wood-fired-pizzas', sortOrder: 1 },
      { tenantId: coastal._id, name: 'Coastal Grills', slug: 'coastal-grills', sortOrder: 2 },
      { tenantId: coastal._id, name: 'Bowls & Burgers', slug: 'bowls-burgers', sortOrder: 3 },
      { tenantId: coastal._id, name: 'Fresh Drinks', slug: 'fresh-drinks', sortOrder: 4 },
    ]);
    await MenuItem.insertMany([
      { tenantId: coastal._id, categoryId: cCats[0]._id, name: 'Burrata Margherita Pizza', description: 'San Marzano tomato sauce, fresh basil & creamy burrata.', price: 540, imageUrl: FOOD_PHOTOS.pizza, foodType: 'veg', prepTimeMinutes: 14, isFeatured: true, isBestSeller: true },
      { tenantId: coastal._id, categoryId: cCats[1]._id, name: 'Chargrilled Tiger Prawns', description: 'Lemon garlic butter prawns with herb potato mash.', price: 690, imageUrl: FOOD_PHOTOS.seafood, foodType: 'non_veg', prepTimeMinutes: 16, isFeatured: true },
      { tenantId: coastal._id, categoryId: cCats[1]._id, name: 'Pesto Tagliatelle Pasta', description: 'House basil pesto, pine nuts & aged parmesan.', price: 460, imageUrl: FOOD_PHOTOS.pasta, foodType: 'veg', prepTimeMinutes: 13 },
      { tenantId: coastal._id, categoryId: cCats[2]._id, name: 'Mediterranean Avocado Bowl', description: 'Quinoa, roasted peppers, feta & citrus dressing.', price: 380, imageUrl: FOOD_PHOTOS.salad, foodType: 'veg', prepTimeMinutes: 9 },
      { tenantId: coastal._id, categoryId: cCats[2]._id, name: 'Smoked Smash Burger', description: 'Double-seared patty, caramelized onions & brioche bun.', price: 420, imageUrl: FOOD_PHOTOS.burger, foodType: 'non_veg', prepTimeMinutes: 12, isBestSeller: true },
      { tenantId: coastal._id, categoryId: cCats[3]._id, name: 'Passionfruit Cooler', description: 'Fresh passionfruit pulp, lime & sparkling tonic.', price: 210, imageUrl: FOOD_PHOTOS.mojito, foodType: 'vegan', prepTimeMinutes: 5 },
    ]);
  }

  // 4. Sample Demo Request & Audit Logs
  if ((await DemoRequest.countDocuments()) === 0) {
    await DemoRequest.insertMany([
      {
        name: 'Amitabh Kulkarni',
        email: 'amitabh@deccanspice.in',
        phone: '9822334455',
        hotelName: 'Deccan Spice Suites',
        city: 'Pune',
        tableCount: '30-60',
        message: 'Looking to digitize QR ordering and KDS for our rooftop and banquet dining.',
        status: 'new',
      },
      {
        name: 'Sneha Reddy',
        email: 'sneha@saffroncourt.in',
        phone: '9848112299',
        hotelName: 'Saffron Court Hotel',
        city: 'Hyderabad',
        tableCount: '10-30',
        message: 'Interested in Growth plan demo for our restaurant team.',
        status: 'contacted',
      },
    ]);
  }

  if ((await AuditLog.countDocuments()) === 0) {
    await AuditLog.insertMany([
      { tenantId: royal._id, actorName: 'Savora Founder', actorRole: 'super_admin', action: 'HOTEL_CREATED', entityType: 'Hotel', description: 'Onboarded Royal Palace Grand (/royal-palace)' },
      { tenantId: royal._id, actorName: 'Ranjeet Gurav', actorRole: 'hotel_admin', action: 'MENU_ITEM_CREATED', entityType: 'MenuItem', description: 'Added Smoked Paneer Tikka & 16 royal dishes' },
      { tenantId: coastal._id, actorName: 'Savora Founder', actorRole: 'super_admin', action: 'HOTEL_CREATED', entityType: 'Hotel', description: 'Onboarded Coastal Breeze Bistro (/coastal-breeze)' },
    ]);
  }

  console.log('\n[Seed] Complete! Demo Credentials:');
  console.log(`  Super Admin : ${env.superAdmin.email} / ${env.superAdmin.password}`);
  console.log('  Royal Palace Admin   : admin@royalpalace.com / Hotel@123');
  console.log('  Royal Palace Manager : manager@royalpalace.com / Hotel@123');
  console.log('  Royal Palace Waiter  : waiter@royalpalace.com / Hotel@123');
  console.log('  Royal Palace Kitchen : kitchen@royalpalace.com / Hotel@123');
  console.log('  Coastal Breeze Admin : admin@coastalbreeze.com / Hotel@123');
  console.log('  Sample Customer QR   : /hotel/royal-palace/table/rp-table-7-demo\n');

  await disconnectDB();
}

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
