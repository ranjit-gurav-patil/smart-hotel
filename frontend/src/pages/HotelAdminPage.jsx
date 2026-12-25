import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  LayoutDashboard, UtensilsCrossed, ClipboardList, Table2, Users,
  Receipt, BarChart3, Settings, Shield, LogOut, Plus, QrCode,
  Download, Printer, Edit3, Trash2, IndianRupee, Clock, ShoppingBag,
  RefreshCw, ChefHat, Smartphone, Menu, X, ExternalLink, CreditCard, Award, Flame, Palette,
} from 'lucide-react';
import { THEME_PALETTES } from '../lib/themePalettes';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell,
} from 'recharts';
import { api, getApiBaseUrl } from '../lib/api';
import { getSocket, playChime } from '../lib/socket';
import { formatMoney, formatTimeAgo, TABLE_STATUS_META } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import {
  BrandLogo, KpiCard, StatusBadge, FoodTypeDot, Modal, InvoiceReceipt, EmptyState,
} from '../components/SharedUI';
import { SeoHead } from '../components/SeoHead';

const PIE_COLORS = ['#EA580C', '#15803D', '#1C1917', '#D97706', '#0284C7'];

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Live Orders', icon: ClipboardList },
  { id: 'menu', label: 'Menu & Dishes', icon: UtensilsCrossed },
  { id: 'tables', label: 'Tables & QR', icon: Table2 },
  { id: 'staff', label: 'Staff & Roles', icon: Users },
  { id: 'invoices', label: 'Invoices & Bills', icon: Receipt },
  { id: 'reports', label: 'Reports & Tax', icon: BarChart3 },
  { id: 'settings', label: 'Hotel Settings', icon: Settings },
  { id: 'audit', label: 'Audit Logs', icon: Shield },
];

