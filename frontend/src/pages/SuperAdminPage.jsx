import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  LayoutDashboard, Building2, Users, Shield, Inbox, LogOut, Plus,
  Search, ExternalLink, PauseCircle, PlayCircle, IndianRupee,
  ShoppingBag, Table2, TrendingUp, Edit3, RefreshCw, Menu, X,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar,
} from 'recharts';
import { BrandLogo, KpiCard, Modal, EmptyState } from '../components/SharedUI';
import { SeoHead } from '../components/SeoHead';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatMoney, formatTimeAgo } from '../lib/format';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'hotels', label: 'Hotels & Tenants', icon: Building2 },
  { id: 'users', label: 'Global Users', icon: Users },
  { id: 'demos', label: 'Demo Requests', icon: Inbox },
  { id: 'audit', label: 'Audit Logs', icon: Shield },
];

const EMPTY_HOTEL = {
  name: '', slug: '', tagline: '', city: '', state: '', address: '',
  phone: '', email: '', gstNumber: '', fssaiNumber: '', logoUrl: '',
  plan: 'growth', status: 'active', initialTables: 8,
  adminName: '', adminEmail: '', adminPassword: '', adminPhone: '',
};

export default function SuperAdminPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [hotels, setHotels] = useState([]);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [demos, setDemos] = useState([]);
  const [search, setSearch] = useState('');
  const [hotelModal, setHotelModal] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);
  const [form, setForm] = useState(EMPTY_HOTEL);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, hRes, uRes, lRes, dRes] = await Promise.all([
        api.get('/super-admin/analytics'),
        api.get('/super-admin/hotels'),
        api.get('/super-admin/users'),
        api.get('/super-admin/audit-logs?limit=80'),
        api.get('/super-admin/demo-requests'),
      ]);
      setAnalytics(aRes.data);
      setHotels(hRes.data.hotels || []);
      setUsers(uRes.data.users || []);
      setLogs(lRes.data.logs || []);
      setDemos(dRes.data.requests || []);
    } catch (err) {
      toast.error(err.userMessage || 'Failed to load Super Admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleSaveHotel = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingHotel) {
        await api.patch(`/super-admin/hotels/${editingHotel._id}`, {
          name: form.name,
          slug: form.slug,
          tagline: form.tagline,
          city: form.city,
          state: form.state,
          address: form.address,
          phone: form.phone,
          email: form.email,
          gstNumber: form.gstNumber,
          fssaiNumber: form.fssaiNumber,
          logoUrl: form.logoUrl,
          status: form.status,
          subscription: { plan: form.plan },
        });
        toast.success('Hotel updated successfully!');
      } else {
        const res = await api.post('/super-admin/hotels', {
          ...form,
          initialTables: Number(form.initialTables) || 0,
        });
        toast.success(res.data.message || 'Hotel onboarded!');
      }
      setHotelModal(false);
      setEditingHotel(null);
      setForm(EMPTY_HOTEL);
      loadAll();
    } catch (err) {
      toast.error(err.userMessage || 'Could not save hotel');
    } finally {
      setSaving(false);
    }
  };

  const toggleHotelStatus = async (hotel) => {
    const next = hotel.status === 'suspended' ? 'active' : 'suspended';
    try {
      await api.patch(`/super-admin/hotels/${hotel._id}/status`, { status: next });
      toast.success(`${hotel.name} is now ${next}`);
      loadAll();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to update status');
    }
  };

  const openEditHotel = (h) => {
    setEditingHotel(h);
    setForm({
      name: h.name, slug: h.slug, tagline: h.tagline || '', city: h.city || '', state: h.state || '',
      address: h.address || '', phone: h.phone || '', email: h.email || '', gstNumber: h.gstNumber || '',
      fssaiNumber: h.fssaiNumber || '', logoUrl: h.logoUrl || '', plan: h.subscription?.plan || 'growth',
      status: h.status, initialTables: 0, adminName: '', adminEmail: '', adminPassword: '', adminPhone: '',
    });
    setHotelModal(true);
  };

  const toggleUser = async (u) => {
    try {
      await api.patch(`/super-admin/users/${u._id}/toggle`);
      toast.success('User status updated');
      loadAll();
    } catch (err) {
      toast.error(err.userMessage || 'Could not update user');
    }
  };

  const updateDemoStatus = async (id, status) => {
    try {
      await api.patch(`/super-admin/demo-requests/${id}`, { status });
      toast.success('Demo request updated');
      loadAll();
    } catch (err) {
      toast.error(err.userMessage);
    }
  };

  const filteredHotels = hotels.filter((h) =>
    `${h.name} ${h.slug} ${h.city} ${h.email}`.toLowerCase().includes(search.toLowerCase())
  );

  const kpis = analytics?.kpis || {};

  return (
    <div className="min-h-screen bg-cream-100 flex">
      <SeoHead title="Super Admin Portal — Mejwani" noIndex />

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-charcoal-900 text-cream-100 flex flex-col transition-transform lg:static lg:translate-x-0 ${mobileNav ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-charcoal-800">
          <BrandLogo dark size="sm" />
          <button onClick={() => setMobileNav(false)} className="lg:hidden text-cream-200"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-4 py-3">
          <span className="inline-block rounded-full bg-saffron-600/25 border border-saffron-500/40 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-saffron-300">
            SaaS Super Admin
          </span>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {NAV.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setTab(item.id); setMobileNav(false); }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active ? 'bg-saffron-600 text-white shadow-glow' : 'text-cream-200/80 hover:bg-charcoal-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3"><item.icon className="h-4 w-4" />{item.label}</span>
                {item.id === 'demos' && kpis.pendingDemos > 0 && (
                  <span className="rounded-full bg-white text-saffron-700 px-2 py-0.5 text-[10px] font-bold">{kpis.pendingDemos}</span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-charcoal-800 p-4">
          <p className="text-xs font-semibold truncate">{user?.name}</p>
          <p className="text-[11px] text-cream-200/60 truncate">{user?.email}</p>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-charcoal-700 py-2 text-xs font-semibold hover:bg-charcoal-800"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-cream-300 bg-white/85 backdrop-blur px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileNav(true)} className="lg:hidden rounded-lg p-2 hover:bg-cream-200">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-charcoal-900">
                {NAV.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-xs text-charcoal-700/70">Multi-tenant global hospitality control</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={loadAll} className="btn-outline !px-3 !py-2" title="Refresh">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => { setEditingHotel(null); setForm(EMPTY_HOTEL); setHotelModal(true); }}
              className="btn-primary !px-4 !py-2"
            >
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Onboard Hotel</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard title="Total Hotels" value={kpis.totalHotels ?? 0} subtitle={`${kpis.activeHotels ?? 0} active · ${kpis.suspendedHotels ?? 0} suspended`} icon={Building2} accent="saffron" />
                <KpiCard title="Platform Revenue" value={formatMoney(kpis.totalRevenue || 0)} subtitle={`MRR: ${formatMoney(kpis.mrr || 0)}/mo`} icon={IndianRupee} accent="sage" />
                <KpiCard title="Total Orders" value={kpis.totalOrders ?? 0} subtitle={`${kpis.activeOrders ?? 0} live orders right now`} icon={ShoppingBag} accent="sky" />
                <KpiCard title="Tables & Staff" value={kpis.totalTables ?? 0} subtitle={`${kpis.totalUsers ?? 0} staff accounts across tenants`} icon={Table2} accent="purple" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 card-surface p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-serif text-lg font-bold">30-Day Collected Revenue</h3>
                      <p className="text-xs text-charcoal-700/70">Aggregated across all active tenant hotels</p>
                    </div>
                    <TrendingUp className="h-5 w-5 text-sage-600" />
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics?.revenueTrend || []}>
                        <defs>
                          <linearGradient id="saRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#EA580C" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#EA580C" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5DAC8" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#57534E' }} tickFormatter={(v) => v.slice(5)} />
                        <YAxis tick={{ fontSize: 11, fill: '#57534E' }} />
                        <Tooltip formatter={(v) => [formatMoney(v), 'Revenue']} />
                        <Area type="monotone" dataKey="revenue" stroke="#EA580C" strokeWidth={2.5} fill="url(#saRev)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-4 card-surface p-6">
                  <h3 className="font-serif text-lg font-bold mb-1">Subscriptions by Plan</h3>
                  <p className="text-xs text-charcoal-700/70 mb-4">Active SaaS tier breakdown</p>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics?.hotelsByPlan || []}>
                        <XAxis dataKey="plan" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#1C1917" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 space-y-2 border-t border-cream-200 pt-3">
                    {(analytics?.hotelsByPlan || []).map((p) => (
                      <div key={p.plan} className="flex justify-between text-xs">
                        <span className="capitalize font-semibold">{p.plan} ({p.count})</span>
                        <span className="font-mono text-sage-700 font-bold">{formatMoney(p.mrr)}/mo</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Top Performing Hotels */}
              <div className="card-surface overflow-hidden">
                <div className="px-6 py-4 border-b border-cream-200">
                  <h3 className="font-serif text-lg font-bold">Top Performing Hotels</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-cream-50 text-left text-[11px] uppercase tracking-wider text-charcoal-700/70">
                      <tr>
                        <th className="px-6 py-3">Hotel</th>
                        <th className="px-6 py-3">City</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Orders</th>
                        <th className="px-6 py-3 text-right">Gross Value</th>
                        <th className="px-6 py-3 text-right">Quick Access</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-100">
                      {(analytics?.topHotels || []).map((h) => (
                        <tr key={h._id} className="hover:bg-cream-50/70">
                          <td className="px-6 py-3.5 font-semibold">{h.name} <span className="block font-mono text-[11px] text-charcoal-700/60">/hotel/{h.slug}</span></td>
                          <td className="px-6 py-3.5 text-charcoal-700">{h.city || '—'}</td>
                          <td className="px-6 py-3.5"><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${h.status === 'active' ? 'bg-sage-100 text-sage-800' : 'bg-red-100 text-red-700'}`}>{h.status}</span></td>
                          <td className="px-6 py-3.5 text-right font-mono">{h.orders}</td>
                          <td className="px-6 py-3.5 text-right font-mono font-bold">{formatMoney(h.revenue)}</td>
                          <td className="px-6 py-3.5 text-right">
                            <Link to={`/hotel/${h.slug}/admin`} className="text-xs font-bold text-saffron-600 hover:underline inline-flex items-center gap-1">
                              Open Admin <ExternalLink className="h-3 w-3" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* HOTELS CRUD */}
          {tab === 'hotels' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[240px] max-w-md">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-charcoal-700/50" />
                  <input className="input-field pl-10" placeholder="Search hotels by name, slug, or city..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredHotels.map((h) => (
                  <div key={h._id} className="card-surface overflow-hidden flex flex-col">
                    <div className="relative h-36 bg-charcoal-900">
                      {h.coverImageUrl && <img src={h.coverImageUrl} alt={h.name} className="h-full w-full object-cover opacity-70" />}
                      <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/90 to-transparent" />
                      <div className="absolute top-3 right-3 flex gap-2">
                        <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase text-charcoal-900">{h.subscription?.plan}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${h.status === 'active' ? 'bg-emerald-500 text-white' : h.status === 'suspended' ? 'bg-red-500 text-white' : 'bg-amber-400 text-charcoal-900'}`}>{h.status}</span>
                      </div>
                      <div className="absolute bottom-3 left-4 text-white">
                        <h3 className="font-serif text-xl font-bold">{h.name}</h3>
                        <p className="font-mono text-[11px] text-saffron-200">/hotel/{h.slug} · {h.city || 'India'}</p>
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="rounded-xl bg-cream-50 p-2"><p className="font-mono text-sm font-bold">{h.stats?.tableCount ?? 0}</p><p className="text-[10px] text-charcoal-700/70">Tables</p></div>
                        <div className="rounded-xl bg-cream-50 p-2"><p className="font-mono text-sm font-bold">{h.stats?.staffCount ?? 0}</p><p className="text-[10px] text-charcoal-700/70">Staff</p></div>
                        <div className="rounded-xl bg-cream-50 p-2"><p className="font-mono text-sm font-bold">{h.stats?.ordersCount ?? 0}</p><p className="text-[10px] text-charcoal-700/70">Orders</p></div>
                        <div className="rounded-xl bg-cream-50 p-2"><p className="font-mono text-xs font-bold text-sage-700">{formatMoney(h.stats?.revenue || 0)}</p><p className="text-[10px] text-charcoal-700/70">Sales</p></div>
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs">
                        <Link to={`/hotel/${h.slug}/admin`} className="rounded-lg bg-charcoal-900 px-3 py-1.5 font-semibold text-white hover:bg-charcoal-800">Admin</Link>
                        <Link to={`/hotel/${h.slug}/admin?tab=tables`} className="rounded-lg bg-saffron-600 px-3 py-1.5 font-semibold text-white hover:bg-saffron-700">Table QRs</Link>
                        <Link to={`/hotel/${h.slug}/waiter`} className="rounded-lg bg-cream-200 px-3 py-1.5 font-semibold hover:bg-cream-300">Waiter</Link>
                        <Link to={`/hotel/${h.slug}/kds`} className="rounded-lg bg-cream-200 px-3 py-1.5 font-semibold hover:bg-cream-300">KDS</Link>
                        <Link to={`/hotel/${h.slug}`} className="rounded-lg bg-saffron-50 px-3 py-1.5 font-semibold text-saffron-700 hover:bg-saffron-100">Public Menu</Link>
                      </div>

                      <div className="flex items-center justify-between border-t border-cream-200 pt-3">
                        <span className="text-[11px] text-charcoal-700/70">GST: {h.gstNumber || 'Not set'}</span>
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEditHotel(h)} className="inline-flex items-center gap-1 rounded-lg border border-cream-300 px-2.5 py-1 text-xs font-semibold hover:bg-cream-100">
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                          <button
                            onClick={() => toggleHotelStatus(h)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              h.status === 'suspended' ? 'bg-sage-100 text-sage-800' : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {h.status === 'suspended' ? <><PlayCircle className="h-3 w-3" /> Activate</> : <><PauseCircle className="h-3 w-3" /> Suspend</>}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {filteredHotels.length === 0 && <EmptyState icon={Building2} title="No hotels found" description="Try another search or onboard your first hotel tenant." />}
            </div>
          )}

          {/* GLOBAL USERS */}
          {tab === 'users' && (
            <div className="card-surface overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream-50 text-left text-[11px] uppercase tracking-wider text-charcoal-700/70">
                  <tr>
                    <th className="px-5 py-3">Name & Email</th>
                    <th className="px-5 py-3">Hotel Tenant</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="px-5 py-3"><p className="font-semibold">{u.name}</p><p className="text-xs text-charcoal-700/70">{u.email}</p></td>
                      <td className="px-5 py-3 text-xs">{u.tenantId?.name || '—'}</td>
                      <td className="px-5 py-3"><span className="rounded-full bg-cream-200 px-2.5 py-0.5 text-[11px] font-semibold capitalize">{u.role.replace('_', ' ')}</span></td>
                      <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${u.isActive ? 'bg-sage-100 text-sage-800' : 'bg-red-100 text-red-700'}`}>{u.isActive ? 'Active' : 'Disabled'}</span></td>
                      <td className="px-5 py-3 text-right">
                        <button onClick={() => toggleUser(u)} className="text-xs font-bold text-saffron-600 hover:underline">
                          {u.isActive ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* DEMO REQUESTS */}
          {tab === 'demos' && (
            <div className="space-y-3">
              {demos.map((d) => (
                <div key={d._id} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-charcoal-900">{d.hotelName}</h4>
                      <span className="rounded-full bg-saffron-100 text-saffron-700 px-2.5 py-0.5 text-[10px] font-bold uppercase">{d.status}</span>
                    </div>
                    <p className="text-xs text-charcoal-700 mt-0.5">{d.name} · <span className="font-mono">{d.phone}</span> · {d.email}</p>
                    <p className="text-xs text-charcoal-700/70">{d.city || '—'} · {d.tableCount} tables · {formatTimeAgo(d.createdAt)}</p>
                    {d.message && <p className="mt-2 text-xs italic text-charcoal-700">“{d.message}”</p>}
                  </div>
                  <select
                    value={d.status}
                    onChange={(e) => updateDemoStatus(d._id, e.target.value)}
                    className="input-field !w-auto text-xs font-semibold"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="converted">Converted</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              ))}
              {demos.length === 0 && <EmptyState icon={Inbox} title="No demo requests yet" description="Requests submitted from the landing page will appear here." />}
            </div>
          )}

          {/* AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="card-surface overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-cream-50 text-left uppercase tracking-wider text-charcoal-700/70">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-5 py-3">Actor</th>
                    <th className="px-5 py-3">Hotel</th>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {logs.map((l) => (
                    <tr key={l._id}>
                      <td className="px-5 py-3 whitespace-nowrap font-mono text-charcoal-700/70">{new Date(l.createdAt).toLocaleString('en-IN')}</td>
                      <td className="px-5 py-3 font-semibold">{l.actorName} <span className="block text-[10px] text-charcoal-700/60">{l.actorRole}</span></td>
                      <td className="px-5 py-3">{l.tenantId?.name || 'Global'}</td>
                      <td className="px-5 py-3"><span className="rounded bg-cream-200 px-2 py-0.5 font-mono text-[10px] font-bold">{l.action}</span></td>
                      <td className="px-5 py-3 text-charcoal-700">{l.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Onboard / Edit Hotel Modal */}
      <Modal
        open={hotelModal}
        onClose={() => setHotelModal(false)}
        title={editingHotel ? `Edit ${editingHotel.name}` : 'Onboard New Hotel Tenant'}
        subtitle="Unique URL slug and isolated tenant workspace are generated automatically."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveHotel} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Hotel Name *</label>
            <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Taj Courtyard" />
          </div>
          <div>
            <label className="label-text">Custom Slug (auto if blank)</label>
            <input className="input-field font-mono text-xs" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="taj-courtyard" />
          </div>
          <div>
            <label className="label-text">City</label>
            <input className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <label className="label-text">State</label>
            <input className="input-field" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Address</label>
            <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div>
            <label className="label-text">Contact Phone</label>
            <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label-text">GST Number</label>
            <input className="input-field font-mono text-xs" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
          </div>
          <div>
            <label className="label-text">Subscription Plan</label>
            <select className="input-field" value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}>
              <option value="starter">Starter (₹1,499/mo · 15 tables)</option>
              <option value="growth">Growth (₹2,999/mo · 50 tables)</option>
              <option value="enterprise">Enterprise (₹6,999/mo · 200 tables)</option>
            </select>
          </div>
          <div>
            <label className="label-text">Account Status</label>
            <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          {!editingHotel && (
            <>
              <div className="sm:col-span-2 border-t border-cream-200 pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-saffron-700">Initial Hotel Admin Credentials</p>
              </div>
              <div>
                <label className="label-text">Admin Name *</label>
                <input required className="input-field" value={form.adminName} onChange={(e) => setForm({ ...form, adminName: e.target.value })} />
              </div>
              <div>
                <label className="label-text">Admin Email *</label>
                <input required type="email" className="input-field" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} />
              </div>
              <div>
                <label className="label-text">Admin Password *</label>
                <input required minLength={6} type="password" className="input-field" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} />
              </div>
              <div>
                <label className="label-text">Table Count (Auto-generates QRs)</label>
                <input type="number" min={1} max={100} className="input-field font-mono" value={form.initialTables} onChange={(e) => setForm({ ...form, initialTables: e.target.value })} />
              </div>
            </>
          )}

          <div className="sm:col-span-2 flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setHotelModal(false)} className="btn-outline">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingHotel ? 'Save Changes' : 'Onboard Hotel'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
