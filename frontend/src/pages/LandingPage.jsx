import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { toast } from 'sonner';
import {
  QrCode, ChefHat, Smartphone, ShieldCheck, Layers,
  ArrowRight, Check, BellRing, FileText, Wifi, Phone,
  MessageCircle, ChevronDown, Sparkles, Receipt, Download, Award, Flame, Copy, Clock, MapPin,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, Tooltip, XAxis,
} from 'recharts';
import { BrandLogo, FoodTypeDot } from '../components/SharedUI';
import { Tilt3D } from '../components/Tilt3D';
import { CulinaryHeroStage } from '../components/CulinaryHeroStage';
import { OrderJourneyTheater } from '../components/OrderJourneyTheater';
import { SeoHead } from '../components/SeoHead';
import { usePwa } from '../context/PwaContext';
import { THEME_PALETTES } from '../lib/themePalettes';
import { api } from '../lib/api';

const WORKFLOW_STEPS = [
  { key: 'new', title: 'New', desc: 'Guest scans table QR & orders' },
  { key: 'accepted', title: 'Accepted', desc: 'Waiter confirms or auto-accepts' },
  { key: 'preparing', title: 'Preparing', desc: 'KDS fires live dish timers' },
  { key: 'ready', title: 'Ready', desc: 'Chef rings bell for pickup' },
  { key: 'served', title: 'Served', desc: 'Delivered hot to the table' },
  { key: 'payment_pending', title: 'Bill Due', desc: 'Split or full bill requested' },
  { key: 'paid', title: 'Paid', desc: 'UPI / Card / Cash verified' },
  { key: 'closed', title: 'Closed', desc: 'Invoice sent & table freed' },
];

const PREVIEW_SALES = [
  { day: 'Mon', revenue: 42500 },
  { day: 'Tue', revenue: 38900 },
  { day: 'Wed', revenue: 51200 },
  { day: 'Thu', revenue: 48800 },
  { day: 'Fri', revenue: 69400 },
  { day: 'Sat', revenue: 88200 },
  { day: 'Sun', revenue: 81600 },
];

const PRICING_PLANS = [
  {
    name: 'Starter',
    tagline: 'Boutique cafés & cloud kitchens',
    price: '₹1,499',
    period: '/month',
    popular: false,
    features: [
      'Up to 15 tables with auto QR tents',
      'Branded QR menu & Chef’s Special tags',
      'Live Kitchen Display System (KDS)',
      '58mm / 80mm thermal & A4 invoicing',
      'Dynamic Tax Master & sales summary',
    ],
  },
  {
    name: 'Growth',
    tagline: 'Busy restaurants & family dining',
    price: '₹2,999',
    period: '/month',
    popular: true,
    features: [
      'Up to 50 tables & custom floor sections',
      'Everything in Starter + Waiter Tablet App',
      'Verbal item add during live billing',
      'Split bills & partial payments',
      'Date-range PDF & Excel invoice exports',
      'Up to 30 staff accounts & audit logs',
    ],
  },
  {
    name: 'Enterprise',
    tagline: 'Luxury hotels & multi-branch groups',
    price: '₹6,999',
    period: '/month',
    popular: false,
    features: [
      'Up to 200 tables & unlimited sections',
      'Custom hotel slug, branding & 7 themes',
      'Up to 120 staff with role permissions',
      'Dedicated onboarding & priority support',
      'Multi-branch analytics & API ready',
      'Payment gateway integration ready',
    ],
  },
];

const FAQS = [
  {
    q: 'Can each hotel choose its own brand colors and thermal printer size?',
    a: 'Yes! Hotel Admins pick from 7 luxury color palettes (plus custom hex) and choose 58mm thermal POS, 80mm thermal POS, or standard A4 GST invoices straight inside Hotel Settings.',
  },
  {
    q: 'Can managers add verbally ordered items during billing?',
    a: 'Yes. Inside Live Orders → Bill / Collect, managers and admins click "+ Add Verbally Ordered Item" to quickly search and add water, roti, papad, or desserts — taxes and balance due recalculate instantly.',
  },
  {
    q: 'Does Mejwani support custom GST rates like 5% or 18%?',
    a: 'Yes. Our Tax Master lets each hotel add, split (CGST/SGST), enable, or disable custom taxes, and everything auto-calculates across QR orders, bills, invoices, and date-range PDF/Excel exports.',
  },
  {
    q: 'Do customers need to download an app to scan the QR menu?',
    a: 'No app download or registration is needed. Guests scan the table QR code to browse dishes, track live preparation status, call a waiter, and pay. Staff can install Mejwani as a full-screen PWA.',
  },
];

const DEMO_DISHES = [
  {
    name: 'Smoked Paneer Tikka',
    price: 340,
    type: 'veg',
    tag: 'special',
    img: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=400&q=80',
  },
  {
    name: '24-Hour Dal Makhani',
    price: 360,
    type: 'veg',
    tag: 'bestseller',
    img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80',
  },
  {
    name: 'Subz Nizami Dum Biryani',
    price: 370,
    type: 'veg',
    tag: 'special',
    img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
  },
];

function SectionHeading({ kicker, title, light = false, center = false }) {
  return (
    <div className={center ? 'text-center mx-auto max-w-2xl' : 'max-w-2xl'}>
      <p className={`font-script text-2xl sm:text-3xl leading-none ${light ? 'text-amber-300 script-glow' : 'text-[#C2410C]'}`}>
        {kicker}
      </p>
      <h2 className={`mt-1 font-poster text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight leading-[0.98] ${light ? 'text-white poster-text-shadow' : 'text-[#5C1414]'}`}>
        {title}
      </h2>
    </div>
  );
}

