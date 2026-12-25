export function formatMoney(amount, symbol = '₹') {
  const num = Number(amount) || 0;
  return `${symbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTimeAgo(dateInput) {
  if (!dateInput) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(dateInput).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatElapsedMMSS(dateInput, nowMs = Date.now()) {
  if (!dateInput) return '00:00';
  const diff = Math.max(0, Math.floor((nowMs - new Date(dateInput).getTime()) / 1000));
  const m = String(Math.floor(diff / 60)).padStart(2, '0');
  const s = String(diff % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export const ORDER_STATUS_META = {
  new: { label: 'New', color: 'bg-saffron-100 text-saffron-700 border-saffron-200', dot: 'bg-saffron-500' },
  accepted: { label: 'Accepted', color: 'bg-sky-100 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  preparing: { label: 'Preparing', color: 'bg-amber-100 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  ready: { label: 'Ready', color: 'bg-sage-100 text-sage-800 border-sage-200', dot: 'bg-sage-600' },
  served: { label: 'Served', color: 'bg-teal-100 text-teal-800 border-teal-200', dot: 'bg-teal-600' },
  payment_pending: { label: 'Bill Due', color: 'bg-purple-100 text-purple-800 border-purple-200', dot: 'bg-purple-500' },
  paid: { label: 'Paid', color: 'bg-emerald-100 text-emerald-800 border-emerald-200', dot: 'bg-emerald-600' },
  closed: { label: 'Closed', color: 'bg-stone-200 text-stone-700 border-stone-300', dot: 'bg-stone-500' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700 border-red-200', dot: 'bg-red-500' },
};

export const TABLE_STATUS_META = {
  available: { label: 'Free', card: 'bg-white border-sage-200 hover:border-sage-600', badge: 'bg-sage-100 text-sage-800' },
  occupied: { label: 'Occupied', card: 'bg-saffron-50 border-saffron-200 hover:border-saffron-500', badge: 'bg-saffron-100 text-saffron-700' },
  bill_requested: { label: 'Bill Due', card: 'bg-purple-50 border-purple-200 hover:border-purple-500', badge: 'bg-purple-100 text-purple-800' },
  reserved: { label: 'Reserved', card: 'bg-amber-50 border-amber-200 hover:border-amber-500', badge: 'bg-amber-100 text-amber-800' },
  cleaning: { label: 'Cleaning', card: 'bg-stone-100 border-stone-300', badge: 'bg-stone-200 text-stone-700' },
};

export const ORDER_LIFECYCLE = ['new', 'accepted', 'preparing', 'ready', 'served', 'payment_pending', 'paid', 'closed'];

export function generateIdemKey(prefix = 'req') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getHomePathForUser(user, hotel) {
  if (!user) return '/login';
  if (user.role === 'super_admin') return '/super-admin';
  const slug = hotel?.slug || 'royal-palace';
  if (user.role === 'waiter') return `/hotel/${slug}/waiter`;
  if (user.role === 'kitchen') return `/hotel/${slug}/kds`;
  return `/hotel/${slug}/admin`;
}
