# Savora — Multi-Tenant Hotel & Restaurant Management SaaS

A production-oriented, free-tier friendly, multi-tenant Restaurant & Hotel Management SaaS built with **React + Vite + Tailwind CSS (PWA)**, **Node.js + Express + Socket.IO**, and **MongoDB Atlas Free**.

---

## Key Capabilities

- **SaaS Super Admin Portal (`/super-admin`)**: Onboard/edit/activate/suspend hotels, auto-generate unique hotel slugs, manage global staff accounts, view global analytics (hotels, orders, revenue, MRR), handle demo requests inbox, and review audit logs.
- **Strict Multi-Tenant Isolation**: Every hotel has a unique slug (`/hotel/royal-palace`) and `tenantId`. All protected API routes, database queries, QR tokens, invoices, reports, and Socket.IO rooms enforce tenant boundaries.
- **Hotel Admin & Manager Portal (`/hotel/:slug/admin`)**: Live dashboard KPIs, sales trends, popular dishes, category revenue, payment breakdown, full menu & category CRUD, tables & printable unique QR generator, staff management, GST invoices, tax/service charge/UPI settings, audit logs, and **PDF + Excel report downloads**.
- **Mobile-First Waiter Companion (`/hotel/:slug/waiter`)**: Live table occupancy grid, order confirmation, ready-to-served handoff, add dishes to active orders, real-time guest assistance alerts (with chime), and tableside bill settlement.
- **Kitchen Display System (`/hotel/:slug/kds`)**: High-contrast dark-mode tablet display with priority sorting (Normal / High / Rush), **live ticking dish preparation timers**, ticket-level & item-level status actions, and audio notifications.
- **Customer QR Ordering Experience (`/hotel/:slug/table/:qrToken`)**: Zero registration! Branded menu with HD food photos, veg/non-veg indicators, variants & add-ons, cart drawer, **idempotent order placement (`clientRequestId`)**, real-time 8-stage order tracker, add more items, waiter assistance calls, split bills & partial payments with **duplicate payment guard (`idempotencyKey`)**, digital GST invoice, and automatic table release after full settlement.
- **SEO & PWA**: Canonical metadata, Open Graph tags, Schema.org JSON-LD (`SoftwareApplication` & `Organization`), `robots.txt`, `sitemap.xml`, `noindex` on private/customer pages, installable PWA manifest, service worker caching, and offline reconnection banner.
- **SaaS Landing Page (`/`)**: Conversion-focused hospitality landing page with live demo request submission (persisted in MongoDB) and developer contact details (**8208385994**, **7058173255**).

---

## Project Structure

```text
smart-hotel/
├── backend/
│   ├── src/
│   │   ├── config/          # env & MongoDB connection
│   │   ├── middleware/      # JWT auth, RBAC, tenant isolation, validation, rate limit, errors
│   │   ├── models/          # Hotel, User, MenuCategory, MenuItem, Table, Order, Payment, Invoice, WaiterCall, AuditLog, DemoRequest
│   │   ├── routes/          # authRoutes, publicRoutes, superAdminRoutes, tenantRoutes
│   │   ├── sockets/         # Socket.IO room isolation (super_admin, tenant, table)
│   │   ├── utils/           # JWT, slug generator, order math, QR codes, PDF/Excel reports, audit
│   │   ├── seed.js          # Realistic multi-tenant demo dataset
│   │   └── server.js        # Express + HTTP + Socket.IO server
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/              # favicon.svg, robots.txt, sitemap.xml, PWA icons
│   ├── src/
│   │   ├── components/      # SharedUI (BrandLogo, Modal, KpiCard, InvoiceReceipt), SeoHead, NetworkBanner
│   │   ├── context/         # AuthContext
│   │   ├── lib/             # api client, socket helper, formatters
│   │   ├── pages/           # LandingPage, LoginPage, SuperAdminPage, HotelAdminPage, WaiterPortalPage, KitchenDisplayPage, CustomerMenuPage
│   │   ├── App.jsx          # Role- & tenant-guarded routes
│   │   ├── index.css        # Warm hospitality Tailwind design system
│   │   └── main.jsx         # PWA service worker registration
│   ├── .env.example
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
└── render.yaml              # Render Blueprint (free web service + static site)
```