export default function LandingPage() {
  const { promptInstall, isInstalled } = usePwa();
  const [openFaq, setOpenFaq] = useState(0);
  const [demoStep, setDemoStep] = useState(2);
  const [activePalette, setActivePalette] = useState(THEME_PALETTES[0]);
  const [showcase, setShowcase] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', hotelName: '', city: '', tableCount: '10-30', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  const qrRef = useRef(null);
  const { scrollYProgress: qrScroll } = useScroll({ target: qrRef, offset: ['start end', 'end start'] });
  const phoneRotateY = useTransform(qrScroll, [0, 0.5, 1], [20, 0, -16]);
  const phoneRotateX = useTransform(qrScroll, [0, 0.5, 1], [12, 0, -8]);
  const phoneY = useTransform(qrScroll, [0, 1], [45, -35]);
  const kdsY = useTransform(qrScroll, [0, 1], [-22, 42]);

  useEffect(() => {
    api.get('/public/showcase')
      .then((res) => setShowcase(res.data.hotels || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setDemoStep((s) => (s + 1) % WORKFLOW_STEPS.length), 2500);
    return () => clearInterval(t);
  }, []);

  const handleDemoSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/public/demo-requests', form);
      setSubmitted(true);
      toast.success('Demo request received! Our team will reach out shortly.');
      setForm({ name: '', email: '', phone: '', hotelName: '', city: '', tableCount: '10-30', message: '' });
    } catch (err) {
      toast.error(err.userMessage || 'Could not submit request. Please call us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const qrDemoPath = showcase[0]?.sampleTable
    ? `/hotel/${showcase[0].slug}/table/${showcase[0].sampleTable.qrToken}`
    : '/hotel/royal-palace/table/rp-table-7-demo';

  return (
    <div className="min-h-screen bg-[#FFF6E8] text-[#431407] overflow-x-hidden">
      <SeoHead
        title="Mejwani (मेजवानी) — Best Restaurant Management Software & QR Menu SaaS in India"
        description="Increase restaurant revenue with zero-commission QR table ordering, digital menus, live Kitchen Display System (KDS), waiter tablet app, printable QR tents, thermal receipts, and GST tax analytics."
        canonicalPath="/"
      />

      {/* Top Scroll Progress Ribbon */}
      <motion.div
        style={{ scaleX: smoothProgress, background: 'linear-gradient(90deg, #FDE047, #F97316, #DC2626)' }}
        className="fixed top-0 left-0 right-0 z-50 h-1.5 origin-left"
      />

      {/* Floating Header */}
      <header className="fixed top-0 inset-x-0 z-40 px-3 pt-3 sm:px-6">
        <div className="navbar-surface mx-auto flex max-w-7xl items-center justify-between rounded-3xl px-5 py-2.5">
          <Link to="/" aria-label="Mejwani Home"><BrandLogo /></Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-extrabold text-[#5C1414]">
            <a href="#themes" className="hover:text-[#D9480F] transition">Themes</a>
            <a href="#qr-demo" className="hover:text-[#D9480F] transition">QR Menu</a>
            <a href="#features" className="hover:text-[#D9480F] transition">Features</a>
            <a href="#workflow" className="hover:text-[#D9480F] transition">Workflow</a>
            <a href="#pricing" className="hover:text-[#D9480F] transition">Pricing</a>
            <a href="#contact" className="hover:text-[#D9480F] transition">Contact</a>
          </nav>

          <div className="flex items-center gap-2">
            {!isInstalled && (
              <button
                onClick={promptInstall}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-[#7C2D12] hover:bg-amber-100 transition"
              >
                <Download className="h-3.5 w-3.5" /> App
              </button>
            )}
            <Link to="/login" className="hidden sm:inline-flex items-center rounded-2xl px-4 py-2 text-sm font-extrabold text-[#5C1414] hover:bg-amber-100 transition">
              Login
            </Link>
            <a
              href="#contact"
              className="rounded-2xl bg-gradient-to-b from-[#F97316] to-[#C2410C] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-[0_5px_0_0_#7C2D12] hover:-translate-y-0.5 active:translate-y-0.5 transition"
            >
              Book Demo
            </a>
          </div>
        </div>
      </header>

      {/* ========================================================
          RICH FOOD-BANNER INSPIRED SUNBURST HERO SECTION
         ======================================================== */}
      <section className="relative banner-sunburst pt-28 pb-0 lg:pt-32 overflow-hidden text-white">
        {/* Faint giant watermark typography behind hero (classic food-poster richness!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 left-0 right-0 select-none overflow-hidden whitespace-nowrap font-foodposter text-[11rem] sm:text-[15rem] uppercase leading-none tracking-wider text-white/[0.045]"
        >
          MEJWANI · DELICIOUS · MEJWANI
        </div>
        {/* Halftone dot corner overlays */}
        <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-56 w-56 banner-dots opacity-55" />
        <div aria-hidden="true" className="pointer-events-none absolute top-16 right-0 h-44 w-44 banner-dots opacity-40" />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 pb-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-12">
          <div className="lg:col-span-6">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/60 bg-white/15 px-4 py-1.5 text-xs font-extrabold text-amber-100 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                मेजवानी · महाराष्ट्राचा स्मार्ट हॉटेल प्लॅटफॉर्म
              </span>

              {/* Signature Authentic Restaurant Poster Typography: Slanted Script + Bold Anton */}
              <p className="mt-5 font-script text-4xl sm:text-6xl text-amber-200 leading-none -rotate-2 origin-left script-glow">
                Special Tasty Digital
              </p>
              <h1 className="mt-2 -skew-x-3 origin-left font-foodposter text-[3.9rem] sm:text-[5.25rem] lg:text-[6rem] uppercase tracking-[0.015em] leading-[0.9] text-white food-ad-shadow">
                FOOD <span className="text-yellow-300">MENU</span>
                <span className="block text-[2.8rem] sm:text-[3.7rem] lg:text-[4.15rem] mt-1 bg-gradient-to-b from-white via-amber-100 to-amber-300 bg-clip-text text-transparent">
                  &amp; HOTEL OS.
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-base sm:text-lg font-medium leading-relaxed text-amber-50/95">
                Turn every table into a faster, higher-revenue dining experience with <strong>QR Table Ordering</strong>,
                live Kitchen Display (KDS), <strong>58mm/80mm Thermal POS</strong> receipts, custom <strong>GST Tax Master</strong>,
                and printable table QR tents.
              </p>

              {/* Poster CTA Row with shimmer sweep */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to={qrDemoPath}
                  className="shimmer-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-500 px-8 py-4 text-sm sm:text-base font-extrabold uppercase tracking-wide text-[#5C1414] shadow-[0_7px_0_0_#92400E,0_20px_40px_-10px_rgba(0,0,0,0.4)] transition hover:-translate-y-0.5 active:translate-y-1"
                >
                  <QrCode className="h-5 w-5" /> Try Live QR Menu
                </Link>
                <Link
                  to="/hotel/royal-palace"
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-amber-200/80 bg-[#5C1414]/45 px-7 py-4 text-sm sm:text-base font-extrabold uppercase tracking-wide text-white backdrop-blur transition hover:bg-[#5C1414]/70"
                >
                  Explore Hotel Page
                </Link>
              </div>

              {/* Iconic Banner Call Bar */}
              <div className="mt-8 inline-flex flex-wrap items-center gap-4 rounded-2xl border border-amber-200/40 bg-[#5C1414]/55 px-5 py-3 backdrop-blur-md">
                <a href="tel:8208385994" className="flex items-center gap-2 font-mono text-sm sm:text-base font-extrabold text-amber-200 hover:text-white">
                  <Phone className="h-4 w-4 text-amber-300" /> 8208385994
                </a>
                <span className="h-4 w-px bg-amber-200/35" />
                <a href="tel:7058173255" className="flex items-center gap-2 font-mono text-sm sm:text-base font-extrabold text-amber-200 hover:text-white">
                  <MessageCircle className="h-4 w-4 text-emerald-300" /> 7058173255
                </a>
              </div>
            </motion.div>
          </div>

          <div className="lg:col-span-6">
            <CulinaryHeroStage />
          </div>
        </div>

        {/* Animated Infinite Marquee Ticker Strip on Wooden Tabletop Base */}
        <div className="relative z-20 wood-shelf py-3.5 overflow-hidden">
          <div className="marquee-track flex items-center gap-10 text-amber-100 text-xs sm:text-sm font-extrabold uppercase tracking-widest whitespace-nowrap">
            {[
              '0% Dine-In Commission',
              'QR Table Ordering',
              'Live Kitchen KDS',
              '58mm / 80mm Thermal POS',
              'Custom GST Tax Master',
              'Printable Table QR Tents',
              'Verbal Item Billing',
              'Split Bills & Invoices',
              'Installable PWA App',
              '0% Dine-In Commission',
              'QR Table Ordering',
              'Live Kitchen KDS',
              '58mm / 80mm Thermal POS',
              'Custom GST Tax Master',
              'Printable Table QR Tents',
              'Verbal Item Billing',
              'Split Bills & Invoices',
              'Installable PWA App',
            ].map((txt, i) => (
              <span key={i} className="inline-flex items-center gap-3">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                {txt}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          FOLD 2: SPLIT-COLOR EDITORIAL PALETTE BAND
         ======================================================== */}
      <section id="themes" className="relative py-24 bg-[#FFF6E8] overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -top-10 right-0 h-56 w-56 banner-dots-dark opacity-70" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <SectionHeading kicker="Pick Your Signature Look" title="7 Rich Brand Color Palettes" />
            <Link to="/hotel/royal-palace/login" className="inline-flex items-center gap-2 rounded-2xl bg-[#6D1214] px-6 py-3.5 text-sm font-extrabold uppercase tracking-wide text-amber-200 shadow-[0_6px_0_0_#431407] hover:-translate-y-0.5 transition shrink-0">
              Open Theme Picker →
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            {THEME_PALETTES.map((pal) => {
              const selected = activePalette.id === pal.id;
              return (
                <Tilt3D key={pal.id} maxTilt={14} className="group">
                  <button
                    onClick={() => setActivePalette(pal)}
                    className={`w-full text-left rounded-3xl border-2 bg-white p-3 transition-all shadow-3d ${
                      selected ? 'border-[#6D1214] -translate-y-2' : 'border-amber-200 hover:-translate-y-1'
                    }`}
                  >
                    <div style={{ background: pal.swatch }} className="h-20 w-full rounded-2xl shadow-inner flex items-end p-2.5">
                      {selected && <span className="rounded-full bg-white/95 px-2 py-0.5 text-[9px] font-extrabold text-[#5C1414]">ACTIVE</span>}
                    </div>
                    <p className="mt-2.5 font-display text-xs font-extrabold text-[#431407] leading-tight">{pal.name}</p>
                    <p className="text-[10px] text-[#7C2D12]/70 truncate">{pal.vibe}</p>
                  </button>
                </Tilt3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================
          FOLD 3: UNIQUE "SPECIAL TASTY EXPERIENCE"
          (Inspired by Royal Navy × Butter-Gold "the best Fast Food" banner!)
         ======================================================== */}
      <section ref={qrRef} id="qr-demo" className="relative py-28 bg-gradient-to-br from-[#0F2347] via-[#1B3A6B] to-[#132B52] text-white overflow-hidden">
        {/* Sweeping Butter-Gold wave shape behind the right showcase (directly echoing the attached banner!) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 right-0 h-56 sm:h-72 w-full opacity-95"
        >
          <path
            d="M0,260 C280,290 520,160 820,210 C1080,255 1240,120 1440,145 L1440,320 L0,320 Z"
            fill="#FBBF24"
          />
          <path
            d="M0,285 C340,310 640,210 960,245 C1180,270 1320,185 1440,195 L1440,320 L0,320 Z"
            fill="#F59E0B"
            opacity="0.7"
          />
        </svg>

        {/* Subtle geometric dots & watermark */}
        <div aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-52 w-52 banner-dots opacity-25" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-6 right-8 select-none whitespace-nowrap font-foodposter text-[7rem] sm:text-[11rem] uppercase leading-none text-white/[0.04]"
        >
          LIVE QR
        </div>

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0F2347] shadow-md">
              <Sparkles className="h-3.5 w-3.5" /> Interactive Guest Flow
            </span>
            <p className="mt-4 font-script text-4xl sm:text-5xl text-amber-300 -rotate-1 origin-left leading-none script-glow">
              The Best Dining
            </p>
            <h2 className="mt-1 -skew-x-3 origin-left font-foodposter text-5xl sm:text-6xl uppercase tracking-wide leading-[0.94] text-white food-ad-shadow">
              QR MENU <span className="text-amber-300">&amp; KDS</span>
            </h2>
            <p className="mt-5 text-sky-100/95 leading-relaxed font-medium">
              Every table QR opens your hotel’s vibrant, photo-rich menu with glowing <strong className="text-amber-300">Chef’s Special</strong> ribbons, <strong className="text-amber-200">Bestseller</strong> badges, verbal item billing, instant waiter alerts, and split bills.
            </p>
            <ul className="mt-7 space-y-3 text-sm font-semibold">
              {[
                'Printable bulk table-tent QR sheets in one click',
                'Add verbally ordered items right inside billing',
                '58mm / 80mm thermal POS & A4 invoice print sizes',
                'Auto-calculated custom Tax Master (GST 5%, 18%, Cess)',
              ].map((l) => (
                <li key={l} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-300 text-[#0F2347] shadow-md">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  {l}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to={qrDemoPath} className="shimmer-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-b from-yellow-300 to-amber-500 px-6 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#0F2347] shadow-[0_7px_0_0_#92400E] hover:-translate-y-0.5 transition">
                Open Table 7 QR <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/hotel/coastal-breeze" className="inline-flex items-center gap-2 rounded-2xl border-2 border-amber-200/60 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur hover:bg-white/20 transition">
                See Sapphire Theme
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 perspective-stage">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center">
              <motion.div style={{ rotateY: phoneRotateY, rotateX: phoneRotateX, y: phoneY, transformStyle: 'preserve-3d' }}>
                <div className="mx-auto w-full max-w-[310px] rounded-[2.6rem] border-[9px] border-[#0A1931] bg-[#FFFDF8] text-[#1E293B] shadow-[0_40px_75px_-16px_rgba(10,25,49,0.7)] overflow-hidden">
                  <div style={{ background: activePalette.swatch }} className="px-4 py-4 text-white flex items-center justify-between">
                    <div>
                      <p className="font-script text-base leading-none text-amber-100">Welcome to</p>
                      <p className="font-poster text-xl uppercase font-bold leading-tight">Royal Palace Grand</p>
                    </div>
                    <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-bold">TABLE 7</span>
                  </div>
                  <div className="p-3.5 space-y-2.5">
                    {DEMO_DISHES.map((d) => (
                      <div key={d.name} className="flex gap-2.5 rounded-2xl bg-white p-2.5 border border-slate-200 shadow-soft">
                        <img src={d.img} alt={d.name} className="h-16 w-16 rounded-xl object-cover shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="mb-0.5">
                            {d.tag === 'special' ? (
                              <span className="special-ribbon !text-[8px] !py-0 !px-1.5"><Award className="h-2.5 w-2.5" /> Special</span>
                            ) : (
                              <span className="bestseller-pill !text-[8px] !py-0 !px-1.5"><Flame className="h-2.5 w-2.5" /> Bestseller</span>
                            )}
                          </div>
                          <p className="truncate text-xs font-extrabold flex items-center gap-1"><FoodTypeDot type={d.type} /> {d.name}</p>
                          <div className="mt-1 flex items-center justify-between">
                            <span className="font-mono text-xs font-extrabold">₹{d.price}</span>
                            <span style={{ background: activePalette.swatch }} className="rounded-lg px-2.5 py-0.5 text-[10px] font-extrabold text-white">+ ADD</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              <motion.div style={{ y: kdsY }} className="space-y-5">
                <Tilt3D maxTilt={10} className="group">
                  <div className="rounded-3xl border-2 border-amber-300/60 bg-[#0D2144]/85 backdrop-blur-2xl p-5 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-white/15 pb-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-amber-300 font-extrabold flex items-center gap-1"><Flame className="h-3 w-3" /> Kitchen Display (KDS)</p>
                        <p className="font-poster text-2xl uppercase font-bold">Table 7 · #ORD-4821</p>
                      </div>
                      <span className="rounded-xl bg-amber-300 text-[#0F2347] px-2.5 py-1 font-mono text-xs font-extrabold">09:42</span>
                    </div>
                    <ul className="mt-3.5 space-y-2 text-xs font-semibold">
                      <li className="flex justify-between"><span>1× Smoked Paneer Tikka</span><span className="text-emerald-300">READY</span></li>
                      <li className="flex justify-between"><span>1× 24-Hr Dal Makhani</span><span className="text-amber-300">COOKING</span></li>
                      <li className="flex justify-between"><span>2× Garlic Butter Naan</span><span className="text-sky-200">QUEUED</span></li>
                    </ul>
                  </div>
                </Tilt3D>

                <Tilt3D maxTilt={8} className="group">
                  <div className="rounded-3xl border-2 border-amber-200 bg-white p-4 text-[#0F2347] flex items-center gap-3.5 shadow-2xl">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-lg">
                      <BellRing className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold">Instant Waiter Ping</p>
                      <p className="text-[11px] text-slate-600">Table 7 requested chilled water &amp; bill — live chime delivered.</p>
                    </div>
                  </div>
                </Tilt3D>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          FOLD 4: DIAGONAL MANGO-GOLD × ROYAL PURPLE PROMO BAND
          (Moved cleanly to 4th fold as requested!)
         ======================================================== */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#FFF6E8]">
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65 }}
          className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] diagonal-split-promo shadow-[0_32px_68px_-16px_rgba(75,16,120,0.48)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 left-4 select-none whitespace-nowrap font-foodposter text-[7rem] sm:text-[10rem] uppercase leading-none text-white/15"
          >
            DELICIOUS
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-8 right-6 select-none whitespace-nowrap font-foodposter text-[6rem] sm:text-[9rem] uppercase leading-none text-white/[0.08]"
          >
            MEJWANI
          </div>

          <div aria-hidden="true" className="bob-orb pointer-events-none absolute top-7 right-[36%] h-7 w-7 rounded-full bg-gradient-to-br from-rose-400 via-red-600 to-red-800 shadow-[0_10px_20px_rgba(127,29,29,0.55),inset_-2px_-2px_6px_rgba(0,0,0,0.25),inset_2px_2px_6px_rgba(255,255,255,0.6)]" />
          <div aria-hidden="true" style={{ animationDelay: '1.2s' }} className="bob-orb pointer-events-none absolute bottom-12 left-[42%] h-6 w-6 rounded-full bg-gradient-to-br from-rose-300 via-red-600 to-rose-900 shadow-lg" />
          <svg aria-hidden="true" viewBox="0 0 60 36" style={{ '--leaf-rot': '-22deg' }} className="mint-leaf pointer-events-none absolute top-6 left-[46%] h-8 w-12 drop-shadow-md hidden sm:block">
            <path d="M4 32 C10 6 36 2 56 6 C46 28 24 36 4 32 Z" fill="#16A34A" />
          </svg>
          <svg aria-hidden="true" viewBox="0 0 60 36" style={{ '--leaf-rot': '125deg', animationDelay: '1.4s' }} className="mint-leaf pointer-events-none absolute bottom-10 right-[42%] h-8 w-12 drop-shadow-md hidden sm:block">
            <path d="M4 32 C10 6 36 2 56 6 C46 28 24 36 4 32 Z" fill="#22C55E" />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 px-7 py-12 sm:px-12 sm:py-14">
            <div className="lg:col-span-6">
              <p className="font-script text-3xl sm:text-4xl text-[#5B128C] -rotate-2 origin-left leading-none">
                Special Tasty
              </p>
              <h2 className="mt-1 -skew-x-6 origin-left font-foodposter text-5xl sm:text-7xl uppercase text-white tracking-wide leading-[0.9] drop-shadow-[0_6px_0_rgba(91,18,140,0.45)]">
                QR MENU
              </h2>
              <p className="mt-4 max-w-md text-sm sm:text-base font-bold text-[#3D0B63]">
                Instant branded ordering on every table — auto-generated printable QR tents, live KDS alerts &amp; thermal POS billing.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="tel:8208385994"
                  className="shimmer-btn inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-extrabold uppercase tracking-wider text-[#5B128C] shadow-[0_6px_0_0_rgba(67,10,107,0.45)] hover:-translate-y-0.5 transition"
                >
                  <Phone className="h-4 w-4 text-[#E11D48]" /> Call Now
                </a>
                <div className="text-white">
                  <p className="font-mono text-xl font-extrabold tracking-wide drop-shadow">8208385994</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-200">Free Onboarding &amp; QR Setup</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative flex justify-center">
              <Tilt3D maxTilt={10} className="group">
                <div className="relative">
                  <div className="h-64 w-64 sm:h-80 sm:w-80 rounded-full p-3 bg-white shadow-[0_28px_60px_-10px_rgba(38,6,64,0.65)]">
                    <img
                      src="https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=85"
                      alt="Featured rich restaurant dish showcased inside Mejwani QR Menu"
                      className="h-full w-full rounded-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div
                    style={{ transform: 'rotate(8deg)' }}
                    className="absolute -bottom-2 -right-2 sm:right-0 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#F43F5E] to-[#BE123C] text-white shadow-2xl animate-float"
                  >
                    <span className="font-foodposter text-xl leading-none">FREE</span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider leading-tight text-center">QR Tent<br />Sheet</span>
                  </div>
                </div>
              </Tilt3D>
            </div>
          </div>
        </motion.div>
      </section>

      {/* FEATURES BENTO */}
      <section id="features" className="relative py-24 bg-[#FFFDF8]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading kicker="Everything In One" title="Hotel Power Tools" />

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: QrCode, title: 'Auto Table QRs & Print Sheet', desc: 'Set table count once and print a ready-to-laminate sheet of unique QR table tents.', grad: 'from-orange-500 to-amber-500' },
              { icon: ChefHat, title: 'Live Kitchen Display (KDS)', desc: 'Priority Rush tickets, live ticking dish timers, audio chimes & item-level ready toggles.', grad: 'from-rose-600 to-red-700' },
              { icon: Smartphone, title: 'Mobile Waiter Companion', desc: 'Track occupancy, accept QR orders, receive guest call alerts & settle bills tableside.', grad: 'from-emerald-500 to-teal-700' },
              { icon: Layers, title: 'True Multi-Tenant SaaS', desc: 'Onboard unlimited hotels from Super Admin with unique slugs & strict tenant isolation.', grad: 'from-amber-500 to-orange-700' },
              { icon: Receipt, title: 'POS Receipts & Tax Master', desc: '58mm / 80mm thermal & A4 invoices, custom GST rules, verbal items & date-range exports.', grad: 'from-sky-500 to-blue-600' },
              { icon: Download, title: 'Installable Offline-Aware PWA', desc: 'Install straight to Android, iPad, iPhone & desktop for fast shift-ready performance.', grad: 'from-purple-500 to-indigo-600' },
            ].map((f) => (
              <Tilt3D key={f.title} maxTilt={8} className="group h-full">
                <div className="h-full rounded-[2rem] border-2 border-amber-200 bg-gradient-to-b from-white to-[#FFF6E8] p-7 shadow-[0_14px_0_-8px_rgba(180,83,9,0.14),0_22px_40px_-14px_rgba(109,18,20,0.14)] transition group-hover:border-[#D9480F]">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${f.grad} text-white shadow-lg transition group-hover:scale-110`}>
                    <f.icon className="h-7 w-7" />
                  </div>
                  <h3 className="mt-6 font-display text-xl font-extrabold text-[#431407]">{f.title}</h3>
                  <p className="mt-2.5 text-sm text-[#5C2D1B] leading-relaxed font-medium">{f.desc}</p>
                </div>
              </Tilt3D>
            ))}
          </div>
        </div>
      </section>

      {/* CARDAMOM EMERALD 8-STAGE ANIMATED STORY THEATER */}
      <section id="workflow" className="relative py-24 bg-gradient-to-br from-[#0B5D44] via-[#0F766E] to-[#14532D] text-white overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-52 w-52 banner-dots opacity-30" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionHeading light center kicker="Watch It Happen Live" title="8-Stage Dining Journey" />
          <OrderJourneyTheater />
        </div>
      </section>

      {/* ANALYTICS & PRICING */}
      <section className="py-24 bg-[#FFF3DC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <Tilt3D maxTilt={6} className="group">
                <div className="rounded-[2.25rem] border-2 border-amber-200 bg-white p-7 shadow-3d">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-amber-100">
                    <div>
                      <p className="font-script text-xl text-[#C2410C] leading-none">Real-Time Insights</p>
                      <p className="font-poster text-3xl uppercase font-bold text-[#5C1414]">Weekly Sales Overview</p>
                    </div>
                    <span className="rounded-2xl bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white">₹4,20,600 · +18.4%</span>
                  </div>
                  <div className="mt-5 h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={PREVIEW_SALES}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D9480F" stopOpacity={0.38} />
                            <stop offset="95%" stopColor="#D9480F" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#5C2D1B', fontSize: 12, fontWeight: 700 }} />
                        <Tooltip formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Revenue']} />
                        <Area type="monotone" dataKey="revenue" stroke="#D9480F" strokeWidth={3.5} fill="url(#revGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </Tilt3D>
            </div>
            <div className="lg:col-span-5 space-y-5">
              <SectionHeading kicker="Accounting Ready" title="Reports & Exports" />
              <div className="space-y-4">
                {[
                  { icon: FileText, title: 'Date-Range PDF & Excel Invoices', desc: 'Filter any date range and export complete GST invoice registers.' },
                  { icon: Wifi, title: 'Installable Offline-Aware PWA', desc: 'App-like speed for waiters, chefs & hotel managers.' },
                  { icon: ShieldCheck, title: 'Enterprise Security', desc: 'JWT auth, bcrypt hashing, rate limits & audit logs.' },
                ].map((it) => (
                  <div key={it.title} className="flex gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#B45309] text-white shadow-md">
                      <it.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-extrabold text-[#431407]">{it.title}</h3>
                      <p className="text-sm text-[#5C2D1B]">{it.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div id="pricing">
            <SectionHeading center kicker="Zero Hidden Commissions" title="Simple SaaS Plans" />

            <div className="mt-14 grid grid-cols-1 gap-7 lg:grid-cols-3">
              {PRICING_PLANS.map((plan) => (
                <Tilt3D key={plan.name} maxTilt={7} className="group h-full">
                  <div
                    className={`relative h-full flex flex-col rounded-[2.2rem] p-8 ${
                      plan.popular
                        ? 'bg-gradient-to-br from-[#6D1214] via-[#9E1F16] to-[#C2410C] text-white shadow-[0_24px_50px_-14px_rgba(109,18,20,0.58),0_12px_0_-6px_#4A0E10] lg:-translate-y-3'
                        : 'bg-white border-2 border-amber-200 shadow-3d text-[#431407]'
                    }`}
                  >
                    {plan.popular && (
                      <span className="absolute -top-4 right-7 rounded-2xl bg-gradient-to-b from-yellow-300 to-amber-500 px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#5C1414] shadow-lg">
                        Most Popular
                      </span>
                    )}
                    <h3 className="font-poster text-3xl uppercase font-bold">{plan.name}</h3>
                    <p className={`mt-1 text-xs ${plan.popular ? 'text-amber-100' : 'text-[#7C2D12]/75'}`}>{plan.tagline}</p>
                    <div className="mt-6 flex items-baseline gap-1">
                      <span className="font-mono text-4xl font-extrabold">{plan.price}</span>
                      <span className="text-sm opacity-75">{plan.period}</span>
                    </div>
                    <ul className="mt-7 space-y-3 text-sm flex-1">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 font-medium">
                          <Check className={`h-4 w-4 mt-0.5 shrink-0 ${plan.popular ? 'text-amber-300' : 'text-emerald-700'}`} />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <a
                      href="#contact"
                      className={`mt-8 w-full inline-flex items-center justify-center rounded-2xl py-3.5 text-sm font-extrabold uppercase tracking-wide transition ${
                        plan.popular ? 'bg-gradient-to-b from-yellow-300 to-amber-500 text-[#5C1414] shadow-lg hover:-translate-y-0.5' : 'btn-outline'
                      }`}
                    >
                      Get Started with {plan.name}
                    </a>
                  </div>
                </Tilt3D>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MARKETING ROI & MAHARASHTRA SEO COVERAGE */}
      <section aria-label="Why restaurants switch to Mejwani" className="py-16 bg-gradient-to-r from-[#FFF0D4] via-[#FFF9F0] to-[#FFEAD5] border-y border-amber-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { metric: '0%', title: 'Order Commission', desc: 'Keep 100% of every dine-in bill—no third-party app cuts.' },
              { metric: '2+ Hrs', title: 'Saved Every Shift', desc: 'Cut manual KOT errors, missed waiter calls & billing delays.' },
              { metric: 'POS', title: 'Thermal & A4 Billing', desc: 'Print compact 58mm/80mm machine receipts or full GST invoices.' },
              { metric: '24 Hrs', title: 'Full Hotel Go-Live', desc: 'Branded URL, custom color theme & printable table QR tents ready fast.' },
            ].map((item) => (
              <article key={item.title} className="rounded-3xl border border-amber-200/90 bg-white/95 p-5 shadow-soft">
                <p className="font-poster text-4xl font-bold text-[#9E1F16]">{item.metric}</p>
                <h3 className="mt-1 font-display text-sm font-extrabold text-[#431407]">{item.title}</h3>
                <p className="mt-1 text-xs text-[#5C2D1B] leading-relaxed">{item.desc}</p>
              </article>
            ))}
          </div>

          <div className="text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#9A3412]">
              Designed for Hotels, Restaurants, Family Dining &amp; Cafés Across Maharashtra &amp; India
            </p>
            <p className="mt-2 text-xs font-semibold text-[#5C2D1B]">
              Pune · Mumbai · Kolhapur · Nashik · Nagpur · Satara · Sangli · Solapur · Chhatrapati Sambhajinagar · Thane · Goa
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-white border-b border-amber-200">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <SectionHeading center kicker="Got Questions?" title="Frequently Asked" />
          <div className="mt-10 space-y-3.5">
            {FAQS.map((f, i) => (
              <div key={f.q} className="rounded-3xl border-2 border-amber-200/80 bg-[#FFF8EB] overflow-hidden shadow-soft">
                <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-extrabold text-[#431407]">
                  {f.q}
                  <ChevronDown className={`h-5 w-5 shrink-0 transition ${openFaq === i ? 'rotate-180 text-[#C2410C]' : ''}`} />
                </button>
                {openFaq === i && <p className="px-6 pb-5 text-sm text-[#5C2D1B] leading-relaxed">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMPLETELY REDESIGNED CONTACT SECTION (Fresh Mint-Cream Architectural Split — Distinct from Hero!) */}
      <section id="contact" className="relative py-24 bg-gradient-to-br from-[#ECFDF5] via-[#FFFDF8] to-[#FFF4DF] text-[#1F2937] border-t border-emerald-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-200 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-widest text-emerald-800">
              <Sparkles className="h-3 w-3" /> Free Onboarding &amp; Live Demo
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#14532D]">
              Ready to launch your hotel?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#374151] font-medium">
              Speak directly with the Mejwani developers for setup, custom palettes, thermal printer pairing &amp; staff training.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Clean Emerald Contact Card */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-5 rounded-[2.25rem] bg-gradient-to-br from-[#065F46] via-[#047857] to-[#0F766E] p-8 text-white shadow-[0_24px_55px_-16px_rgba(6,95,70,0.45)] flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-200">Direct Developer Support</p>
                <h3 className="font-display text-2xl font-extrabold leading-snug">Talk directly — no call centers, fast hotel setup.</h3>

                <div className="space-y-3 pt-2">
                  {[
                    { num: '8208385994', label: 'Primary Sales & Onboarding' },
                    { num: '7058173255', label: 'Technical Support & Demos' },
                  ].map((c) => (
                    <div key={c.num} className="flex items-center justify-between rounded-2xl bg-white/[0.14] border border-white/25 px-4 py-3.5 backdrop-blur">
                      <a href={`tel:${c.num}`} className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-300 text-[#064E3B] shadow">
                          <Phone className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-100">{c.label}</p>
                          <p className="font-mono text-lg font-extrabold">{c.num}</p>
                        </div>
                      </a>
                      <button
                        type="button"
                        onClick={() => { navigator.clipboard?.writeText(c.num); toast.success(`Copied ${c.num}`); }}
                        className="rounded-lg bg-white/15 p-2 hover:bg-white/25 transition"
                        title="Copy number"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 border-t border-white/20 pt-5 text-xs text-emerald-100">
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-amber-300" /> Mon–Sun · 9:00 AM – 9:00 PM IST</p>
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-amber-300" /> Serving hotels across Maharashtra &amp; India</p>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <a
                    href="https://wa.me/918208385994"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#065F46] shadow hover:-translate-y-0.5 transition"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp Chat
                  </a>
                  <button
                    onClick={promptInstall}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/20 transition"
                  >
                    <Download className="h-4 w-4" /> Install PWA
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Right Clean Elevated Form */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-7 rounded-[2.25rem] border border-emerald-200 bg-white p-7 sm:p-9 shadow-[0_24px_55px_-18px_rgba(6,95,70,0.16)] overflow-hidden relative"
            >
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-400" />
              <h3 className="font-display text-2xl font-extrabold text-[#14532D]">Request a Free Live Demo</h3>
              <p className="mt-1 text-sm text-[#4B5563]">Share your hotel details and we’ll send your personalized demo link.</p>
              {submitted ? (
                <div className="mt-6 rounded-3xl bg-emerald-50 border-2 border-emerald-200 p-7 text-center">
                  <Check className="mx-auto h-10 w-10 text-emerald-700" />
                  <h4 className="mt-2 font-display text-xl font-extrabold text-emerald-800">Request Received!</h4>
                  <p className="text-sm text-emerald-800/80">We’ll reach out shortly. Call 8208385994 or 7058173255 anytime.</p>
                  <button onClick={() => setSubmitted(false)} className="btn-outline mt-4">Send Another</button>
                </div>
              ) : (
                <form onSubmit={handleDemoSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><label className="label-text">Name *</label><input required className="input-field" placeholder="Your full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                  <div><label className="label-text">Phone *</label><input required className="input-field" placeholder="10-digit mobile" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                  <div><label className="label-text">Email *</label><input required type="email" className="input-field" placeholder="hotel@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                  <div><label className="label-text">Hotel Name *</label><input required className="input-field" placeholder="Hotel / Restaurant name" value={form.hotelName} onChange={(e) => setForm({ ...form, hotelName: e.target.value })} /></div>
                  <div><label className="label-text">City</label><input className="input-field" placeholder="Pune, Mumbai, Kolhapur..." value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                  <div>
                    <label className="label-text">Tables</label>
                    <select className="input-field" value={form.tableCount} onChange={(e) => setForm({ ...form, tableCount: e.target.value })}>
                      <option value="1-10">1–10 tables</option>
                      <option value="10-30">10–30 tables</option>
                      <option value="30-60">30–60 tables</option>
                      <option value="60+">60+ tables</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2"><label className="label-text">Message</label><textarea rows={3} className="input-field" placeholder="Tell us about your printer setup, branches, or custom needs..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
                  <div className="sm:col-span-2">
                    <button type="submit" disabled={submitting} className="shimmer-btn w-full rounded-2xl bg-gradient-to-r from-[#059669] to-[#0F766E] py-4 text-base font-extrabold text-white shadow-[0_6px_0_0_#064E3B] hover:brightness-105 transition">
                      {submitting ? 'Submitting...' : 'Request Free Demo & Setup'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      <footer className="wood-shelf text-amber-100/90 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <BrandLogo dark size="sm" />
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-[#0C1224]/75 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-100">
              <span>by</span>
              <img src="/brand/dysonway-logo-light.png" alt="Dysonway" className="h-4 w-auto" />
            </span>
          </div>
          <div className="flex flex-wrap gap-5 font-semibold">
            <Link to="/hotel/royal-palace" className="hover:text-amber-300">Royal Palace Page</Link>
            <Link to="/hotel/coastal-breeze" className="hover:text-amber-300">Coastal Breeze Page</Link>
            <Link to={qrDemoPath} className="hover:text-amber-300">QR Ordering Demo</Link>
            <Link to="/super-admin/login" className="hover:text-amber-300">Super Admin</Link>
            <span className="font-mono text-amber-200">7058173255 / 8208385994</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
