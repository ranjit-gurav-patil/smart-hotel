import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Table2, ClipboardList, BellRing, LogOut, RefreshCw, Plus, CheckCircle2,
  CreditCard, ChefHat, LayoutDashboard, Banknote, Smartphone, Search,
} from 'lucide-react';
import { api } from '../lib/api';
import { getSocket, playChime } from '../lib/socket';
import { formatMoney, formatTimeAgo, TABLE_STATUS_META } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, Modal, FoodTypeDot, EmptyState } from '../components/SharedUI';
import { SeoHead } from '../components/SeoHead';

export default function WaiterPortalPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, hotel, token, logout } = useAuth();
  const [tab, setTab] = useState('orders'); // orders | tables | calls
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [calls, setCalls] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add items modal
  const [addModalTable, setAddModalTable] = useState(null);
  const [menuSearch, setMenuSearch] = useState('');
  const [draftItems, setDraftItems] = useState([]);

  // Payment modal
  const [payOrder, setPayOrder] = useState(null);
  const [payMethod, setPayMethod] = useState('cash');
  const [payAmount, setPayAmount] = useState('');

  const sym = hotel?.settings?.currencySymbol || '₹';

  const loadAll = useCallback(async () => {
    try {
      const [oRes, tRes, cRes, mRes] = await Promise.all([
        api.get(`/hotels/${slug}/orders?scope=live`),
        api.get(`/hotels/${slug}/tables`),
        api.get(`/hotels/${slug}/waiter-calls`),
        api.get(`/hotels/${slug}/menu-items?available=true`),
      ]);
      setOrders(oRes.data.orders || []);
      setTables(tRes.data.tables || []);
      setCalls(cRes.data.calls || []);
      setMenuItems(mRes.data.items || []);
    } catch (err) {
      toast.error(err.userMessage || 'Failed to sync floor data');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (!token) return;
    const socket = getSocket();
    socket.emit('join:staff', { token, hotelSlug: slug });
    const onNewOrder = (o) => { playChime('order'); toast.info(`New order at Table ${o.tableNumber}`); loadAll(); };
    const onUpdate = () => loadAll();
    const onCall = (c) => { playChime('call'); toast.warning(`Table ${c.tableNumber} called waiter: ${c.type}`); loadAll(); };
    socket.on('order:new', onNewOrder);
    socket.on('order:updated', onUpdate);
    socket.on('table:updated', onUpdate);
    socket.on('waiter:call', onCall);
    socket.on('waiter:call_updated', onUpdate);
    return () => {
      socket.off('order:new', onNewOrder);
      socket.off('order:updated', onUpdate);
      socket.off('table:updated', onUpdate);
      socket.off('waiter:call', onCall);
      socket.off('waiter:call_updated', onUpdate);
    };
  }, [token, slug, loadAll]);

  const setOrderStatus = async (orderId, status) => {
    try {
      await api.patch(`/hotels/${slug}/orders/${orderId}/status`, { status });
      toast.success(`Order marked ${status.replace('_', ' ')}`);
      loadAll();
    } catch (err) {
      toast.error(err.userMessage);
    }
  };

  const resolveCall = async (callId, status = 'resolved') => {
    try {
      await api.patch(`/hotels/${slug}/waiter-calls/${callId}`, { status });
      toast.success(status === 'resolved' ? 'Request completed' : 'Acknowledged');
      loadAll();
    } catch (err) {
      toast.error(err.userMessage);
    }
  };

  const submitAddItems = async () => {
    if (!addModalTable || !draftItems.length) return;
    try {
      await api.post(`/hotels/${slug}/orders`, {
        tableId: addModalTable._id,
        items: draftItems.map((d) => ({ menuItemId: d._id, quantity: d.qty })),
      });
      toast.success(`Sent items for Table ${addModalTable.tableNumber}!`);
      setAddModalTable(null);
      setDraftItems([]);
      loadAll();
    } catch (err) {
      toast.error(err.userMessage);
    }
  };

  const collectPayment = async () => {
    if (!payOrder) return;
    try {
      await api.post(`/hotels/${slug}/orders/${payOrder._id}/payments`, {
        amount: Number(payAmount) || payOrder.dueAmount,
        method: payMethod,
        closeOrder: true,
      });
      toast.success('Payment collected & table released!');
      setPayOrder(null);
      setPayAmount('');
      loadAll();
    } catch (err) {
      toast.error(err.userMessage);
    }
  };

  const addDraftDish = (item) => {
    setDraftItems((prev) => {
      const idx = prev.findIndex((p) => p._id === item._id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const pendingCallsCount = calls.filter((c) => c.status === 'pending').length;

  return (
    <div className="min-h-screen bg-cream-100 pb-24">
      <SeoHead title="Waiter Companion — Mejwani" noIndex />

      {/* Mobile-first Header */}
      <header className="sticky top-0 z-30 bg-charcoal-900 text-cream-50 px-4 py-3.5 shadow-soft">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <p className="font-serif text-lg font-bold leading-none">Waiter Console</p>
            <p className="mt-0.5 text-[11px] text-saffron-300 capitalize">{slug?.replace(/-/g, ' ')} · {user?.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadAll} className="rounded-xl bg-charcoal-800 p-2"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
            <Link to={`/hotel/${slug}/kds`} className="hidden sm:inline-flex rounded-xl bg-charcoal-800 px-3 py-2 text-xs font-semibold items-center gap-1"><ChefHat className="h-3.5 w-3.5" /> KDS</Link>
            {['super_admin', 'hotel_admin', 'manager'].includes(user?.role) && (
              <Link to={`/hotel/${slug}/admin`} className="hidden sm:inline-flex rounded-xl bg-charcoal-800 px-3 py-2 text-xs font-semibold items-center gap-1"><LayoutDashboard className="h-3.5 w-3.5" /> Admin</Link>
            )}
            <button onClick={() => { logout(); navigate('/login'); }} className="rounded-xl bg-charcoal-800 p-2"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-4 space-y-4">
        {/* Live Orders */}
        {tab === 'orders' && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <EmptyState icon={ClipboardList} title="No live orders right now" description="Tap Tables to take a new order or wait for guests to scan QR." />
            ) : (
              orders.map((order) => (
                <div key={order._id} className="card-surface p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-xl font-bold">Table {order.tableNumber}</span>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="text-[11px] font-mono text-charcoal-700/70">{order.orderNumber} · {order.customerName} · {formatTimeAgo(order.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-base font-bold">{formatMoney(order.grandTotal, sym)}</p>
                      <p className={`text-[10px] font-bold uppercase ${order.paymentStatus === 'paid' ? 'text-sage-700' : 'text-saffron-600'}`}>
                        {order.paymentStatus === 'paid' ? 'Paid' : `Due ${formatMoney(order.dueAmount, sym)}`}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-cream-50 p-3 space-y-1 text-xs">
                    {order.items.filter((i) => i.status !== 'cancelled').map((i, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{i.quantity}× {i.name}</span>
                        <span className="capitalize font-semibold text-charcoal-700/80">{i.status}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {order.status === 'new' && (
                      <button onClick={() => setOrderStatus(order._id, 'accepted')} className="btn-primary !py-2 !px-4 !text-xs flex-1">Accept Order</button>
                    )}
                    {order.status === 'ready' && (
                      <button onClick={() => setOrderStatus(order._id, 'served')} className="flex-1 rounded-full bg-sage-700 py-2 px-4 text-xs font-bold text-white hover:bg-sage-800">
                        Mark Served
                      </button>
                    )}
                    <button
                      onClick={() => {
                        const t = tables.find((x) => x._id === order.tableId);
                        if (t) { setAddModalTable(t); setDraftItems([]); }
                      }}
                      className="btn-outline !py-2 !px-3.5 !text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Items
                    </button>
                    {order.dueAmount > 0 && (
                      <button
                        onClick={() => { setPayOrder(order); setPayAmount(String(order.dueAmount)); }}
                        className="btn-dark !py-2 !px-3.5 !text-xs"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Settle Bill
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Floor & Tables Grid */}
        {tab === 'tables' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {tables.map((t) => {
              const meta = TABLE_STATUS_META[t.status] || TABLE_STATUS_META.available;
              return (
                <div key={t._id} className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 transition ${meta.card}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-serif text-xl font-bold">T-{t.tableNumber}</p>
                      <p className="text-[11px] text-charcoal-700/75">{t.section} · {t.capacity} seats</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>{meta.label}</span>
                  </div>
                  {t.activeOrderId && (
                    <p className="font-mono text-xs font-bold text-charcoal-900">
                      {formatMoney(t.activeOrderId.grandTotal, sym)} · <span className="capitalize">{t.activeOrderId.status}</span>
                    </p>
                  )}
                  <button
                    onClick={() => { setAddModalTable(t); setDraftItems([]); }}
                    className="w-full rounded-xl bg-charcoal-900 py-2 text-xs font-bold text-white hover:bg-saffron-600 transition"
                  >
                    {t.activeOrderId ? '+ Add Items' : '+ New Order'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Waiter Calls Inbox */}
        {tab === 'calls' && (
          <div className="space-y-3">
            {calls.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="All guest requests resolved!" description="Live table assistance alerts will appear here immediately." />
            ) : (
              calls.map((c) => (
                <div key={c._id} className={`card-surface p-4 flex items-center justify-between gap-3 ${c.status === 'pending' ? 'border-l-4 border-l-saffron-600' : ''}`}>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-serif text-lg font-bold">Table {c.tableNumber}</span>
                      <span className="rounded-full bg-saffron-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-saffron-700">{c.type}</span>
                    </div>
                    <p className="text-xs text-charcoal-700 mt-0.5">{c.message || `Guest requested ${c.type}`} · {formatTimeAgo(c.createdAt)}</p>
                  </div>
                  <button onClick={() => resolveCall(c._id, 'resolved')} className="btn-primary !py-2 !px-4 !text-xs shrink-0">
                    Done
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-cream-300 bg-white/95 backdrop-blur px-4 py-2">
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          {[
            { id: 'orders', label: 'Orders', icon: ClipboardList, count: orders.length },
            { id: 'tables', label: 'Tables', icon: Table2 },
            { id: 'calls', label: 'Alerts', icon: BellRing, count: pendingCallsCount },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() => setTab(b.id)}
              className={`relative flex flex-col items-center gap-1 rounded-2xl py-2 text-xs font-bold transition ${
                tab === b.id ? 'bg-saffron-50 text-saffron-700' : 'text-charcoal-700/70'
              }`}
            >
              <b.icon className="h-5 w-5" />
              <span>{b.label}</span>
              {b.count > 0 && (
                <span className="absolute top-1.5 right-6 rounded-full bg-saffron-600 px-1.5 text-[10px] font-bold text-white">{b.count}</span>
              )}
            </button>
          ))}
        </div>
      </nav>

      {/* Add Items Modal */}
      <Modal open={!!addModalTable} onClose={() => setAddModalTable(null)} title={`Table ${addModalTable?.tableNumber || ''} — Add Dishes`} maxWidth="max-w-xl">
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-charcoal-700/50" />
            <input className="input-field pl-10" placeholder="Search menu items..." value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)} />
          </div>
          <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
            {menuItems.filter((m) => m.name.toLowerCase().includes(menuSearch.toLowerCase())).map((m) => (
              <div key={m._id} className="flex items-center justify-between rounded-xl border border-cream-200 px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FoodTypeDot type={m.foodType} />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{m.name}</p>
                    <p className="font-mono text-[11px] text-charcoal-700/70">{formatMoney(m.price, sym)}</p>
                  </div>
                </div>
                <button onClick={() => addDraftDish(m)} className="rounded-full bg-saffron-600 px-3 py-1 text-[11px] font-bold text-white">+ Add</button>
              </div>
            ))}
          </div>
          {draftItems.length > 0 && (
            <div className="rounded-xl bg-cream-50 p-3 space-y-1 text-xs">
              {draftItems.map((d) => (
                <div key={d._id} className="flex justify-between">
                  <span className="font-semibold">{d.qty}× {d.name}</span>
                  <span className="font-mono">{formatMoney(d.qty * d.price, sym)}</span>
                </div>
              ))}
            </div>
          )}
          <button onClick={submitAddItems} disabled={!draftItems.length} className="btn-primary w-full">
            Send {draftItems.reduce((s, d) => s + d.qty, 0)} Item(s) to Kitchen
          </button>
        </div>
      </Modal>

      {/* Payment Settlement Modal */}
      <Modal open={!!payOrder} onClose={() => setPayOrder(null)} title={`Settle Table ${payOrder?.tableNumber || ''} Bill`}>
        {payOrder && (
          <div className="space-y-4">
            <div className="rounded-xl bg-cream-50 p-4 flex justify-between items-center">
              <span className="text-sm font-semibold">Balance Due</span>
              <span className="font-mono text-xl font-bold text-saffron-700">{formatMoney(payOrder.dueAmount, sym)}</span>
            </div>
            <div>
              <label className="label-text">Amount Collected ({sym})</label>
              <input type="number" className="input-field font-mono" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[{ id: 'cash', label: 'Cash', icon: Banknote }, { id: 'upi', label: 'UPI', icon: Smartphone }, { id: 'card', label: 'Card', icon: CreditCard }].map((m) => (
                <button key={m.id} onClick={() => setPayMethod(m.id)} className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-bold ${payMethod === m.id ? 'border-saffron-600 bg-saffron-50 text-saffron-700' : 'border-cream-300'}`}>
                  <m.icon className="h-4 w-4" />{m.label}
                </button>
              ))}
            </div>
            <button onClick={collectPayment} className="btn-primary w-full">Confirm Payment & Free Table</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