export default function HotelAdminPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, token, logout, refreshHotel } = useAuth();
  const [tab, setTab] = useState(() => searchParams.get('tab') || 'overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);

  const [hotel, setHotel] = useState(null);
  const [dash, setDash] = useState(null);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [qrSheet, setQrSheet] = useState([]);
  const [staff, setStaff] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [logs, setLogs] = useState([]);

  // Modals
  const [catModal, setCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [itemModal, setItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    categoryId: '', name: '', description: '', price: '', imageUrl: '',
    foodType: 'veg', spiceLevel: 'medium', prepTimeMinutes: 15, isAvailable: true, isSpecial: false, isBestSeller: false,
  });
  const [tableModal, setTableModal] = useState(false);
  const [tableForm, setTableForm] = useState({ tableNumber: '', section: 'Main Hall', capacity: 4 });
  const [bulkModal, setBulkModal] = useState(false);
  const [bulkForm, setBulkForm] = useState({ targetTotal: 20, section: 'Main Hall', capacity: 4 });
  const [printAllOpen, setPrintAllOpen] = useState(false);
  const [qrModal, setQrModal] = useState(null);
  const [staffModal, setStaffModal] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: '', email: '', phone: '', password: '', role: 'waiter' });
  const [viewInvoice, setViewInvoice] = useState(null);
  const [payOrderModal, setPayOrderModal] = useState(null);
  const [verbalSearch, setVerbalSearch] = useState('');
  const [showVerbalPicker, setShowVerbalPicker] = useState(false);
  const [addingVerbal, setAddingVerbal] = useState(false);
  const [invFrom, setInvFrom] = useState('');
  const [invTo, setInvTo] = useState('');
  const [newTax, setNewTax] = useState({ name: '', rate: '', splitCgstSgst: true });
  const [settingsForm, setSettingsForm] = useState(null);

  const sym = hotel?.settings?.currencySymbol || '₹';

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, dRes, oRes, cRes, mRes, tRes, sRes, iRes, lRes] = await Promise.all([
        api.get(`/hotels/${slug}/profile`),
        api.get(`/hotels/${slug}/dashboard?period=${period}`),
        api.get(`/hotels/${slug}/orders?limit=120`),
        api.get(`/hotels/${slug}/categories`),
        api.get(`/hotels/${slug}/menu-items`),
        api.get(`/hotels/${slug}/tables`),
        api.get(`/hotels/${slug}/staff`),
        api.get(`/hotels/${slug}/invoices`),
        api.get(`/hotels/${slug}/audit-logs`),
      ]);
      setHotel(pRes.data.hotel);
      setSettingsForm(pRes.data.hotel);
      setDash(dRes.data);
      setOrders(oRes.data.orders || []);
      setCategories(cRes.data.categories || []);
      setMenuItems(mRes.data.items || []);
      setTables(tRes.data.tables || []);
      setStaff(sRes.data.staff || []);
      setInvoices(iRes.data.invoices || []);
      setLogs(lRes.data.logs || []);
    } catch (err) {
      toast.error(err.userMessage || 'Failed to load hotel dashboard');
    } finally {
      setLoading(false);
    }
  }, [slug, period]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (!token) return;
    const socket = getSocket();
    socket.emit('join:staff', { token, hotelSlug: slug });
    const onNewOrder = (o) => { playChime('order'); toast.info(`New order T-${o.tableNumber} (${o.orderNumber})`); loadAll(); };
    const onRefresh = () => loadAll();
    socket.on('order:new', onNewOrder);
    socket.on('order:updated', onRefresh);
    socket.on('table:updated', onRefresh);
    socket.on('payment:received', onRefresh);
    return () => {
      socket.off('order:new', onNewOrder);
      socket.off('order:updated', onRefresh);
      socket.off('table:updated', onRefresh);
      socket.off('payment:received', onRefresh);
    };
  }, [token, slug, loadAll]);

  const exportInvoices = async (format) => {
    try {
      const qs = new URLSearchParams({ format });
      if (invFrom) qs.set('from', invFrom);
      if (invTo) qs.set('to', invTo);
      const url = `${getApiBaseUrl()}/hotels/${slug}/invoices/export?${qs.toString()}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${slug}-invoices-${invFrom || 'all'}-to-${invTo || 'today'}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      link.click();
      toast.success(`Exported invoices (${format.toUpperCase()})!`);
    } catch {
      toast.error('Could not export invoices.');
    }
  };

  const applyInvoiceDateFilter = async () => {
    try {
      const qs = new URLSearchParams();
      if (invFrom) qs.set('from', invFrom);
      if (invTo) qs.set('to', invTo);
      const { data } = await api.get(`/hotels/${slug}/invoices?${qs.toString()}`);
      setInvoices(data.invoices || []);
      toast.success(`Showing ${data.invoices?.length || 0} invoice(s)`);
    } catch (err) { toast.error(err.userMessage); }
  };

  const addVerbalItemToOrder = async (menuItem) => {
    if (!payOrderModal) return;
    setAddingVerbal(true);
    try {
      const { data } = await api.post(`/hotels/${slug}/orders`, {
        tableId: payOrderModal.tableId,
        items: [{ menuItemId: menuItem._id, quantity: 1 }],
      });
      setPayOrderModal(data.order);
      toast.success(`Added verbal item: ${menuItem.name}`);
      loadAll();
    } catch (err) {
      toast.error(err.userMessage || 'Could not add item');
    } finally {
      setAddingVerbal(false);
    }
  };

  const addTaxRow = () => {
    if (!newTax.name.trim() || newTax.rate === '') {
      toast.error('Enter tax name and rate %');
      return;
    }
    const existing = Array.isArray(settingsForm.settings?.taxMaster) ? settingsForm.settings.taxMaster : [];
    setSettingsForm({
      ...settingsForm,
      settings: {
        ...settingsForm.settings,
        taxMaster: [
          ...existing,
          { name: newTax.name.trim(), rate: Number(newTax.rate), splitCgstSgst: newTax.splitCgstSgst, isActive: true },
        ],
      },
    });
    setNewTax({ name: '', rate: '', splitCgstSgst: true });
    toast.info('Tax added — click Save Hotel Settings to apply');
  };

  const updateTaxRow = (idx, patch) => {
    const list = [...(settingsForm.settings?.taxMaster || [])];
    list[idx] = { ...list[idx], ...patch };
    setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, taxMaster: list } });
  };

  const removeTaxRow = (idx) => {
    const list = (settingsForm.settings?.taxMaster || []).filter((_, i) => i !== idx);
    setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, taxMaster: list } });
  };

  const exportReport = async (format) => {
    try {
      const url = `${getApiBaseUrl()}/hotels/${slug}/reports/export?format=${format}&period=${period}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${slug}-report-${period}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      link.click();
      toast.success(`Downloaded ${format.toUpperCase()} report!`);
    } catch {
      toast.error('Could not download report.');
    }
  };

  // Menu Actions
  const saveCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/hotels/${slug}/categories`, catForm);
      toast.success('Category added!');
      setCatModal(false);
      setCatForm({ name: '', description: '' });
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  const saveMenuItem = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...itemForm,
        price: Number(itemForm.price),
        prepTimeMinutes: Number(itemForm.prepTimeMinutes) || 15,
      };
      if (editingItem) {
        await api.patch(`/hotels/${slug}/menu-items/${editingItem._id}`, payload);
        toast.success('Dish updated!');
      } else {
        await api.post(`/hotels/${slug}/menu-items`, payload);
        toast.success('Dish added to menu!');
      }
      setItemModal(false);
      setEditingItem(null);
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  const toggleItemFlag = async (item, field, label) => {
    try {
      await api.patch(`/hotels/${slug}/menu-items/${item._id}`, { [field]: !item[field] });
      toast.success(`${item.name}: ${label} ${!item[field] ? 'enabled' : 'removed'}`);
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  const toggleItemAvailability = async (item) => {
    try {
      await api.patch(`/hotels/${slug}/menu-items/${item._id}`, { isAvailable: !item.isAvailable });
      toast.success(`${item.name} marked ${!item.isAvailable ? 'available' : 'sold out'}`);
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  const deleteMenuItem = async (item) => {
    if (!confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.delete(`/hotels/${slug}/menu-items/${item._id}`);
      toast.success('Dish deleted');
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  const loadQrSheet = useCallback(async () => {
    try {
      const { data } = await api.get(`/hotels/${slug}/tables/qr-sheet`);
      setQrSheet(data.tables || []);
    } catch {
      // silent fallback
    }
  }, [slug]);

  useEffect(() => {
    if (tab === 'tables' || printAllOpen) loadQrSheet();
  }, [tab, printAllOpen, tables.length, loadQrSheet]);

  const handleBulkGenerate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/hotels/${slug}/tables/bulk`, {
        targetTotal: Number(bulkForm.targetTotal),
        section: bulkForm.section,
        capacity: Number(bulkForm.capacity) || 4,
      });
      toast.success(data.message || 'Tables & QR codes generated!');
      setBulkModal(false);
      await loadAll();
      await loadQrSheet();
    } catch (err) {
      toast.error(err.userMessage || 'Bulk generation failed');
    }
  };

  // Table & QR Actions
  const createTable = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/hotels/${slug}/tables`, { ...tableForm, capacity: Number(tableForm.capacity) || 4 });
      toast.success('Table created with unique QR code!');
      setTableModal(false);
      setTableForm({ tableNumber: '', section: 'Main Hall', capacity: 4 });
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  const openQr = async (t) => {
    try {
      const { data } = await api.get(`/hotels/${slug}/tables/${t._id}/qr`);
      setQrModal(data);
    } catch (err) { toast.error(err.userMessage); }
  };

  const deleteTable = async (t) => {
    if (!confirm(`Delete Table ${t.tableNumber}?`)) return;
    try {
      await api.delete(`/hotels/${slug}/tables/${t._id}`);
      toast.success('Table deleted');
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  // Staff Actions
  const createStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/hotels/${slug}/staff`, staffForm);
      toast.success('Staff account created!');
      setStaffModal(false);
      setStaffForm({ name: '', email: '', phone: '', password: '', role: 'waiter' });
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  const toggleStaff = async (s) => {
    try {
      await api.patch(`/hotels/${slug}/staff/${s._id}`, { isActive: !s.isActive });
      toast.success('Staff status updated');
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  // Order Actions
  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.patch(`/hotels/${slug}/orders/${orderId}/status`, { status });
      toast.success(`Order moved to ${status}`);
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  const settleOrder = async (order, method = 'upi') => {
    try {
      await api.post(`/hotels/${slug}/orders/${order._id}/payments`, {
        amount: order.dueAmount,
        method,
        closeOrder: true,
      });
      toast.success('Order paid, invoice issued & table released!');
      setPayOrderModal(null);
      loadAll();
    } catch (err) { toast.error(err.userMessage); }
  };

  // Settings Save
  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch(`/hotels/${slug}/profile`, settingsForm);
      setHotel(data.hotel);
      refreshHotel(data.hotel);
      toast.success('Hotel settings & branding saved!');
    } catch (err) { toast.error(err.userMessage); }
  };

  const lk = dash?.liveKpis || {};
  const sum = dash?.summary || {};

  return (
    <div className="min-h-screen bg-cream-100 flex">
      <SeoHead title={`${hotel?.name || 'Hotel'} Admin — Mejwani`} noIndex />

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-charcoal-900 text-cream-100 flex flex-col transition-transform lg:static lg:translate-x-0 ${mobileNav ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-charcoal-800">
          <BrandLogo dark size="sm" />
          <button onClick={() => setMobileNav(false)} className="lg:hidden"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-4 py-3 border-b border-charcoal-800/70">
          <p className="font-serif text-sm font-bold text-white truncate">{hotel?.name || slug}</p>
          <p className="font-mono text-[10px] text-saffron-300 truncate">/hotel/{slug}</p>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => { setTab(item.id); setMobileNav(false); }}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                tab === item.id ? 'bg-saffron-600 text-white shadow-glow' : 'text-cream-200/80 hover:bg-charcoal-800 hover:text-white'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="border-t border-charcoal-800 p-3 space-y-2">
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <Link to={`/hotel/${slug}/waiter`} className="flex items-center justify-center gap-1 rounded-lg bg-charcoal-800 py-1.5 font-semibold hover:bg-charcoal-700"><Smartphone className="h-3 w-3" /> Waiter</Link>
            <Link to={`/hotel/${slug}/kds`} className="flex items-center justify-center gap-1 rounded-lg bg-charcoal-800 py-1.5 font-semibold hover:bg-charcoal-700"><ChefHat className="h-3 w-3" /> KDS</Link>
          </div>
          {user?.role === 'super_admin' && (
            <Link to="/super-admin" className="block text-center rounded-lg bg-saffron-600/20 text-saffron-300 py-1.5 text-[11px] font-bold hover:bg-saffron-600/30">
              ← Back to Super Admin
            </Link>
          )}
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-charcoal-700 py-1.5 text-xs font-semibold hover:bg-charcoal-800"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-cream-300 bg-white/85 backdrop-blur px-4 py-3 sm:px-8 no-print">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileNav(true)} className="lg:hidden rounded-lg p-2 hover:bg-cream-200"><Menu className="h-5 w-5" /></button>
            <div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold">{NAV_ITEMS.find((n) => n.id === tab)?.label}</h1>
              <p className="text-[11px] text-charcoal-700/70">Signed in as {user?.name} ({user?.role?.replace('_', ' ')})</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(tab === 'overview' || tab === 'reports') && (
              <select className="input-field !w-auto !py-2 text-xs font-semibold" value={period} onChange={(e) => setPeriod(e.target.value)}>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
              </select>
            )}
            <button onClick={loadAll} className="btn-outline !px-3 !py-2"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard title="Today’s Sales" value={formatMoney(lk.todaySales || 0, sym)} subtitle={`${lk.todayOrders || 0} orders today`} icon={IndianRupee} accent="saffron" />
                <KpiCard title="Live Orders" value={lk.liveOrders || 0} subtitle={`${lk.openWaiterCalls || 0} waiter alerts pending`} icon={ShoppingBag} accent="sky" />
                <KpiCard title="Table Occupancy" value={`${lk.occupiedTables || 0}/${lk.totalTables || 0}`} subtitle={`${lk.freeTables || 0} tables free`} icon={Table2} accent="sage" />
                <KpiCard title="Avg Prep Time" value={`${sum.avgPrepMinutes || 16} min`} subtitle={`Period rev: ${formatMoney(sum.totalRevenue || 0, sym)}`} icon={Clock} accent="amber" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 card-surface p-6">
                  <h3 className="font-serif text-lg font-bold mb-1">Sales Trend</h3>
                  <p className="text-xs text-charcoal-700/70 mb-4">{dash?.dateRange?.label}</p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dash?.salesTrend || []}>
                        <defs>
                          <linearGradient id="hRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#EA580C" stopOpacity={0.32} />
                            <stop offset="95%" stopColor="#EA580C" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5DAC8" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => [formatMoney(v, sym), 'Revenue']} />
                        <Area type="monotone" dataKey="revenue" stroke="#EA580C" strokeWidth={2.5} fill="url(#hRev)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-4 card-surface p-6">
                  <h3 className="font-serif text-lg font-bold mb-4">Popular Dishes</h3>
                  <div className="space-y-3">
                    {(dash?.popularDishes || []).slice(0, 5).map((d, idx) => (
                      <div key={d.name} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-bold text-saffron-600 w-4">{idx + 1}</span>
                          <FoodTypeDot type={d.foodType} />
                          <span className="truncate font-semibold">{d.name}</span>
                        </div>
                        <span className="shrink-0 font-mono text-charcoal-700">{d.quantity}×</span>
                      </div>
                    ))}
                    {(!dash?.popularDishes?.length) && <p className="text-xs text-charcoal-700/60">Orders will populate top dishes here.</p>}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card-surface p-6">
                  <h3 className="font-serif text-lg font-bold mb-4">Category-wise Revenue</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dash?.categoryRevenue || []} layout="vertical">
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis dataKey="category" type="category" width={115} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => [formatMoney(v, sym), 'Revenue']} />
                        <Bar dataKey="revenue" fill="#1C1917" radius={[0, 8, 8, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-surface p-6">
                  <h3 className="font-serif text-lg font-bold mb-4">Payment Breakdown</h3>
                  <div className="h-56 flex items-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={dash?.paymentBreakdown || []} dataKey="total" nameKey="method" innerRadius={50} outerRadius={80} paddingAngle={4}>
                          {(dash?.paymentBreakdown || []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v) => formatMoney(v, sym)} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2 text-xs min-w-[120px]">
                      {(dash?.paymentBreakdown || []).map((p, i) => (
                        <div key={p.method} className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                          <span className="uppercase font-semibold">{p.method}</span>
                          <span className="ml-auto font-mono">{formatMoney(p.total, sym)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* LIVE ORDERS */}
          {tab === 'orders' && (
            <div className="card-surface overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream-50 text-left text-[11px] uppercase tracking-wider text-charcoal-700/70">
                  <tr>
                    <th className="px-5 py-3">Order & Table</th>
                    <th className="px-5 py-3">Items</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3 text-right">Total</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {orders.map((o) => (
                    <tr key={o._id} className="hover:bg-cream-50/60">
                      <td className="px-5 py-3">
                        <p className="font-bold">Table {o.tableNumber} <span className="font-mono text-xs text-charcoal-700/60">· {o.orderNumber}</span></p>
                        <p className="text-[11px] text-charcoal-700/70">{o.customerName} · {formatTimeAgo(o.createdAt)}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-charcoal-700 max-w-xs truncate">
                        {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                      <td className="px-5 py-3">
                        <span className={`text-[11px] font-bold uppercase ${o.paymentStatus === 'paid' ? 'text-sage-700' : 'text-saffron-600'}`}>
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-bold">{formatMoney(o.grandTotal, sym)}</td>
                      <td className="px-5 py-3 text-right whitespace-nowrap space-x-1.5">
                        {o.status === 'new' && <button onClick={() => updateOrderStatus(o._id, 'accepted')} className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-700">Accept</button>}
                        {o.status === 'ready' && <button onClick={() => updateOrderStatus(o._id, 'served')} className="rounded-lg bg-sage-100 px-2.5 py-1 text-xs font-bold text-sage-800">Served</button>}
                        {o.dueAmount > 0 && o.status !== 'cancelled' && (
                          <button onClick={() => { setPayOrderModal(o); setShowVerbalPicker(false); setVerbalSearch(''); }} className="rounded-lg bg-charcoal-900 px-2.5 py-1 text-xs font-bold text-white">Bill / Collect</button>
                        )}
                        {!['closed', 'cancelled', 'paid'].includes(o.status) && (
                          <button onClick={() => updateOrderStatus(o._id, 'cancelled')} className="rounded-lg bg-red-50 px-2 py-1 text-xs font-bold text-red-600">Cancel</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* MENU CRUD */}
          {tab === 'menu' && (
            <div className="space-y-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <span key={c._id} className="rounded-full bg-white border border-cream-300 px-3.5 py-1.5 text-xs font-semibold">{c.name}</span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setCatModal(true)} className="btn-outline !py-2 !text-xs">+ Category</button>
                  <button
                    onClick={() => {
                      setEditingItem(null);
                      setItemForm({ categoryId: categories[0]?._id || '', name: '', description: '', price: '', imageUrl: '', foodType: 'veg', spiceLevel: 'medium', prepTimeMinutes: 15, isAvailable: true, isSpecial: false, isBestSeller: false });
                      setItemModal(true);
                    }}
                    className="btn-primary !py-2 !text-xs"
                  >
                    <Plus className="h-4 w-4" /> Add Dish
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {menuItems.map((m) => (
                  <div key={m._id} className={`card-surface overflow-hidden flex flex-col ${!m.isAvailable ? 'opacity-65' : ''}`}>
                    <div className="relative h-36 bg-cream-200">
                      {m.imageUrl && <img src={m.imageUrl} alt={m.name} className="h-full w-full object-cover" />}
                      <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                        {m.isSpecial && <span className="special-ribbon"><Award className="h-2.5 w-2.5" /> Special</span>}
                        {m.isBestSeller && <span className="bestseller-pill"><Flame className="h-2.5 w-2.5" /> Bestseller</span>}
                      </div>
                      <span className="absolute top-2 right-2 rounded-full bg-charcoal-900/80 px-2 py-0.5 font-mono text-[10px] font-bold text-white">{m.prepTimeMinutes}m</span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm flex items-center gap-1.5"><FoodTypeDot type={m.foodType} /> {m.name}</p>
                        <p className="text-[11px] text-charcoal-700/70 line-clamp-2 mt-0.5">{m.description}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <button
                            onClick={() => toggleItemFlag(m, 'isSpecial', "Chef's Special")}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition ${
                              m.isSpecial ? 'bg-amber-500 text-white border-amber-500' : 'bg-cream-50 text-charcoal-700 border-cream-300 hover:border-amber-400'
                            }`}
                          >
                            <Award className="h-3 w-3" /> Special
                          </button>
                          <button
                            onClick={() => toggleItemFlag(m, 'isBestSeller', 'Bestseller')}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition ${
                              m.isBestSeller ? 'bg-orange-600 text-white border-orange-600' : 'bg-cream-50 text-charcoal-700 border-cream-300 hover:border-orange-400'
                            }`}
                          >
                            <Flame className="h-3 w-3" /> Bestseller
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-cream-100">
                        <span className="font-mono font-bold text-sm">{formatMoney(m.price, sym)}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => toggleItemAvailability(m)}
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${m.isAvailable ? 'bg-sage-100 text-sage-800' : 'bg-red-100 text-red-700'}`}
                          >
                            {m.isAvailable ? 'Available' : 'Sold Out'}
                          </button>
                          <button
                            onClick={() => {
                              setEditingItem(m);
                              setItemForm({
                                categoryId: m.categoryId?._id || m.categoryId,
                                name: m.name, description: m.description, price: m.price,
                                imageUrl: m.imageUrl, foodType: m.foodType, spiceLevel: m.spiceLevel,
                                prepTimeMinutes: m.prepTimeMinutes, isAvailable: m.isAvailable, isSpecial: Boolean(m.isSpecial), isBestSeller: Boolean(m.isBestSeller),
                              });
                              setItemModal(true);
                            }}
                            className="p-1.5 rounded-lg hover:bg-cream-200"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => deleteMenuItem(m)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TABLES & QR */}
          {tab === 'tables' && (
            <div className="space-y-5">
              <div className="card-surface p-5 flex flex-wrap items-center justify-between gap-4 no-print">
                <div>
                  <h3 className="font-serif text-xl font-bold">{tables.length} Tables with Unique QR Codes</h3>
                  <p className="text-xs text-charcoal-700/70">Each QR code is uniquely locked to {hotel?.name} & its table number. Print and stick onto table tents.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => { setBulkForm({ targetTotal: Math.max(tables.length + 4, 15), section: 'Main Hall', capacity: 4 }); setBulkModal(true); }}
                    className="btn-outline !py-2 !text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Set Table Count
                  </button>
                  <button onClick={() => setTableModal(true)} className="btn-outline !py-2 !text-xs">
                    + Single Table
                  </button>
                  <button
                    onClick={async () => { await loadQrSheet(); setPrintAllOpen(true); }}
                    className="btn-primary !py-2 !text-xs"
                  >
                    <Printer className="h-4 w-4" /> Print All QR Codes
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {(qrSheet.length === tables.length && qrSheet.length > 0 ? qrSheet : tables).map((t) => {
                  const meta = TABLE_STATUS_META[t.status] || TABLE_STATUS_META.available;
                  return (
                    <div key={t._id} className={`rounded-2xl border-2 p-4 flex flex-col gap-3 ${meta.card}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-serif text-xl font-bold">Table {t.tableNumber}</h4>
                          <p className="text-xs text-charcoal-700/75">{t.section} · {t.capacity} seats</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>{meta.label}</span>
                      </div>

                      {/* Inline live scannable QR preview */}
                      <div className="rounded-xl bg-white border border-cream-200 p-3 flex flex-col items-center">
                        {t.qrDataUrl ? (
                          <img src={t.qrDataUrl} alt={`Table ${t.tableNumber} QR Code`} className="h-36 w-36" />
                        ) : (
                          <div className="h-36 w-36 flex items-center justify-center text-xs text-charcoal-700/50">
                            <QrCode className="h-10 w-10 animate-pulse text-saffron-400" />
                          </div>
                        )}
                        <p className="mt-1 font-mono text-[9px] text-charcoal-700/60 truncate max-w-full">
                          /table/{t.qrToken?.slice(0, 12)}…
                        </p>
                      </div>

                      <div className="flex gap-1.5 no-print">
                        <button onClick={() => openQr(t)} className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-charcoal-900 py-2 text-xs font-bold text-white hover:bg-saffron-600 transition">
                          <Printer className="h-3.5 w-3.5" /> Print
                        </button>
                        {t.qrDataUrl && (
                          <a
                            href={t.qrDataUrl}
                            download={`${slug}-table-${t.tableNumber}-qr.png`}
                            className="rounded-xl border border-cream-300 bg-white px-2.5 py-2 hover:bg-cream-50"
                            title="Download PNG"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                        )}
                        <Link to={`/hotel/${slug}/table/${t.qrToken}`} target="_blank" className="rounded-xl border border-cream-300 bg-white px-2.5 py-2 hover:bg-cream-50" title="Open Customer QR Menu">
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        {!t.activeOrderId && (
                          <button onClick={() => deleteTable(t)} className="rounded-xl border border-red-200 bg-red-50 px-2.5 py-2 text-red-600 hover:bg-red-100" title="Delete Table">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAFF */}
          {tab === 'staff' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setStaffModal(true)} className="btn-primary !py-2 !text-xs"><Plus className="h-4 w-4" /> Add Staff Member</button>
              </div>
              <div className="card-surface overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-cream-50 text-left text-[11px] uppercase tracking-wider text-charcoal-700/70">
                    <tr>
                      <th className="px-5 py-3">Employee</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Phone</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-100">
                    {staff.map((s) => (
                      <tr key={s._id}>
                        <td className="px-5 py-3"><p className="font-semibold">{s.name}</p><p className="text-xs text-charcoal-700/70">{s.email}</p></td>
                        <td className="px-5 py-3"><span className="rounded-full bg-cream-200 px-2.5 py-0.5 text-[11px] font-bold capitalize">{s.role.replace('_', ' ')}</span></td>
                        <td className="px-5 py-3 font-mono text-xs">{s.phone || '—'}</td>
                        <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${s.isActive ? 'bg-sage-100 text-sage-800' : 'bg-red-100 text-red-700'}`}>{s.isActive ? 'Active' : 'Inactive'}</span></td>
                        <td className="px-5 py-3 text-right">
                          <button onClick={() => toggleStaff(s)} className="text-xs font-bold text-saffron-600 hover:underline">{s.isActive ? 'Deactivate' : 'Activate'}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INVOICES */}
          {tab === 'invoices' && (
            <div className="space-y-4">
              <div className="card-surface p-4 flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="label-text">From Date</label>
                    <input type="date" className="input-field !py-2 text-xs" value={invFrom} onChange={(e) => setInvFrom(e.target.value)} />
                  </div>
                  <div>
                    <label className="label-text">To Date</label>
                    <input type="date" className="input-field !py-2 text-xs" value={invTo} onChange={(e) => setInvTo(e.target.value)} />
                  </div>
                  <button onClick={applyInvoiceDateFilter} className="btn-outline !py-2 !text-xs">Apply Filter</button>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => exportInvoices('pdf')} className="btn-dark !py-2 !text-xs"><Download className="h-3.5 w-3.5" /> Export PDF</button>
                  <button onClick={() => exportInvoices('excel')} className="btn-primary !py-2 !text-xs"><Download className="h-3.5 w-3.5" /> Export Excel</button>
                </div>
              </div>

              <div className="card-surface overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-cream-50 text-left text-[11px] uppercase tracking-wider text-charcoal-700/70">
                    <tr>
                      <th className="px-5 py-3">Invoice #</th>
                      <th className="px-5 py-3">Table / Customer</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3 text-right">Tax</th>
                      <th className="px-5 py-3 text-right">Total</th>
                      <th className="px-5 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-100">
                    {invoices.map((inv) => (
                      <tr key={inv._id}>
                        <td className="px-5 py-3 font-mono text-xs font-bold">{inv.invoiceNumber}</td>
                        <td className="px-5 py-3 text-xs">Table {inv.tableNumber} · {inv.customerName}</td>
                        <td className="px-5 py-3 text-xs text-charcoal-700/75">{new Date(inv.issuedAt).toLocaleString('en-IN')}</td>
                        <td className="px-5 py-3 text-right font-mono text-xs">{formatMoney(inv.totalTaxAmount, sym)}</td>
                        <td className="px-5 py-3 text-right font-mono font-bold">{formatMoney(inv.grandTotal, sym)}</td>
                        <td className="px-5 py-3 text-right">
                          <button onClick={() => setViewInvoice(inv)} className="text-xs font-bold text-saffron-600 hover:underline">View / Print</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {invoices.length === 0 && <EmptyState icon={Receipt} title="No invoices found" description="Adjust your date range or complete orders to generate invoices." />}
              </div>
            </div>
          )}

          {/* REPORTS & TAX */}
          {tab === 'reports' && (
            <div className="space-y-5">
              <div className="card-surface p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif text-xl font-bold">GST, Sales & Category Reports</h3>
                  <p className="text-xs text-charcoal-700/70">Period: {dash?.dateRange?.label} · Ready for accounting & filing</p>
                </div>
                <div className="flex gap-2.5">
                  <button onClick={() => exportReport('pdf')} className="btn-dark !py-2.5 !text-xs"><Download className="h-4 w-4" /> Export PDF</button>
                  <button onClick={() => exportReport('excel')} className="btn-primary !py-2.5 !text-xs"><Download className="h-4 w-4" /> Export Excel</button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard title="Gross Revenue" value={formatMoney(sum.totalRevenue || 0, sym)} icon={IndianRupee} accent="saffron" />
                <KpiCard title="CGST Collected" value={formatMoney(sum.totalCgst || 0, sym)} icon={Receipt} accent="sage" />
                <KpiCard title="SGST Collected" value={formatMoney(sum.totalSgst || 0, sym)} icon={Receipt} accent="sage" />
                <KpiCard title="Service Charge" value={formatMoney(sum.totalServiceCharge || 0, sym)} icon={CreditCard} accent="purple" />
              </div>

              <div className="card-surface p-6">
                <h4 className="font-serif text-lg font-bold mb-3">Staff Activity Summary</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(dash?.staffActivity || []).map((s) => (
                    <div key={`${s.name}-${s.role}`} className="rounded-xl border border-cream-200 bg-cream-50 p-3.5 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-sm">{s.name}</p>
                        <p className="text-[11px] capitalize text-charcoal-700/70">{s.role?.replace('_', ' ')}</p>
                      </div>
                      <span className="font-mono text-sm font-bold text-saffron-700">{s.actions} ops</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {tab === 'settings' && settingsForm && (
            <form onSubmit={saveSettings} className="card-surface p-6 space-y-6 max-w-4xl">
              <div className="border-b border-cream-200 pb-4">
                <h3 className="font-display text-xl font-extrabold flex items-center gap-2">
                  <Palette className="h-5 w-5 text-saffron-600" /> Brand Color Palette & 3D Theme
                </h3>
                <p className="text-xs text-charcoal-700/75 mt-1">
                  Customize how your public Hotel Landing Page (`/hotel/{slug}`) and QR Table Menu look to diners.
                </p>
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {THEME_PALETTES.map((pal) => {
                    const active = (settingsForm.settings?.themePalette || 'saffron') === pal.id;
                    return (
                      <button
                        type="button"
                        key={pal.id}
                        onClick={() =>
                          setSettingsForm({
                            ...settingsForm,
                            settings: { ...settingsForm.settings, themePalette: pal.id, accentColor: pal.primary },
                          })
                        }
                        className={`rounded-2xl border-2 p-2 text-left transition ${
                          active ? 'border-charcoal-900 bg-white shadow-3d -translate-y-0.5' : 'border-cream-200 bg-cream-50 hover:border-cream-300'
                        }`}
                      >
                        <div style={{ background: pal.swatch }} className="h-11 w-full rounded-xl" />
                        <p className="mt-1.5 text-[11px] font-extrabold leading-tight">{pal.name}</p>
                        <p className="text-[9px] text-charcoal-700/65 truncate">{pal.vibe}</p>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-5">
                  <label className="flex items-center gap-2.5 text-xs font-bold">
                    Custom Brand Hex:
                    <input
                      type="color"
                      value={settingsForm.settings?.accentColor || '#EA580C'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, accentColor: e.target.value } })}
                      className="h-9 w-12 rounded-lg border border-cream-300 cursor-pointer"
                    />
                    <span className="font-mono text-xs">{settingsForm.settings?.accentColor || '#EA580C'}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">Menu Surface:</span>
                    {[
                      { id: 'cream', label: 'Warm Cream' },
                      { id: 'light', label: 'Crisp White' },
                      { id: 'dark', label: 'Obsidian Dark' },
                    ].map((sm) => (
                      <button
                        type="button"
                        key={sm.id}
                        onClick={() => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, surfaceMode: sm.id } })}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                          (settingsForm.settings?.surfaceMode || 'cream') === sm.id
                            ? 'bg-charcoal-900 text-white border-charcoal-900'
                            : 'bg-white border-cream-300'
                        }`}
                      >
                        {sm.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <h3 className="font-display text-xl font-extrabold border-b border-cream-200 pb-3">Hotel Profile, Tax & Payment Configuration</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="label-text">Hotel Name</label><input className="input-field" value={settingsForm.name || ''} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} /></div>
                <div><label className="label-text">Tagline</label><input className="input-field" value={settingsForm.tagline || ''} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} /></div>
                <div><label className="label-text">Contact Phone</label><input className="input-field" value={settingsForm.phone || ''} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} /></div>
                <div><label className="label-text">GST Number</label><input className="input-field font-mono text-xs" value={settingsForm.gstNumber || ''} onChange={(e) => setSettingsForm({ ...settingsForm, gstNumber: e.target.value })} /></div>
                <div><label className="label-text">FSSAI License</label><input className="input-field font-mono text-xs" value={settingsForm.fssaiNumber || ''} onChange={(e) => setSettingsForm({ ...settingsForm, fssaiNumber: e.target.value })} /></div>
                <div><label className="label-text">Operating Hours</label><input className="input-field" value={settingsForm.settings?.operatingHours || ''} onChange={(e) => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, operatingHours: e.target.value } })} /></div>
                <div><label className="label-text">Total GST Rate (%)</label><input type="number" step="0.5" className="input-field font-mono" value={settingsForm.settings?.taxRate ?? 5} onChange={(e) => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, taxRate: Number(e.target.value) } })} /></div>
                <div><label className="label-text">Service Charge (%)</label><input type="number" step="0.5" className="input-field font-mono" value={settingsForm.settings?.serviceChargeRate ?? 0} onChange={(e) => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, serviceChargeRate: Number(e.target.value) } })} /></div>
                <div><label className="label-text">UPI ID (Displayed to Guests)</label><input className="input-field font-mono text-xs" value={settingsForm.settings?.upiId || ''} onChange={(e) => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, upiId: e.target.value } })} /></div>
                <div><label className="label-text">Invoice Prefix</label><input className="input-field font-mono text-xs" value={settingsForm.settings?.invoicePrefix || 'INV'} onChange={(e) => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, invoicePrefix: e.target.value } })} /></div>
                <div className="sm:col-span-2"><label className="label-text">Cover Image URL</label><input className="input-field text-xs" value={settingsForm.coverImageUrl || ''} onChange={(e) => setSettingsForm({ ...settingsForm, coverImageUrl: e.target.value })} /></div>
                <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={Boolean(settingsForm.settings?.allowSplitBill)} onChange={(e) => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, allowSplitBill: e.target.checked } })} />
                    Allow Split Bills
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input type="checkbox" checked={Boolean(settingsForm.settings?.autoAcceptOrders)} onChange={(e) => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, autoAcceptOrders: e.target.checked } })} />
                    Auto-Accept QR Orders
                  </label>
                </div>
              </div>
              {/* Tax Master & Receipt Format */}
              <div className="border-t border-cream-200 pt-5 space-y-4">
                <div>
                  <h4 className="font-display text-lg font-extrabold">Default Invoice Printer Format</h4>
                  <p className="text-xs text-charcoal-700/75">Choose the receipt size that matches your hotel’s printer machine.</p>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: 'thermal_58', title: '58mm Thermal POS', desc: 'Compact handheld Bluetooth receipt' },
                      { id: 'thermal_80', title: '80mm Thermal POS', desc: 'Standard restaurant counter printer' },
                      { id: 'a4', title: 'A4 Tax Invoice', desc: 'Full-page formal GST invoice' },
                    ].map((pf) => (
                      <button
                        type="button"
                        key={pf.id}
                        onClick={() => setSettingsForm({ ...settingsForm, settings: { ...settingsForm.settings, invoiceFormat: pf.id } })}
                        className={`rounded-2xl border-2 p-3.5 text-left transition ${
                          (settingsForm.settings?.invoiceFormat || 'thermal_80') === pf.id
                            ? 'border-[#7C2D12] bg-amber-50 shadow-soft'
                            : 'border-cream-200 bg-white hover:border-cream-300'
                        }`}
                      >
                        <p className="font-display text-xs font-extrabold">{pf.title}</p>
                        <p className="text-[11px] text-charcoal-700/70 mt-0.5">{pf.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <h4 className="font-display text-lg font-extrabold">Tax Master (Auto-Calculated on Every Bill)</h4>
                  <p className="text-xs text-charcoal-700/75">Add custom taxes like GST 5%, GST 18%, Cess, or Packaging Tax. Active taxes auto-calculate on all orders and invoices.</p>

                  <div className="mt-3 space-y-2">
                    {(settingsForm.settings?.taxMaster || []).map((tx, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-200 bg-cream-50 px-4 py-2.5 text-xs">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={tx.isActive !== false}
                            onChange={(e) => updateTaxRow(idx, { isActive: e.target.checked })}
                            title="Enable/Disable tax"
                          />
                          <span className="font-bold text-charcoal-900">{tx.name}</span>
                          <span className="font-mono font-bold text-saffron-700">{tx.rate}%</span>
                          <label className="flex items-center gap-1 text-[11px] text-charcoal-700">
                            <input
                              type="checkbox"
                              checked={Boolean(tx.splitCgstSgst)}
                              onChange={(e) => updateTaxRow(idx, { splitCgstSgst: e.target.checked })}
                            />
                            Split CGST/SGST
                          </label>
                        </div>
                        <button type="button" onClick={() => removeTaxRow(idx)} className="text-red-600 font-bold hover:underline">Remove</button>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      className="input-field !w-44 !py-2 text-xs"
                      placeholder="Tax name (e.g. GST 18%)"
                      value={newTax.name}
                      onChange={(e) => setNewTax({ ...newTax, name: e.target.value })}
                    />
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      className="input-field !w-24 !py-2 font-mono text-xs"
                      placeholder="Rate %"
                      value={newTax.rate}
                      onChange={(e) => setNewTax({ ...newTax, rate: e.target.value })}
                    />
                    <label className="flex items-center gap-1.5 text-xs font-semibold">
                      <input type="checkbox" checked={newTax.splitCgstSgst} onChange={(e) => setNewTax({ ...newTax, splitCgstSgst: e.target.checked })} />
                      Split CGST/SGST
                    </label>
                    <button type="button" onClick={addTaxRow} className="btn-outline !py-2 !px-4 !text-xs">+ Add Tax</button>
                  </div>
                </div>
              </div>

              <button type="submit" className="btn-primary">Save Hotel Settings</button>
            </form>
          )}

          {/* AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="card-surface overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-cream-50 text-left uppercase tracking-wider text-charcoal-700/70">
                  <tr>
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-5 py-3">Actor</th>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {logs.map((l) => (
                    <tr key={l._id}>
                      <td className="px-5 py-3 font-mono whitespace-nowrap">{new Date(l.createdAt).toLocaleString('en-IN')}</td>
                      <td className="px-5 py-3 font-semibold">{l.actorName} ({l.actorRole})</td>
                      <td className="px-5 py-3"><span className="rounded bg-cream-200 px-2 py-0.5 font-mono font-bold text-[10px]">{l.action}</span></td>
                      <td className="px-5 py-3">{l.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <Modal open={catModal} onClose={() => setCatModal(false)} title="New Menu Category">
        <form onSubmit={saveCategory} className="space-y-4">
          <div><label className="label-text">Category Name *</label><input required className="input-field" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="Wood-Fired Pizzas" /></div>
          <div><label className="label-text">Description</label><input className="input-field" value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} /></div>
          <button type="submit" className="btn-primary w-full">Create Category</button>
        </form>
      </Modal>

      <Modal open={itemModal} onClose={() => setItemModal(false)} title={editingItem ? 'Edit Dish' : 'Add New Dish'}>
        <form onSubmit={saveMenuItem} className="grid grid-cols-2 gap-3.5">
          <div className="col-span-2"><label className="label-text">Category *</label><select required className="input-field" value={itemForm.categoryId} onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}>{categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
          <div className="col-span-2"><label className="label-text">Dish Name *</label><input required className="input-field" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} /></div>
          <div><label className="label-text">Price ({sym}) *</label><input required type="number" min={0} className="input-field font-mono" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} /></div>
          <div><label className="label-text">Prep Time (min)</label><input type="number" min={1} className="input-field font-mono" value={itemForm.prepTimeMinutes} onChange={(e) => setItemForm({ ...itemForm, prepTimeMinutes: e.target.value })} /></div>
          <div><label className="label-text">Food Type</label><select className="input-field" value={itemForm.foodType} onChange={(e) => setItemForm({ ...itemForm, foodType: e.target.value })}><option value="veg">Vegetarian</option><option value="non_veg">Non-Veg</option><option value="vegan">Vegan</option><option value="egg">Egg</option></select></div>
          <div><label className="label-text">Spice Level</label><select className="input-field" value={itemForm.spiceLevel} onChange={(e) => setItemForm({ ...itemForm, spiceLevel: e.target.value })}><option value="mild">Mild</option><option value="medium">Medium</option><option value="hot">Hot</option></select></div>
          <div className="col-span-2"><label className="label-text">Image URL</label><input className="input-field text-xs" placeholder="https://..." value={itemForm.imageUrl} onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })} /></div>
          <div className="col-span-2"><label className="label-text">Description</label><textarea rows={2} className="input-field" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} /></div>
          <div className="col-span-2 flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={itemForm.isAvailable} onChange={(e) => setItemForm({ ...itemForm, isAvailable: e.target.checked })} /> Available</label>
            <label className="flex items-center gap-2 text-xs font-semibold text-amber-700"><input type="checkbox" checked={itemForm.isSpecial} onChange={(e) => setItemForm({ ...itemForm, isSpecial: e.target.checked })} /> Chef’s Special</label>
            <label className="flex items-center gap-2 text-xs font-semibold text-orange-700"><input type="checkbox" checked={itemForm.isBestSeller} onChange={(e) => setItemForm({ ...itemForm, isBestSeller: e.target.checked })} /> Bestseller</label>
          </div>
          <button type="submit" className="col-span-2 btn-primary">{editingItem ? 'Save Changes' : 'Add Dish to Menu'}</button>
        </form>
      </Modal>

      <Modal open={tableModal} onClose={() => setTableModal(false)} title="Add Table & Generate QR">
        <form onSubmit={createTable} className="space-y-4">
          <div><label className="label-text">Table Number *</label><input required className="input-field" placeholder="13" value={tableForm.tableNumber} onChange={(e) => setTableForm({ ...tableForm, tableNumber: e.target.value })} /></div>
          <div><label className="label-text">Section</label><input className="input-field" placeholder="Rooftop / Main Hall" value={tableForm.section} onChange={(e) => setTableForm({ ...tableForm, section: e.target.value })} /></div>
          <div><label className="label-text">Seating Capacity</label><input type="number" min={1} max={30} className="input-field" value={tableForm.capacity} onChange={(e) => setTableForm({ ...tableForm, capacity: e.target.value })} /></div>
          <button type="submit" className="btn-primary w-full">Create Table & Unique QR</button>
        </form>
      </Modal>

      <Modal open={bulkModal} onClose={() => setBulkModal(false)} title="Set Total Table Count" subtitle="Automatically creates any missing tables & unique QR codes up to your chosen count.">
        <form onSubmit={handleBulkGenerate} className="space-y-4">
          <div>
            <label className="label-text">Total Tables Desired *</label>
            <input required type="number" min={1} max={200} className="input-field font-mono" value={bulkForm.targetTotal} onChange={(e) => setBulkForm({ ...bulkForm, targetTotal: e.target.value })} />
            <p className="mt-1 text-[11px] text-charcoal-700/70">Existing tables and QR codes stay intact; new ones are auto-generated.</p>
          </div>
          <div>
            <label className="label-text">Default Section for New Tables</label>
            <input className="input-field" placeholder="Main Hall / Rooftop / Garden" value={bulkForm.section} onChange={(e) => setBulkForm({ ...bulkForm, section: e.target.value })} />
          </div>
          <div>
            <label className="label-text">Seating Capacity</label>
            <input type="number" min={1} max={30} className="input-field" value={bulkForm.capacity} onChange={(e) => setBulkForm({ ...bulkForm, capacity: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary w-full">Generate Tables & Unique QR Codes</button>
        </form>
      </Modal>

      {/* Full-Page Printable Table Tent QR Sheet */}
      {printAllOpen && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto p-6 sm:p-8">
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-300 pb-4 mb-6 no-print">
              <div>
                <h2 className="font-serif text-2xl font-bold text-charcoal-900">{hotel?.name} — Printable Table QR Sheet</h2>
                <p className="text-xs text-charcoal-700">{qrSheet.length} unique table QR tents ready to print, laminate & stick on tables.</p>
              </div>
              <div className="flex gap-2.5">
                <button onClick={() => window.print()} className="btn-primary"><Printer className="h-4 w-4" /> Print Sheet / Save PDF</button>
                <button onClick={() => setPrintAllOpen(false)} className="btn-outline"><X className="h-4 w-4" /> Close</button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
              {qrSheet.map((t) => (
                <div key={t._id} className="break-inside-avoid rounded-3xl border-[3px] border-charcoal-900 bg-white p-5 text-center">
                  <p className="font-serif text-lg font-bold text-charcoal-900 leading-tight">{hotel?.name}</p>
                  <p className="mt-1 inline-block rounded-full bg-saffron-600 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-white">
                    Table {t.tableNumber} · {t.section}
                  </p>
                  <img src={t.qrDataUrl} alt={`Table ${t.tableNumber} QR`} className="mx-auto my-3 h-44 w-44" />
                  <p className="text-xs font-bold text-charcoal-900">Scan to View Menu, Order & Pay</p>
                  <p className="mt-0.5 text-[10px] text-charcoal-700/70">No app download needed</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal open={!!qrModal} onClose={() => setQrModal(null)} title={`Table ${qrModal?.table?.tableNumber || ''} QR Code`} subtitle="Print and place this table tent for contactless ordering.">
        {qrModal && (
          <div className="text-center space-y-4">
            <div className="inline-block rounded-3xl border-4 border-charcoal-900 bg-white p-5">
              <p className="font-serif text-lg font-bold">{hotel?.name}</p>
              <p className="text-xs font-bold uppercase tracking-widest text-saffron-600 mt-0.5">Table {qrModal.table.tableNumber} · {qrModal.table.section}</p>
              <img src={qrModal.qrDataUrl} alt="Table QR Code" className="mx-auto my-3 h-52 w-52" />
              <p className="text-[11px] font-semibold text-charcoal-700">Scan to View Menu, Order & Pay</p>
            </div>
            <p className="font-mono text-[10px] break-all text-charcoal-700/70">{qrModal.qrUrl}</p>
            <div className="flex gap-2.5 justify-center no-print">
              <a href={qrModal.qrDataUrl} download={`${slug}-table-${qrModal.table.tableNumber}-qr.png`} className="btn-primary"><Download className="h-4 w-4" /> Download PNG</a>
              <button onClick={() => window.print()} className="btn-outline"><Printer className="h-4 w-4" /> Print</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={staffModal} onClose={() => setStaffModal(false)} title="Add Employee Account">
        <form onSubmit={createStaff} className="space-y-3.5">
          <div><label className="label-text">Full Name *</label><input required className="input-field" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} /></div>
          <div><label className="label-text">Email *</label><input required type="email" className="input-field" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} /></div>
          <div><label className="label-text">Phone</label><input className="input-field" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} /></div>
          <div><label className="label-text">Role *</label><select className="input-field" value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}><option value="manager">Manager</option><option value="waiter">Waiter</option><option value="kitchen">Kitchen Staff (KDS)</option><option value="hotel_admin">Hotel Admin</option></select></div>
          <div><label className="label-text">Temporary Password *</label><input required minLength={6} type="password" className="input-field" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} /></div>
          <button type="submit" className="btn-primary w-full">Create Account</button>
        </form>
      </Modal>

      <Modal open={!!viewInvoice} onClose={() => setViewInvoice(null)} title="Print / View Invoice" maxWidth="max-w-xl">
        <InvoiceReceipt invoice={viewInvoice} defaultFormat={hotel?.settings?.invoiceFormat} />
      </Modal>

      <Modal open={!!payOrderModal} onClose={() => setPayOrderModal(null)} title={`Billing — Table ${payOrderModal?.tableNumber || ''}`} subtitle={payOrderModal?.orderNumber} maxWidth="max-w-lg">
        {payOrderModal && (
          <div className="space-y-4">
            {/* Existing Order Items */}
            <div className="rounded-2xl border border-cream-200 bg-cream-50 p-3.5 max-h-40 overflow-y-auto space-y-1.5 text-xs">
              {payOrderModal.items?.filter((i) => i.status !== 'cancelled').map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span className="font-semibold">{it.quantity}× {it.name}</span>
                  <span className="font-mono font-bold">{formatMoney(it.totalPrice, sym)}</span>
                </div>
              ))}
            </div>

            {/* Add Verbal Items Directly During Billing */}
            <div>
              <button
                type="button"
                onClick={() => setShowVerbalPicker(!showVerbalPicker)}
                className="w-full rounded-xl border-2 border-dashed border-amber-400 bg-amber-50 py-2 text-xs font-extrabold text-[#9A3412] hover:bg-amber-100 transition"
              >
                {showVerbalPicker ? 'Hide Verbal Item Picker' : '+ Add Verbally Ordered Item Before Billing'}
              </button>

              {showVerbalPicker && (
                <div className="mt-2.5 space-y-2">
                  <input
                    className="input-field !py-2 text-xs"
                    placeholder="Search dish ordered verbally (water, roti, papad...)"
                    value={verbalSearch}
                    onChange={(e) => setVerbalSearch(e.target.value)}
                  />
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {menuItems
                      .filter((m) => m.isAvailable && m.name.toLowerCase().includes(verbalSearch.toLowerCase()))
                      .map((m) => (
                        <div key={m._id} className="flex items-center justify-between rounded-xl border border-cream-200 bg-white px-3 py-1.5 text-xs">
                          <span className="font-semibold truncate pr-2">{m.name}</span>
                          <button
                            type="button"
                            disabled={addingVerbal}
                            onClick={() => addVerbalItemToOrder(m)}
                            className="shrink-0 rounded-lg bg-saffron-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-saffron-700"
                          >
                            + Add ({formatMoney(m.price, sym)})
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Totals with Dynamic Tax Breakdown */}
            <div className="rounded-xl bg-white border border-cream-200 p-3.5 space-y-1 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">{formatMoney(payOrderModal.subtotal, sym)}</span></div>
              {(payOrderModal.taxesBreakdown || []).length > 0 ? (
                payOrderModal.taxesBreakdown.map((t, i) => (
                  <div key={i} className="flex justify-between text-charcoal-700/80"><span>{t.name} ({t.rate}%)</span><span className="font-mono">{formatMoney(t.amount, sym)}</span></div>
                ))
              ) : (
                <div className="flex justify-between text-charcoal-700/80"><span>Total Tax ({payOrderModal.taxRate}%)</span><span className="font-mono">{formatMoney(payOrderModal.totalTaxAmount, sym)}</span></div>
              )}
              <div className="flex justify-between border-t border-cream-200 pt-2 text-base font-extrabold">
                <span>Amount Due</span>
                <span className="font-mono text-saffron-700">{formatMoney(payOrderModal.dueAmount, sym)}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => settleOrder(payOrderModal, 'upi')} className="btn-primary !px-2">UPI</button>
              <button onClick={() => settleOrder(payOrderModal, 'card')} className="btn-dark !px-2">Card</button>
              <button onClick={() => settleOrder(payOrderModal, 'cash')} className="btn-outline !px-2">Cash</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
