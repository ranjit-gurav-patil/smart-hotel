import { useState } from 'react';
import { X, Printer } from 'lucide-react';
import { ORDER_STATUS_META, formatMoney } from '../lib/format';

export function BrandLogo({ dark = false, size = 'md', showMarathi = true }) {
  const iconCls = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  const textCls = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg className={`${iconCls} shrink-0 drop-shadow-md`} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="mjG" x1="12" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="52%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id="mjC" x1="20" y1="16" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={dark ? '#181512' : '#FFFDF8'} />
            <stop offset="100%" stopColor={dark ? '#2A231E' : '#FDE6C4'} />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="17" fill={dark ? '#FFF8EE' : '#5C1E12'} />
        <rect x="2" y="2" width="60" height="60" rx="15" stroke="url(#mjG)" strokeOpacity="0.55" strokeWidth="1.4" />
        <path d="M32 10 L36 15.5 L32 21 L28 15.5 Z" fill="url(#mjG)" />
        <path d="M14 42 C14 31 20.5 23 26.5 23 C29.5 23 31 26.5 32 30 C33 26.5 34.5 23 37.5 23 C43.5 23 50 31 50 42 Z" fill="url(#mjC)" />
        <path d="M25.5 42 L32 29 L38.5 42 Z" fill={dark ? '#FFF8EE' : '#5C1E12'} opacity="0.28" />
        <path d="M11 46 H53 C52 50 47.5 52.5 32 52.5 C16.5 52.5 12 50 11 46 Z" fill="url(#mjG)" />
      </svg>
      <span className="leading-none">
        <span className={`block font-display font-extrabold tracking-tight ${textCls} ${dark ? 'text-cream-50' : 'text-[#431407]'}`}>
          Mejwani<span className="text-saffron-500">.</span>
        </span>
        {showMarathi && size !== 'sm' && (
          <span className={`mt-0.5 block text-[10px] font-semibold tracking-wider ${dark ? 'text-amber-300/85' : 'text-saffron-700'}`}>
            मेजवानी · Smart Dining
          </span>
        )}
      </span>
    </span>
  );
}

