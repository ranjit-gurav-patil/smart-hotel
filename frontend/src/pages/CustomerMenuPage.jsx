import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { toast } from 'sonner';
import {
  Search, Plus, Minus, Clock, BellRing, Receipt,
  CheckCircle2, Wifi, UtensilsCrossed, Users, CreditCard, Banknote,
  Smartphone, Droplets, ArrowRight, FileText, Award, Flame,
  MapPin, Download, ChevronDown,
} from 'lucide-react';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { resolveHotelTheme } from '../lib/themePalettes';
import { usePwa } from '../context/PwaContext';
import {
  formatMoney, ORDER_LIFECYCLE, ORDER_STATUS_META, generateIdemKey,
} from '../lib/format';
import { FoodTypeDot, Modal, InvoiceReceipt, StatusBadge } from '../components/SharedUI';
import { Tilt3D } from '../components/Tilt3D';
import { SeoHead } from '../components/SeoHead';

export default function CustomerMenuPage({ previewOnly = false }) {
  const { slug, qrToken } = useParams();
  const { promptInstall, isInstalled } = usePwa();
  const menuSectionRef = useRef(null);
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroBgY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const heroTextY = useTransform(scrollYProgress, [0, 1], [0, -35]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hotel, setHotel] = useState(null);
  const [table, setTable] = useState(null);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [payments, setPayments] = useState([]);
  const [invoice, setInvoice] = useState(null);
  const [tableReleased, setTableReleased] = useState(false);

  // UI state
  const [view, setView] = useState('menu');
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [tagFilter, setTagFilter] = useState('all'); // all | special | bestseller
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customItem, setCustomItem] = useState(null);
  const [customVariant, setCustomVariant] = useState('');
  const [customAddOns, setCustomAddOns] = useState([]);
  const [customNotes, setCustomNotes] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [guestCount, setGuestCount] = useState(2);
  const [orderNotes, setOrderNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const [waiterModal, setWaiterModal] = useState(false);
  const [callMsg, setCallMsg] = useState('');
  const [splitWays, setSplitWays] = useState(1);
  const [payMethod, setPayMethod] = useState('upi');
  const [paying, setPaying] = useState(false);
  const [customPayAmount, setCustomPayAmount] = useState('');

  const theme = useMemo(() => resolveHotelTheme(hotel?.settings || {}), [hotel?.settings]);
  const isDarkSurface = theme.surfaceMode === 'dark';
  const sym = hotel?.settings?.currencySymbol || '₹';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const endpoint = qrToken ? `/public/hotel/${slug}/table/${qrToken}` : `/public/hotel/${slug}`;
      const { data } = await api.get(endpoint);
      setHotel(data.hotel);
      setTable(data.table || null);
      setCategories(data.categories || []);
      setItems(data.items || []);
      if (data.activeOrder) {
        setActiveOrder(data.activeOrder);
        setPayments(data.payments || []);
        setInvoice(data.invoice || null);
      }
    } catch (err) {
      setError(err.userMessage || 'Unable to load menu. Please rescan the table QR code.');
    } finally {
      setLoading(false);
    }
  }, [slug, qrToken]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!qrToken || !slug) return;
    const socket = getSocket();
    socket.emit('join:table', { hotelSlug: slug, qrToken });
    const onOrderUpdated = (updated) => {
      if (!updated) return;
      setActiveOrder(updated);
      if (updated.status === 'closed') {
        setTableReleased(true);
        if (updated.invoiceId) {
          api.get(`/public/hotel/${slug}/table/${qrToken}/invoices/${updated.invoiceId}`)
            .then((res) => setInvoice(res.data.invoice))
            .catch(() => {});
        }
      }
    };
    socket.on('order:updated', onOrderUpdated);
    return () => socket.off('order:updated', onOrderUpdated);
  }, [slug, qrToken]);

  const specialItems = useMemo(() => items.filter((i) => i.isSpecial && i.isAvailable), [items]);
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCat !== 'all' && String(item.categoryId) !== String(selectedCat)) return false;
      if (vegOnly && !['veg', 'vegan'].includes(item.foodType)) return false;
      if (tagFilter === 'special' && !item.isSpecial) return false;
      if (tagFilter === 'bestseller' && !item.isBestSeller) return false;
      if (search && !`${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [items, selectedCat, vegOnly, tagFilter, search]);

  const openCustomize = (item) => {
    if (previewOnly) {
      toast.info('Scan a table QR code to place live orders.');
      return;
    }
    if (!item.variants?.length && !item.addOns?.length) {
      addToCart(item, '', [], '');
      return;
    }
    setCustomItem(item);
    setCustomVariant(item.variants?.[0]?.name || '');
    setCustomAddOns([]);
    setCustomNotes('');
  };

  const addToCart = (item, variantName = '', addOnNames = [], specialInstructions = '') => {
    let unitPrice = item.price;
    if (variantName && item.variants?.length) {
      const v = item.variants.find((x) => x.name === variantName);
      if (v) unitPrice = v.price;
    }
    const addOnObjs = (addOnNames || [])
      .map((n) => item.addOns?.find((a) => a.name === n))
      .filter(Boolean);
    const addOnPrice = addOnObjs.reduce((s, a) => s + a.price, 0);
    const lineKey = `${item._id}|${variantName}|${addOnNames.slice().sort().join(',')}|${specialInstructions}`;

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.lineKey === lineKey);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          lineKey,
          menuItemId: item._id,
          name: item.name,
          imageUrl: item.imageUrl,
          foodType: item.foodType,
          unitPrice,
          addOnPrice,
          variantName,
          addOnNames,
          specialInstructions,
          quantity: 1,
        },
      ];
    });
    toast.success(`Added ${item.name}`);
  };

  const updateCartQty = (lineKey, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.lineKey === lineKey ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const cartSubtotal = cart.reduce((s, c) => s + (c.unitPrice + c.addOnPrice) * c.quantity, 0);

  const handlePlaceOrder = async () => {
    if (!cart.length || !qrToken) return;
    setPlacing(true);
    try {
      const payload = {
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.quantity,
          variantName: c.variantName,
          addOnNames: c.addOnNames,
          specialInstructions: c.specialInstructions,
        })),
        customerName: customerName.trim() || 'Guest',
        guestCount,
        notes: orderNotes.trim(),
        clientRequestId: generateIdemKey('qrord'),
      };
      const { data } = await api.post(`/public/hotel/${slug}/table/${qrToken}/orders`, payload);
      setActiveOrder(data.order);
      setTableReleased(false);
      setCart([]);
      setCartOpen(false);
      setOrderNotes('');
      setView('tracker');
      toast.success(data.message || 'Order sent to kitchen!');
    } catch (err) {
      toast.error(err.userMessage || 'Could not place order');
    } finally {
      setPlacing(false);
    }
  };

  const handleWaiterCall = async (type, msg = '') => {
    if (!qrToken) return;
    try {
      const { data } = await api.post(`/public/hotel/${slug}/table/${qrToken}/waiter-call`, { type, message: msg });
      toast.success(data.message || 'Waiter notified!');
      setWaiterModal(false);
      setCallMsg('');
      if (type === 'bill') setView('bill');
    } catch (err) {
      toast.error(err.userMessage || 'Could not reach waiter');
    }
  };

  const handlePay = async () => {
    if (!activeOrder || !qrToken) return;
    const splitAmount = splitWays > 1 ? Math.ceil((activeOrder.dueAmount / splitWays) * 100) / 100 : activeOrder.dueAmount;
    const amount = customPayAmount ? Number(customPayAmount) : splitAmount;
    if (!amount || amount <= 0) return toast.error('Please enter a valid payment amount.');
    setPaying(true);
    try {
      const { data } = await api.post(`/public/hotel/${slug}/table/${qrToken}/pay`, {
        orderId: activeOrder._id,
        amount: Math.min(amount, activeOrder.dueAmount),
        method: payMethod,
        idempotencyKey: generateIdemKey('qrpay'),
        splitLabel: splitWays > 1 ? `Split 1/${splitWays}` : '',
        paidByName: customerName.trim() || 'Guest',
      });
      setActiveOrder(data.order);
      if (data.payments) setPayments(data.payments);
      if (data.invoice) setInvoice(data.invoice);
      setCustomPayAmount('');
      toast.success(data.message || 'Payment processed!');
      if (data.tableReleased) {
        setTableReleased(true);
        setView('invoice');
      }
    } catch (err) {
      toast.error(err.userMessage || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-charcoal-950 flex items-center justify-center p-6 text-cream-50">
        <div className="text-center space-y-3">
          <div className="mx-auto h-12 w-12 rounded-full border-4 border-white/15 border-t-saffron-500 animate-spin" />
          <p className="font-display text-lg font-bold">Opening Experience...</p>
        </div>
      </div>
    );
  }

  if (error || !hotel) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center p-6">
        <div className="card-surface max-w-md w-full p-8 text-center space-y-4">
          <UtensilsCrossed className="mx-auto h-12 w-12 text-saffron-600" />
          <h1 className="font-display text-2xl font-bold">Menu Unavailable</h1>
          <p className="text-sm text-charcoal-700">{error || 'Please scan a valid table QR code.'}</p>
          <Link to="/" className="btn-primary">Back to Mejwani</Link>
        </div>
      </div>
    );
  }

  const pageBg = isDarkSurface ? 'bg-charcoal-950 text-cream-50' : theme.surfaceMode === 'light' ? 'bg-slate-50 text-charcoal-900' : 'bg-cream-100 text-charcoal-900';
  const cardBg = isDarkSurface ? 'bg-charcoal-900/90 border-white/10 text-cream-50 shadow-3d-dark' : 'bg-white border-cream-200/90 text-charcoal-900 shadow-3d';
  const stepIndex = activeOrder ? Math.max(0, ORDER_LIFECYCLE.indexOf(activeOrder.status)) : 0;

  return (
    <div style={theme.cssVars} className={`min-h-screen pb-28 ${pageBg} overflow-x-hidden`}>
      <SeoHead
        title={`${hotel.name} — 3D Menu & Ordering`}
        description={hotel.tagline || `Order seamlessly from ${hotel.name}`}
        noIndex={Boolean(qrToken)}
      />

      {/* PARALLAX 3D HOTEL LANDING HERO */}
      <header ref={heroRef} className={`relative overflow-hidden bg-charcoal-950 text-white ${previewOnly ? 'min-h-[68svh] flex items-end' : 'min-h-[260px] flex items-end'}`}>
        {hotel.coverImageUrl && (
          <motion.img
            style={{ y: heroBgY, scale: heroScale }}
            src={hotel.coverImageUrl}
            alt={hotel.name}
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
        )}
        <div
          aria-hidden="true"
          style={{ background: `radial-gradient(circle at 80% 20%, rgba(${theme.rgb}, 0.42), transparent 60%)` }}
          className="absolute inset-0"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/55 to-charcoal-950/20" />

        {/* Top floating controls */}
        <div className="absolute top-4 inset-x-0 z-20 mx-auto max-w-5xl px-4 flex items-center justify-between">
          <Link to="/" className="rounded-2xl border border-white/20 bg-black/35 px-3 py-1.5 text-[11px] font-bold backdrop-blur-xl hover:bg-black/55 transition">
            Powered by Mejwani
          </Link>
          <div className="flex items-center gap-2">
            {!isInstalled && (
              <button onClick={promptInstall} className="inline-flex items-center gap-1 rounded-2xl border border-white/25 bg-black/35 px-3 py-1.5 text-[11px] font-bold backdrop-blur-xl hover:bg-white/20 transition">
                <Download className="h-3.5 w-3.5" /> App
              </button>
            )}
            {table && (
              <button
                onClick={() => setWaiterModal(true)}
                style={{ background: theme.swatch }}
                className="inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-xl"
              >
                <BellRing className="h-3.5 w-3.5" /> Call Waiter
              </button>
            )}
          </div>
        </div>

        <motion.div style={{ y: heroTextY }} className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-20 pb-7">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {table ? (
              <span style={{ background: theme.swatch }} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold text-white shadow-lg">
                Table {table.tableNumber} · {table.section}
              </span>
            ) : (
              <span style={{ background: theme.swatch }} className="inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-extrabold text-white">
                Signature Dining Experience
              </span>
            )}
            {hotel.cuisineTypes?.slice(0, 3).map((c) => (
              <span key={c} className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold backdrop-blur">{c}</span>
            ))}
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-none">
            {hotel.name}
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-cream-200/85 font-medium">{hotel.tagline}</p>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-cream-200/85">
            {hotel.city && (
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" style={{ color: theme.light }} /> {hotel.address ? `${hotel.address}, ` : ''}{hotel.city}</span>
            )}
            {hotel.settings?.operatingHours && (
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" style={{ color: theme.light }} /> {hotel.settings.operatingHours}</span>
            )}
            {hotel.settings?.wifiName && (
              <span className="inline-flex items-center gap-1"><Wifi className="h-3.5 w-3.5" style={{ color: theme.light }} /> Wi-Fi: {hotel.settings.wifiName}</span>
            )}
          </div>

          {previewOnly && (
            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={() => menuSectionRef.current?.scrollIntoView({ behavior: 'smooth' })} className="btn-brand">
                Explore 3D Menu <ChevronDown className="h-4 w-4" />
              </button>
              <Link to={`/hotel/${slug}/login`} className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold backdrop-blur hover:bg-white/20 transition">
                Staff Portal Login
              </Link>
            </div>
          )}

          {/* Sub Navigation Tabs for QR Table Guests */}
          {table && (
            <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar">
              {[
                { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
                { id: 'tracker', label: 'Live Order', icon: Clock, badge: activeOrder && !['closed', 'cancelled'].includes(activeOrder.status) },
                { id: 'bill', label: 'Bill & Pay', icon: Receipt },
                ...(invoice ? [{ id: 'invoice', label: 'Invoice', icon: FileText }] : []),
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setView(t.id)}
                  style={view === t.id ? { background: theme.swatch } : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold whitespace-nowrap transition ${
                    view === t.id ? 'text-white shadow-lg' : 'bg-white/15 border border-white/15 text-cream-100 hover:bg-white/25'
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5" />
                  {t.label}
                  {t.badge && <span className="h-2 w-2 rounded-full bg-amber-300 animate-pulse" />}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </header>

      <main ref={menuSectionRef} className="mx-auto max-w-5xl px-4 pt-7">
        {/* Table Released Confirmation */}
        {tableReleased && view !== 'menu' && (
          <div className="mb-6 rounded-3xl bg-sage-50 border-2 border-sage-200 p-6 text-center text-sage-800">
            <CheckCircle2 className="mx-auto h-10 w-10 text-sage-600" />
            <h3 className="mt-2 font-display text-xl font-extrabold">Thank You for Dining With Us!</h3>
            <p className="text-xs mt-1">Payment completed & Table {table?.tableNumber} is now settled. Your digital invoice is ready below.</p>
          </div>
        )}

        {/* MENU VIEW */}
        {view === 'menu' && (
          <div className="space-y-8">
            {/* 3D CHEF'S SPECIALS SPOTLIGHT */}
            {specialItems.length > 0 && selectedCat === 'all' && !search && tagFilter === 'all' && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="special-ribbon"><Award className="h-3 w-3" /> Chef’s Specials</span>
                    <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold">Signature Creations</h2>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {specialItems.slice(0, 3).map((item) => (
                    <Tilt3D key={`sp-${item._id}`} maxTilt={10} className="group h-full">
                      <div className={`h-full rounded-[2rem] border-2 overflow-hidden flex flex-col ${cardBg}`}>
                        <div className="relative h-48 overflow-hidden bg-charcoal-800">
                          {item.imageUrl && (
                            <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            <span className="special-ribbon"><Award className="h-3 w-3" /> Special</span>
                            {item.isBestSeller && <span className="bestseller-pill"><Flame className="h-3 w-3" /> Bestseller</span>}
                          </div>
                          <span className="absolute bottom-3 left-3 font-mono text-lg font-extrabold text-white">
                            {formatMoney(item.price, sym)}
                          </span>
                          <span className="absolute bottom-3 right-3 rounded-full bg-black/60 backdrop-blur px-2.5 py-0.5 text-[10px] font-bold text-white flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {item.prepTimeMinutes}m
                          </span>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="font-display font-extrabold text-base flex items-center gap-1.5">
                              <FoodTypeDot type={item.foodType} /> {item.name}
                            </h3>
                            <p className="mt-1 text-xs opacity-75 line-clamp-2">{item.description}</p>
                          </div>
                          <button onClick={() => openCustomize(item)} className="btn-brand mt-4 w-full !py-2.5 !text-xs">
                            + Add Signature Dish
                          </button>
                        </div>
                      </div>
                    </Tilt3D>
                  ))}
                </div>
              </section>
            )}

            {/* Search & Smart Tag Filters */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
                  <input
                    className={`w-full rounded-2xl border-2 pl-10 pr-4 py-2.5 text-sm font-medium focus:outline-none ${
                      isDarkSurface ? 'bg-charcoal-900 border-white/15 text-white placeholder:text-white/40' : 'bg-white border-cream-300 text-charcoal-900'
                    }`}
                    placeholder="Search dishes, biryanis, desserts..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <button
                  onClick={() => setVegOnly(!vegOnly)}
                  className={`rounded-2xl border-2 px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1.5 transition ${
                    vegOnly ? 'border-sage-600 bg-sage-50 text-sage-800' : isDarkSurface ? 'border-white/15 bg-charcoal-900 text-cream-100' : 'border-cream-300 bg-white'
                  }`}
                >
                  <FoodTypeDot type="veg" /> Veg
                </button>
                <button
                  onClick={() => setTagFilter(tagFilter === 'special' ? 'all' : 'special')}
                  className={`rounded-2xl px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1 transition ${
                    tagFilter === 'special' ? 'special-ribbon !py-2.5 !px-3.5 !rounded-2xl' : isDarkSurface ? 'border-2 border-white/15 bg-charcoal-900 text-amber-300' : 'border-2 border-amber-300 bg-amber-50 text-amber-800'
                  }`}
                >
                  <Award className="h-3.5 w-3.5" /> Specials
                </button>
                <button
                  onClick={() => setTagFilter(tagFilter === 'bestseller' ? 'all' : 'bestseller')}
                  className={`rounded-2xl px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1 transition ${
                    tagFilter === 'bestseller' ? 'bestseller-pill !py-2.5 !px-3.5 !rounded-2xl' : isDarkSurface ? 'border-2 border-white/15 bg-charcoal-900 text-orange-300' : 'border-2 border-orange-300 bg-orange-50 text-orange-800'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" /> Bestsellers
                </button>
              </div>

              {/* Category Pills */}
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                <button
                  onClick={() => setSelectedCat('all')}
                  style={selectedCat === 'all' ? { background: theme.swatch } : undefined}
                  className={`rounded-2xl px-4 py-2 text-xs font-extrabold whitespace-nowrap transition ${
                    selectedCat === 'all' ? 'text-white shadow-lg' : isDarkSurface ? 'bg-charcoal-900 border border-white/15 text-cream-200' : 'bg-white border border-cream-300 text-charcoal-700'
                  }`}
                >
                  All ({items.length})
                </button>
                {categories.map((c) => (
                  <button
                    key={c._id}
                    onClick={() => setSelectedCat(c._id)}
                    style={selectedCat === c._id ? { background: theme.swatch } : undefined}
                    className={`rounded-2xl px-4 py-2 text-xs font-extrabold whitespace-nowrap transition ${
                      selectedCat === c._id ? 'text-white shadow-lg' : isDarkSurface ? 'bg-charcoal-900 border border-white/15 text-cream-200' : 'bg-white border border-cream-300 text-charcoal-700'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* 3D Interactive Dish Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredItems.map((item) => {
                const qtyInCart = cart.filter((c) => c.menuItemId === item._id).reduce((s, c) => s + c.quantity, 0);
                return (
                  <Tilt3D key={item._id} maxTilt={7} className="group h-full">
                    <div className={`h-full rounded-[1.85rem] border overflow-hidden flex flex-col ${cardBg} ${!item.isAvailable ? 'opacity-55 grayscale-[0.4]' : ''}`}>
                      <div className="relative h-44 overflow-hidden bg-charcoal-800/15">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                        ) : (
                          <div className="flex h-full items-center justify-center opacity-30"><UtensilsCrossed className="h-10 w-10" /></div>
                        )}
                        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                          {item.isSpecial && <span className="special-ribbon"><Award className="h-2.5 w-2.5" /> Special</span>}
                          {item.isBestSeller && <span className="bestseller-pill"><Flame className="h-2.5 w-2.5" /> Bestseller</span>}
                        </div>
                        {!item.isAvailable && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-extrabold uppercase tracking-widest text-white">
                            Sold Out
                          </span>
                        )}
                        <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {item.prepTimeMinutes}m
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="font-display font-extrabold text-sm flex items-center gap-1.5">
                            <FoodTypeDot type={item.foodType} />
                            <span>{item.name}</span>
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed opacity-75 line-clamp-2">{item.description}</p>
                        </div>

                        <div className="mt-4 flex items-center justify-between pt-2.5 border-t border-current/10">
                          <div>
                            <span className="font-mono text-base font-extrabold">{formatMoney(item.price, sym)}</span>
                            {item.originalPrice > item.price && (
                              <span className="ml-1.5 font-mono text-xs line-through opacity-45">{formatMoney(item.originalPrice, sym)}</span>
                            )}
                          </div>
                          <button
                            disabled={!item.isAvailable}
                            onClick={() => openCustomize(item)}
                            className="btn-brand !px-4 !py-1.5 !text-xs !rounded-xl"
                          >
                            {qtyInCart > 0 ? `+ Add (${qtyInCart})` : '+ Add'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </Tilt3D>
                );
              })}
            </div>
          </div>
        )}

        {/* TRACKER VIEW */}
        {view === 'tracker' && (
          <div className="space-y-4">
            {!activeOrder ? (
              <div className={`rounded-3xl border p-10 text-center space-y-3 ${cardBg}`}>
                <UtensilsCrossed className="mx-auto h-10 w-10 text-brand" />
                <h3 className="font-display text-xl font-extrabold">No active order yet</h3>
                <button onClick={() => setView('menu')} className="btn-brand">Browse Menu</button>
              </div>
            ) : (
              <div className={`rounded-3xl border p-6 ${cardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-current/10">
                  <div>
                    <p className="font-mono text-xs opacity-65">{activeOrder.orderNumber}</p>
                    <h3 className="font-display text-xl font-extrabold">Table {activeOrder.tableNumber} Live Status</h3>
                  </div>
                  <StatusBadge status={activeOrder.status} />
                </div>
                <div className="mt-5 grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {ORDER_LIFECYCLE.map((st, idx) => {
                    const done = idx < stepIndex;
                    const current = idx === stepIndex;
                    return (
                      <div key={st} className="text-center">
                        <div
                          style={current ? { background: theme.swatch } : undefined}
                          className={`mx-auto h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-bold ${
                            current ? 'text-white shadow-lg scale-110' : done ? 'bg-sage-600 text-white' : 'bg-black/10 opacity-50'
                          }`}
                        >
                          {done ? '✓' : idx + 1}
                        </div>
                        <p className="mt-1 text-[10px] font-bold opacity-80">{ORDER_STATUS_META[st]?.label}</p>
                      </div>
                    );
                  })}
                </div>
                {!['paid', 'closed', 'cancelled'].includes(activeOrder.status) && (
                  <div className="mt-5 rounded-2xl bg-brand-soft px-4 py-3 flex items-center justify-between text-charcoal-900">
                    <span className="text-xs font-bold flex items-center gap-2"><Clock className="h-4 w-4 text-brand" /> Estimated Prep Time</span>
                    <span className="font-mono text-sm font-extrabold text-brand">~{activeOrder.estimatedPrepMinutes} mins</span>
                  </div>
                )}
                <div className="mt-5 space-y-2">
                  {activeOrder.items.map((it, i) => (
                    <div key={it._id || i} className="flex items-center justify-between rounded-xl bg-black/5 px-3.5 py-2.5 text-sm">
                      <div className="flex items-center gap-2"><FoodTypeDot type={it.foodType} /><span className="font-bold">{it.quantity}× {it.name}</span></div>
                      <div className="text-right"><StatusBadge status={it.status} /></div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {!['closed', 'cancelled'].includes(activeOrder.status) && (
                    <>
                      <button onClick={() => setView('menu')} className="btn-outline flex-1">+ Add More</button>
                      <button onClick={() => setView('bill')} className="btn-brand flex-1">Bill & Pay <ArrowRight className="h-4 w-4" /></button>
                    </>
                  )}
                  {invoice && <button onClick={() => setView('invoice')} className="btn-dark w-full">View Digital Invoice</button>}
                </div>
              </div>
            )}
          </div>
        )}

        {/* BILL & PAY VIEW */}
        {view === 'bill' && (
          <div className={`rounded-[2rem] border-2 overflow-hidden ${cardBg}`}>
            {!activeOrder ? (
              <div className="text-center py-12 px-6 space-y-3">
                <Receipt className="mx-auto h-12 w-12 text-brand" />
                <h3 className="font-display text-2xl font-extrabold">No bill generated yet</h3>
                <button onClick={() => setView('menu')} className="btn-brand">Order Now</button>
              </div>
            ) : (
              <div>
                {/* Rich branded checkout header */}
                <div style={{ background: theme.swatch }} className="px-6 py-5 text-white flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest opacity-90">Table {activeOrder.tableNumber} • {activeOrder.orderNumber}</p>
                    <h3 className="font-poster text-3xl uppercase font-bold leading-none mt-1">Checkout &amp; Bill</h3>
                  </div>
                  <div className="text-right rounded-2xl bg-black/25 px-4 py-2 backdrop-blur">
                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-85">Amount Due</p>
                    <p className="font-mono text-2xl font-extrabold">{formatMoney(activeOrder.dueAmount, sym)}</p>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {/* Itemized order receipt */}
                  <div className="rounded-2xl border border-current/10 bg-black/[0.03] p-4 space-y-2.5 text-sm">
                    {activeOrder.items.filter((i) => i.status !== 'cancelled').map((it, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-semibold"><FoodTypeDot type={it.foodType} /> {it.quantity}× {it.name}</span>
                        <span className="font-mono font-bold">{formatMoney(it.totalPrice, sym)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Dynamic Tax Master breakdown */}
                  <div className="space-y-1.5 border-t border-dashed border-current/20 pt-4 text-xs">
                    <div className="flex justify-between"><span>Subtotal</span><span className="font-mono font-semibold">{formatMoney(activeOrder.subtotal, sym)}</span></div>
                    {activeOrder.discountAmount > 0 && <div className="flex justify-between text-emerald-600 font-semibold"><span>Discount</span><span className="font-mono">-{formatMoney(activeOrder.discountAmount, sym)}</span></div>}
                    {activeOrder.serviceChargeAmount > 0 && <div className="flex justify-between"><span>Service Charge ({activeOrder.serviceChargeRate}%)</span><span className="font-mono">{formatMoney(activeOrder.serviceChargeAmount, sym)}</span></div>}
                    {(activeOrder.taxesBreakdown?.length > 0 ? activeOrder.taxesBreakdown : [
                      { name: 'CGST', rate: activeOrder.cgstRate, amount: activeOrder.cgstAmount },
                      { name: 'SGST', rate: activeOrder.sgstRate, amount: activeOrder.sgstAmount },
                    ]).map((t, idx) => (
                      <div key={idx} className="flex justify-between opacity-85"><span>{t.name} ({t.rate}%)</span><span className="font-mono">{formatMoney(t.amount, sym)}</span></div>
                    ))}
                    <div className="flex justify-between border-t border-current/15 pt-2.5 text-base font-extrabold">
                      <span>Grand Total</span><span className="font-mono text-brand">{formatMoney(activeOrder.grandTotal, sym)}</span>
                    </div>
                  </div>

                  {activeOrder.dueAmount > 0 ? (
                    <div className="space-y-4 rounded-3xl border border-current/10 bg-black/[0.04] p-5">
                      {hotel.settings?.allowSplitBill && (
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <p className="label-text !mb-0 flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Split Equally</p>
                            {splitWays > 1 && (
                              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                                {formatMoney(Math.ceil((activeOrder.dueAmount / splitWays) * 100) / 100, sym)} / person
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                onClick={() => { setSplitWays(n); setCustomPayAmount(''); }}
                                style={splitWays === n ? { background: theme.swatch } : undefined}
                                className={`rounded-xl py-2.5 text-xs font-extrabold transition shadow-sm ${splitWays === n ? 'text-white scale-105' : 'bg-white text-charcoal-900'}`}
                              >
                                {n === 1 ? 'Full' : `${n} ways`}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="label-text">Select Payment Method</p>
                        <div className="grid grid-cols-3 gap-2.5">
                          {[
                            { id: 'upi', label: 'UPI / GPay', sub: 'Instant', icon: Smartphone },
                            { id: 'card', label: 'Card', sub: 'Debit / Credit', icon: CreditCard },
                            { id: 'cash', label: 'Cash', sub: 'At Table', icon: Banknote },
                          ].map((m) => (
                            <button
                              key={m.id}
                              onClick={() => setPayMethod(m.id)}
                              style={payMethod === m.id ? { borderColor: theme.primary, background: theme.soft, color: theme.dark } : undefined}
                              className="flex flex-col items-center gap-1 rounded-2xl border-2 border-cream-300 bg-white text-charcoal-900 p-3.5 text-xs font-extrabold transition hover:-translate-y-0.5"
                            >
                              <m.icon className="h-5 w-5" />
                              <span>{m.label}</span>
                              <span className="text-[10px] font-semibold opacity-65">{m.sub}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {payMethod === 'upi' && hotel.settings?.upiId && (
                        <div className="rounded-xl bg-white px-4 py-2.5 text-center text-xs text-charcoal-800 border border-cream-200">
                          Pay to UPI: <span className="font-mono font-extrabold text-brand">{hotel.settings.upiId}</span>
                        </div>
                      )}

                      <input
                        type="number"
                        min={1}
                        max={activeOrder.dueAmount}
                        className="input-field font-mono text-charcoal-900"
                        placeholder={`Custom partial amount (${sym})`}
                        value={customPayAmount}
                        onChange={(e) => setCustomPayAmount(e.target.value)}
                      />

                      <button onClick={handlePay} disabled={paying} className="shimmer-btn btn-brand w-full !py-4 !text-base">
                        {paying ? 'Processing Secure Payment...' : payMethod === 'cash' ? 'Request Cash Collection at Table' : `Pay ${formatMoney(customPayAmount ? Number(customPayAmount) : splitWays > 1 ? Math.ceil((activeOrder.dueAmount / splitWays) * 100) / 100 : activeOrder.dueAmount, sym)} Securely`}
                      </button>

                      <p className="text-center text-[10px] font-semibold opacity-70">
                        Protected by duplicate-payment idempotency • Instant digital GST invoice
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-5 text-center text-emerald-800">
                      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                      <p className="mt-2 font-display text-lg font-extrabold">Fully Paid &amp; Settled!</p>
                      {invoice && <button onClick={() => setView('invoice')} className="btn-dark mt-3">View / Print Invoice</button>}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'invoice' && invoice && <InvoiceReceipt invoice={invoice} />}
      </main>

      {/* Floating Cart Bar */}
      {view === 'menu' && cartCount > 0 && !previewOnly && (
        <div className="fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-5xl">
          <button
            onClick={() => setCartOpen(true)}
            style={{ background: theme.swatch, boxShadow: `0 18px 40px -10px rgba(${theme.rgb}, 0.7)` }}
            className="flex w-full items-center justify-between rounded-2xl px-5 py-3.5 text-white transition hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/25 text-xs font-extrabold">{cartCount}</span>
              <div className="text-left">
                <p className="text-xs font-extrabold">{cartCount} item{cartCount > 1 ? 's' : ''}</p>
                <p className="font-mono text-sm font-extrabold">{formatMoney(cartSubtotal, sym)} + taxes</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 text-sm font-extrabold">View Cart <ArrowRight className="h-4 w-4" /></span>
          </button>
        </div>
      )}

      {/* Modals */}
      <Modal open={!!customItem} onClose={() => setCustomItem(null)} title={customItem?.name || ''} subtitle="Customize portion & add-ons">
        {customItem && (
          <div className="space-y-4">
            {customItem.variants?.length > 0 && (
              <div className="space-y-2">
                <p className="label-text">Select Variant</p>
                {customItem.variants.map((v) => (
                  <label key={v.name} className="flex items-center justify-between rounded-xl border border-cream-300 px-4 py-2.5 cursor-pointer">
                    <span className="flex items-center gap-2 text-sm font-medium"><input type="radio" checked={customVariant === v.name} onChange={() => setCustomVariant(v.name)} />{v.name}</span>
                    <span className="font-mono text-xs font-bold">{formatMoney(v.price, sym)}</span>
                  </label>
                ))}
              </div>
            )}
            {customItem.addOns?.length > 0 && (
              <div className="space-y-2">
                <p className="label-text">Optional Add-ons</p>
                {customItem.addOns.map((a) => {
                  const checked = customAddOns.includes(a.name);
                  return (
                    <label key={a.name} className="flex items-center justify-between rounded-xl border border-cream-300 px-4 py-2.5 cursor-pointer">
                      <span className="flex items-center gap-2 text-sm"><input type="checkbox" checked={checked} onChange={() => setCustomAddOns((p) => checked ? p.filter((x) => x !== a.name) : [...p, a.name])} />{a.name}</span>
                      <span className="font-mono text-xs font-bold">+{formatMoney(a.price, sym)}</span>
                    </label>
                  );
                })}
              </div>
            )}
            <input className="input-field" placeholder="Special instructions..." value={customNotes} onChange={(e) => setCustomNotes(e.target.value)} />
            <button onClick={() => { addToCart(customItem, customVariant, customAddOns, customNotes); setCustomItem(null); }} className="btn-brand w-full">Add to Cart</button>
          </div>
        )}
      </Modal>

      <Modal open={cartOpen} onClose={() => setCartOpen(false)} title={`Table ${table?.tableNumber || ''} Cart`}>
        <div className="space-y-4">
          {cart.map((c) => (
            <div key={c.lineKey} className="flex items-center justify-between gap-3 border-b border-cream-100 pb-3">
              <div>
                <p className="text-sm font-bold flex items-center gap-1.5"><FoodTypeDot type={c.foodType} />{c.name}</p>
                <p className="font-mono text-xs font-bold mt-0.5">{formatMoney((c.unitPrice + c.addOnPrice) * c.quantity, sym)}</p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-cream-300 px-2 py-1">
                <button onClick={() => updateCartQty(c.lineKey, -1)}><Minus className="h-3.5 w-3.5" /></button>
                <span className="font-mono text-xs font-bold w-5 text-center">{c.quantity}</span>
                <button onClick={() => updateCartQty(c.lineKey, 1)}><Plus className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <input className="input-field" placeholder="Your Name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            <input type="number" min={1} max={20} className="input-field" placeholder="Guests" value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value) || 2)} />
          </div>
          <input className="input-field" placeholder="Kitchen note (optional)..." value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} />
          <div className="flex justify-between font-bold"><span>Subtotal</span><span className="font-mono text-lg text-brand">{formatMoney(cartSubtotal, sym)}</span></div>
          <button onClick={handlePlaceOrder} disabled={placing} className="btn-brand w-full !py-3.5">
            {placing ? 'Sending...' : activeOrder ? 'Add Items to Live Order' : 'Place Order Now'}
          </button>
        </div>
      </Modal>

      <Modal open={waiterModal} onClose={() => setWaiterModal(false)} title="Call Waiter Assistance">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { type: 'water', label: 'Drinking Water', icon: Droplets },
              { type: 'cutlery', label: 'Extra Cutlery', icon: UtensilsCrossed },
              { type: 'assistance', label: 'Need Help', icon: BellRing },
              { type: 'bill', label: 'Bring the Bill', icon: Receipt },
            ].map((b) => (
              <button key={b.type} onClick={() => handleWaiterCall(b.type, callMsg)} className="flex items-center gap-2 rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3 text-xs font-bold hover:bg-brand-soft">
                <b.icon className="h-4 w-4 text-brand" /> {b.label}
              </button>
            ))}
          </div>
          <input className="input-field" placeholder="Custom message..." value={callMsg} onChange={(e) => setCallMsg(e.target.value)} />
          <button onClick={() => handleWaiterCall('custom', callMsg)} className="btn-dark w-full">Send Request</button>
        </div>
      </Modal>
    </div>
  );
}