---

## Local Setup

### 1. Prerequisites
- **Node.js 18+** (tested on Node 22)
- **MongoDB Atlas Free** cluster URI (or local MongoDB running on `mongodb://127.0.0.1:27017/savora`)

### 2. Configure Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` and set your `MONGODB_URI` and a strong `JWT_SECRET`.

### 3. Install Dependencies

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 4. Seed Demo Data (2 Hotels, Staff Roles, Menu, Tables, 30-Day Orders & Live KDS Tickets)

```bash
npm run seed
```

### 5. Run Locally (two terminals)

```bash
# Terminal 1 — Backend API + Socket.IO (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```

---

## Demo Login Credentials (after `npm run seed`)

| Role | Hotel | Email | Password |
| :--- | :--- | :--- | :--- |
| **Super Admin** | Platform Global | *(from `SUPER_ADMIN_EMAIL` in `backend/.env`)* | *(from `SUPER_ADMIN_PASSWORD` in `backend/.env`)* |
| **Hotel Admin** | Royal Palace Grand | `admin@royalpalace.com` | `Hotel@123` |
| **Manager** | Royal Palace Grand | `manager@royalpalace.com` | `Hotel@123` |
| **Waiter** | Royal Palace Grand | `waiter@royalpalace.com` | `Hotel@123` |
| **Kitchen (KDS)** | Royal Palace Grand | `kitchen@royalpalace.com` | `Hotel@123` |
| **Hotel Admin** | Coastal Breeze Bistro | `admin@coastalbreeze.com` | `Hotel@123` |

- **Live Customer QR Demo (Table 7):** `/hotel/royal-palace/table/rp-table-7-demo`
- **Public Branded Menu Preview:** `/hotel/royal-palace`

---

## Free-Tier Deployment on Render + MongoDB Atlas

1. **Create MongoDB Atlas Free (M0) Cluster:**
   - Create a database user, allow network access (`0.0.0.0/0` for Render), and copy the `mongodb+srv://...` URI.
2. **Deploy Backend on Render (Web Service - Free):**
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
   - Environment Variables:
     - `NODE_ENV=production`
     - `MONGODB_URI=<your-atlas-uri>`
     - `JWT_SECRET=<strong-random-string>`
     - `CLIENT_URL=https://<your-frontend>.onrender.com`
     - `PUBLIC_APP_URL=https://<your-frontend>.onrender.com`
3. **Run Seed Once:** From Render Shell or locally pointing `MONGODB_URI` to Atlas, run `npm run seed`.
4. **Deploy Frontend on Render (Static Site - Free):**
   - Root Directory: `frontend`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `dist`
   - Add Rewrite Rule: `/*` → `/index.html` (SPA routing)
   - Environment Variables:
     - `VITE_API_URL=https://<your-backend>.onrender.com/api`
     - `VITE_SOCKET_URL=https://<your-backend>.onrender.com`
     - `VITE_SITE_URL=https://<your-frontend>.onrender.com`

---

## External Payment Credentials Note

Out of the box, Savora runs completely free using:
- **Cash at Table** (waiter confirms payment and closes order)
- **UPI ID Display + Instant Demo Confirmation**
- **Demo Card Checkout**

To accept live automated card/UPI settlements, connect **Razorpay** or **Stripe** webhook keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, or `STRIPE_SECRET_KEY`) inside the payment controller (`backend/src/routes/publicRoutes.js` `/pay` route). The `Payment` model (`gateway`, `transactionRef`, `idempotencyKey`) is already architected for production gateways.

---

## SaaS Developer Contact

- **Primary:** 8208385994
- **Support / Demos:** 7058173255
