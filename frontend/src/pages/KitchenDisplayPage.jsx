import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ChefHat, Clock, Flame, CheckCircle2, Volume2, VolumeX, RefreshCw,
  LogOut, AlertTriangle, LayoutDashboard,
} from 'lucide-react';
import { api } from '../lib/api';
import { getSocket, playChime } from '../lib/socket';
import { formatElapsedMMSS } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { FoodTypeDot, EmptyState } from '../components/SharedUI';
import { SeoHead } from '../components/SeoHead';

export default function KitchenDisplayPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | new | preparing | ready
  const [soundOn, setSoundOn] = useState(true);
  const [nowMs, setNowMs] = useState(Date.now());

  // Tick every second for live dish & ticket preparation timers!
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const { data } = await api.get(`/hotels/${slug}/orders?scope=kitchen`);
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(err.userMessage || 'Failed to load kitchen queue');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  // Live Socket.IO updates
  useEffect(() => {
    if (!token) return;
    const socket = getSocket();
    socket.emit('join:staff', { token, hotelSlug: slug });

    const onNewOrder = (order) => {
      if (soundOn) playChime('order');
      toast.info(`New ticket: Table ${order.tableNumber} (${order.orderNumber})`);
      loadOrders();
    };
    const onOrderUpdated = () => loadOrders();

    socket.on('order:new', onNewOrder);
    socket.on('order:updated', onOrderUpdated);
    return () => {
      socket.off('order:new', onNewOrder);
      socket.off('order:updated', onOrderUpdated);
    };
  }, [token, slug, soundOn, loadOrders]);

  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.patch(`/hotels/${slug}/orders/${orderId}/status`, { status });
      toast.success(`Ticket moved to ${status.toUpperCase()}`);
      loadOrders();
    } catch (err) {
      toast.error(err.userMessage || 'Could not update ticket');
    }
  };

  const togglePriority = async (order) => {
    const next = order.priority === 'rush' ? 'normal' : order.priority === 'high' ? 'rush' : 'high';
    try {
      await api.patch(`/hotels/${slug}/orders/${order._id}/status`, { priority: next });
      loadOrders();
    } catch (err) {
      toast.error(err.userMessage);
    }
  };

  const updateItemStatus = async (orderId, itemId, nextStatus) => {
    try {
      await api.patch(`/hotels/${slug}/orders/${orderId}/items/${itemId}/status`, { status: nextStatus });
      loadOrders();
    } catch (err) {
      toast.error(err.userMessage);
    }
  };

  const sortedOrders = [...orders]
    .filter((o) => {
      if (filter === 'new') return ['new', 'accepted'].includes(o.status);
      if (filter === 'preparing') return o.status === 'preparing';
      if (filter === 'ready') return o.status === 'ready';
      return true;
    })
    .sort((a, b) => {
      const rank = { rush: 0, high: 1, normal: 2 };
      if ((rank[a.priority] ?? 2) !== (rank[b.priority] ?? 2)) return (rank[a.priority] ?? 2) - (rank[b.priority] ?? 2);
      return new Date(a.createdAt) - new Date(b.createdAt);
    });

  const counts = {
    all: orders.length,
    new: orders.filter((o) => ['new', 'accepted'].includes(o.status)).length,
    preparing: orders.filter((o) => o.status === 'preparing').length,
    ready: orders.filter((o) => o.status === 'ready').length,
  };

  return (
    <div className="min-h-screen bg-charcoal-950 text-cream-50 flex flex-col">
      <SeoHead title="Kitchen Display System (KDS) — Mejwani" noIndex />

      {/* Top High-Contrast Shift Bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-800 bg-charcoal-900 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-saffron-600 text-white">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-serif text-lg sm:text-xl font-bold leading-none">Kitchen Display</h1>
            <p className="mt-0.5 text-[11px] text-saffron-300 font-semibold capitalize">{slug?.replace(/-/g, ' ')} · {user?.name}</p>
          </div>
        </div>

        {/* Queue Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Tickets', cls: 'bg-charcoal-800' },
            { id: 'new', label: 'Incoming', cls: 'bg-saffron-600/20 text-saffron-300' },
            { id: 'preparing', label: 'Cooking', cls: 'bg-amber-500/20 text-amber-300' },
            { id: 'ready', label: 'Ready', cls: 'bg-emerald-500/20 text-emerald-300' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition ${
                filter === f.id ? 'border-saffron-500 bg-saffron-600 text-white' : `border-charcoal-700 ${f.cls}`
              }`}
            >
              {f.label} <span className="font-mono">({counts[f.id]})</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundOn(!soundOn)}
            className="rounded-xl border border-charcoal-700 bg-charcoal-800 p-2 text-cream-100 hover:bg-charcoal-700"
            title={soundOn ? 'Mute chimes' : 'Enable chimes'}
          >
            {soundOn ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-cream-200/50" />}
          </button>
          <button onClick={loadOrders} className="rounded-xl border border-charcoal-700 bg-charcoal-800 p-2 hover:bg-charcoal-700" title="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {['super_admin', 'hotel_admin', 'manager'].includes(user?.role) && (
            <Link to={`/hotel/${slug}/admin`} className="rounded-xl border border-charcoal-700 bg-charcoal-800 px-3 py-2 text-xs font-semibold hover:bg-charcoal-700 hidden sm:inline-flex items-center gap-1.5">
              <LayoutDashboard className="h-3.5 w-3.5" /> Admin
            </Link>
          )}
          <button onClick={() => { logout(); navigate('/login'); }} className="rounded-xl border border-charcoal-700 bg-charcoal-800 p-2 hover:bg-red-900/50" title="Sign out">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Tickets Board */}
      <main className="flex-1 p-4 sm:p-6">
        {sortedOrders.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-dashed border-charcoal-700 bg-charcoal-900/50 py-20 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
            <h2 className="mt-3 font-serif text-2xl font-bold">Kitchen Queue is Clear!</h2>
            <p className="mt-1 text-sm text-cream-200/65">New QR & waiter orders will pop up automatically with sound alerts.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sortedOrders.map((order) => {
              const elapsedMin = Math.floor((nowMs - new Date(order.createdAt).getTime()) / 60000);
              const isLate = elapsedMin >= (order.estimatedPrepMinutes || 18);
              const isRush = order.priority === 'rush';
              const isHigh = order.priority === 'high';

              const headerCls =
                order.status === 'ready'
                  ? 'bg-emerald-700'
                  : isRush
                  ? 'bg-red-700'
                  : order.status === 'preparing'
                  ? 'bg-amber-600'
                  : 'bg-saffron-600';

              return (
                <div key={order._id} className="flex flex-col rounded-2xl border border-charcoal-700 bg-charcoal-900 overflow-hidden shadow-elevated">
                  {/* Ticket Header */}
                  <div className={`${headerCls} px-4 py-3 flex items-center justify-between`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-xl font-bold">T-{order.tableNumber}</span>
                        {isRush && <span className="inline-flex items-center gap-0.5 rounded bg-white/25 px-1.5 py-0.5 text-[10px] font-bold uppercase"><Flame className="h-3 w-3" /> Rush</span>}
                        {isHigh && !isRush && <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase">High</span>}
                      </div>
                      <p className="font-mono text-[10px] text-white/85">{order.orderNumber} · {order.source.toUpperCase()}</p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-sm font-bold ${isLate ? 'bg-black/40 text-amber-200' : 'bg-black/25 text-white'}`}>
                        <Clock className="h-3.5 w-3.5" />
                        {formatElapsedMMSS(order.createdAt, nowMs)}
                      </span>
                      <p className="text-[10px] text-white/80 mt-0.5">ETA {order.estimatedPrepMinutes}m</p>
                    </div>
                  </div>

                  {/* Ticket Body: Individual Dish Items + Timers */}
                  <div className="flex-1 p-3.5 space-y-2">
                    {order.notes && (
                      <div className="flex items-start gap-2 rounded-xl bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-[11px] text-amber-200">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>{order.notes}</span>
                      </div>
                    )}

                    {order.items.filter((i) => i.status !== 'cancelled').map((it) => {
                      const nextItemStatus =
                        it.status === 'new' || it.status === 'accepted'
                          ? 'preparing'
                          : it.status === 'preparing'
                          ? 'ready'
                          : it.status === 'ready'
                          ? 'served'
                          : it.status;
                      const itemBadge =
                        it.status === 'ready'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : it.status === 'preparing'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : it.status === 'served'
                          ? 'bg-charcoal-800 text-cream-200/40 border-charcoal-700 line-through'
                          : 'bg-charcoal-800 text-cream-100 border-charcoal-700';

                      return (
                        <button
                          key={it._id}
                          onClick={() => nextItemStatus !== it.status && updateItemStatus(order._id, it._id, nextItemStatus)}
                          className={`w-full rounded-xl border p-2.5 text-left transition hover:border-saffron-400 ${itemBadge}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2">
                              <span className="font-mono text-sm font-bold text-saffron-300">{it.quantity}×</span>
                              <div>
                                <p className="text-sm font-bold flex items-center gap-1.5">
                                  <FoodTypeDot type={it.foodType} /> {it.name}
                                </p>
                                {it.variant?.name && <p className="text-[11px] opacity-80">{it.variant.name}</p>}
                                {it.addOns?.length > 0 && <p className="text-[11px] opacity-75">+ {it.addOns.map((a) => a.name).join(', ')}</p>}
                                {it.specialInstructions && <p className="text-[11px] text-amber-300 italic mt-0.5">“{it.specialInstructions}”</p>}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-[10px] font-bold uppercase">{it.status}</span>
                              {it.prepStartedAt && it.status === 'preparing' && (
                                <p className="font-mono text-[10px] text-amber-300">{formatElapsedMMSS(it.prepStartedAt, nowMs)}</p>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Ticket Actions */}
                  <div className="border-t border-charcoal-800 p-3 flex items-center gap-2">
                    <button
                      onClick={() => togglePriority(order)}
                      className="rounded-xl border border-charcoal-700 px-2.5 py-2 text-[11px] font-bold text-cream-200 hover:bg-charcoal-800"
                      title="Cycle priority"
                    >
                      <Flame className={`h-4 w-4 ${isRush ? 'text-red-400' : isHigh ? 'text-amber-400' : 'text-cream-200/40'}`} />
                    </button>

                    {order.status === 'new' && (
                      <button onClick={() => updateOrderStatus(order._id, 'accepted')} className="flex-1 rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-500">
                        Accept Ticket
                      </button>
                    )}
                    {order.status === 'accepted' && (
                      <button onClick={() => updateOrderStatus(order._id, 'preparing')} className="flex-1 rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white hover:bg-amber-500">
                        Start Preparing
                      </button>
                    )}
                    {order.status === 'preparing' && (
                      <button onClick={() => updateOrderStatus(order._id, 'ready')} className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500">
                        Mark All Ready
                      </button>
                    )}
                    {order.status === 'ready' && (
                      <button onClick={() => updateOrderStatus(order._id, 'served')} className="flex-1 rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white hover:bg-teal-500">
                        Complete / Handed Off
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