export function FoodTypeDot({ type = 'veg' }) {
  const isNonVeg = type === 'non_veg';
  const isEgg = type === 'egg';
  const border = isNonVeg ? 'border-red-600' : isEgg ? 'border-amber-600' : 'border-sage-700';
  const fill = isNonVeg ? 'bg-red-600' : isEgg ? 'bg-amber-600' : 'bg-sage-700';
  return (
    <span
      title={type === 'non_veg' ? 'Non-Veg' : type === 'egg' ? 'Contains Egg' : type === 'vegan' ? 'Vegan' : 'Vegetarian'}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] ${border}`}
    >
      <span className={`h-2 w-2 rounded-full ${fill}`} />
    </span>
  );
}

export function StatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || { label: status, color: 'bg-stone-100 text-stone-700 border-stone-200', dot: 'bg-stone-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${meta.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function KpiCard({ title, value, subtitle, icon: Icon, accent = 'saffron', trend }) {
  const accents = {
    saffron: 'bg-saffron-50 text-saffron-600',
    sage: 'bg-sage-50 text-sage-700',
    charcoal: 'bg-charcoal-900 text-cream-50',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    purple: 'bg-purple-50 text-purple-700',
  };
  return (
    <div className="card-surface p-5 transition hover:shadow-elevated">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-700/70">{title}</p>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-charcoal-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-charcoal-700/70">{subtitle}</p>}
          {trend && <p className="mt-1.5 text-xs font-semibold text-sage-700">{trend}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${accents[accent] || accents.saffron}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-950/60 backdrop-blur-sm animate-fade-in">
      <div className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-3xl border border-cream-300 bg-white shadow-elevated overflow-hidden`}>
        <div className="flex items-start justify-between border-b border-cream-200 px-6 py-4">
          <div>
            <h3 className="font-serif text-xl font-bold text-charcoal-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-charcoal-700/70">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full p-1.5 text-charcoal-700 hover:bg-cream-200 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-cream-300 bg-cream-50/70 px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-600">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h4 className="font-serif text-lg font-bold text-charcoal-900">{title}</h4>
      {description && <p className="mt-1.5 max-w-sm text-sm text-charcoal-700/75">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function InvoiceReceipt({ invoice, defaultFormat, onPrint }) {
  const initialFmt = defaultFormat || invoice?.hotelSnapshot?.invoiceFormat || 'thermal_80';
  const [fmt, setFmt] = useState(initialFmt);
  if (!invoice) return null;
  const h = invoice.hotelSnapshot || {};
  const sym = h.currencySymbol || '₹';
  const isThermal = fmt === 'thermal_80' || fmt === 'thermal_58';
  const widthCls = fmt === 'thermal_58' ? 'max-w-[235px] text-[10px] p-3 font-mono' : fmt === 'thermal_80' ? 'max-w-[310px] text-[11px] p-4 font-mono' : 'w-full p-6';

  const taxLines = invoice.taxesBreakdown?.length
    ? invoice.taxesBreakdown
    : [
        ...(invoice.cgstAmount > 0 ? [{ name: 'CGST', rate: invoice.cgstRate, amount: invoice.cgstAmount }] : []),
        ...(invoice.sgstAmount > 0 ? [{ name: 'SGST', rate: invoice.sgstRate, amount: invoice.sgstAmount }] : []),
      ];

  return (
    <div className="space-y-3">
      {/* Printer Size Selector */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 no-print">
        {[
          { id: 'thermal_58', label: '58mm POS' },
          { id: 'thermal_80', label: '80mm POS' },
          { id: 'a4', label: 'A4 Tax Invoice' },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setFmt(opt.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-bold border transition ${
              fmt === opt.id ? 'bg-[#431407] text-white border-[#431407]' : 'bg-white border-cream-300 text-charcoal-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Print Receipt Surface */}
      <div className={`mx-auto rounded-2xl border border-cream-300 bg-white text-charcoal-900 shadow-soft ${widthCls}`}>
        {isThermal ? (
          <>
            <div className="text-center border-b border-dashed border-stone-400 pb-2">
              <p className="font-bold text-sm uppercase">{h.name}</p>
              <p className="opacity-80">{[h.address, h.city].filter(Boolean).join(', ')}</p>
              {h.phone && <p>Ph: {h.phone}</p>}
              {h.gstNumber && <p className="font-semibold">GSTIN: {h.gstNumber}</p>}
              {h.fssaiNumber && <p>FSSAI: {h.fssaiNumber}</p>}
            </div>
            <div className="border-b border-dashed border-stone-400 py-2 space-y-0.5">
              <div className="flex justify-between"><span>Bill:</span><span className="font-bold">{invoice.invoiceNumber}</span></div>
              <div className="flex justify-between"><span>Table:</span><span>T-{invoice.tableNumber}</span></div>
              <div className="flex justify-between"><span>Guest:</span><span>{invoice.customerName || 'Guest'}</span></div>
              <div className="flex justify-between"><span>Date:</span><span>{new Date(invoice.issuedAt).toLocaleString('en-IN')}</span></div>
            </div>
            <div className="border-b border-dashed border-stone-400 py-2 space-y-1">
              <div className="flex justify-between font-bold border-b border-dotted border-stone-300 pb-1">
                <span>Item</span><span>Qty  Amt</span>
              </div>
              {(invoice.itemsSnapshot || []).map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span className="truncate">{item.name}</span>
                  <span className="whitespace-nowrap">{item.quantity}  {Number(item.totalPrice).toFixed(0)}</span>
                </div>
              ))}
            </div>
            <div className="py-2 space-y-0.5 border-b border-dashed border-stone-400">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(invoice.subtotal, sym)}</span></div>
              {invoice.discountAmount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{formatMoney(invoice.discountAmount, sym)}</span></div>}
              {invoice.serviceChargeAmount > 0 && <div className="flex justify-between"><span>Svc ({invoice.serviceChargeRate}%)</span><span>{formatMoney(invoice.serviceChargeAmount, sym)}</span></div>}
              {taxLines.map((t, idx) => (
                <div key={idx} className="flex justify-between"><span>{t.name} ({t.rate}%)</span><span>{formatMoney(t.amount, sym)}</span></div>
              ))}
              {invoice.roundOff !== 0 && <div className="flex justify-between"><span>Round Off</span><span>{invoice.roundOff > 0 ? '+' : ''}{Number(invoice.roundOff).toFixed(2)}</span></div>}
              <div className="flex justify-between border-t border-stone-400 pt-1 text-sm font-bold">
                <span>TOTAL</span><span>{formatMoney(invoice.grandTotal, sym)}</span>
              </div>
              <div className="flex justify-between"><span>Paid</span><span>{formatMoney(invoice.paidAmount, sym)}</span></div>
            </div>
            <p className="pt-2 text-center opacity-80">{h.footerNote}</p>
            <p className="text-center font-bold uppercase pt-1">*** {invoice.paymentStatus} ***</p>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between border-b border-dashed border-cream-300 pb-4">
              <div>
                <h4 className="font-display text-xl font-bold">{h.name}</h4>
                <p className="text-xs text-charcoal-700/80">{[h.address, h.city, h.state].filter(Boolean).join(', ')}</p>
                {h.phone && <p className="text-xs text-charcoal-700/80">Tel: {h.phone}</p>}
                {h.gstNumber && <p className="mt-1 font-mono text-[11px] font-semibold">GSTIN: {h.gstNumber}</p>}
                {h.fssaiNumber && <p className="font-mono text-[11px] text-charcoal-700/70">FSSAI: {h.fssaiNumber}</p>}
              </div>
              <div className="text-right">
                <span className="rounded-full bg-sage-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-sage-800">{invoice.paymentStatus}</span>
                <p className="mt-2 font-mono text-xs font-semibold">{invoice.invoiceNumber}</p>
                <p className="text-[11px] text-charcoal-700/70">Order: {invoice.orderNumber}</p>
                <p className="text-[11px] text-charcoal-700/70">Table {invoice.tableNumber}</p>
                <p className="text-[11px] text-charcoal-700/70">{new Date(invoice.issuedAt).toLocaleString('en-IN')}</p>
              </div>
            </div>

            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="border-b border-cream-200 text-left text-[11px] uppercase tracking-wider text-charcoal-700/70">
                  <th className="py-2">Item</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100">
                {(invoice.itemsSnapshot || []).map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5">
                      <p className="font-medium">{item.name}{item.variantName ? ` (${item.variantName})` : ''}</p>
                      {item.addOns?.length > 0 && <p className="text-[11px] text-charcoal-700/60">+ {item.addOns.map((a) => a.name).join(', ')}</p>}
                    </td>
                    <td className="py-2.5 text-center font-mono text-xs">{item.quantity}</td>
                    <td className="py-2.5 text-right font-mono text-xs font-semibold">{formatMoney(item.totalPrice, sym)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-1.5 border-t border-dashed border-cream-300 pt-4 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">{formatMoney(invoice.subtotal, sym)}</span></div>
              {invoice.discountAmount > 0 && <div className="flex justify-between text-sage-700"><span>Discount</span><span className="font-mono">-{formatMoney(invoice.discountAmount, sym)}</span></div>}
              {invoice.serviceChargeAmount > 0 && <div className="flex justify-between"><span>Service Charge ({invoice.serviceChargeRate}%)</span><span className="font-mono">{formatMoney(invoice.serviceChargeAmount, sym)}</span></div>}
              {taxLines.map((t, idx) => (
                <div key={idx} className="flex justify-between"><span>{t.name} ({t.rate}%)</span><span className="font-mono">{formatMoney(t.amount, sym)}</span></div>
              ))}
              {invoice.roundOff !== 0 && <div className="flex justify-between text-charcoal-700/60"><span>Round Off</span><span className="font-mono">{invoice.roundOff > 0 ? '+' : ''}{Number(invoice.roundOff).toFixed(2)}</span></div>}
              <div className="flex justify-between border-t border-cream-300 pt-2 text-base font-bold">
                <span>Grand Total</span><span className="font-mono text-saffron-700">{formatMoney(invoice.grandTotal, sym)}</span>
              </div>
              <div className="flex justify-between text-sage-700 font-semibold"><span>Paid</span><span className="font-mono">{formatMoney(invoice.paidAmount, sym)}</span></div>
              {invoice.dueAmount > 0 && <div className="flex justify-between text-red-600 font-semibold"><span>Balance Due</span><span className="font-mono">{formatMoney(invoice.dueAmount, sym)}</span></div>}
            </div>

            {invoice.paymentsSnapshot?.length > 0 && (
              <div className="mt-4 rounded-xl bg-cream-50 p-3 text-[11px]">
                <p className="font-semibold uppercase tracking-wider text-charcoal-700/70 mb-1.5">Payments</p>
                {invoice.paymentsSnapshot.map((p, i) => (
                  <div key={i} className="flex justify-between py-0.5">
                    <span>{p.method.toUpperCase()} {p.splitLabel ? `(${p.splitLabel})` : ''} · <span className="font-mono">{p.transactionRef}</span></span>
                    <span className="font-mono font-semibold">{formatMoney(p.amount, sym)}</span>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-4 text-center text-[11px] italic text-charcoal-700/65">{h.footerNote}</p>
          </>
        )}
      </div>

      <button onClick={onPrint || (() => window.print())} className="btn-outline w-full no-print">
        <Printer className="h-4 w-4" /> Print {fmt === 'thermal_58' ? '58mm POS' : fmt === 'thermal_80' ? '80mm POS' : 'A4'} Invoice
      </button>
    </div>
  );
}
