const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatPrice = (n) => inr.format(n || 0);

export const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Defaults only; the live values come from GET /api/settings/public (Admin → Store settings)
export const DEFAULT_SETTINGS = { shippingFee: 79, freeShippingFrom: 999, remindersEnabled: true, reminderMonths: 6, paymentsEnabled: true, codEnabled: true, codFee: 0, codMaxOrder: 0, expressEnabled: false, expressFee: 0 };

export const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export const STATUS_LABELS = {
  awaiting_payment: 'Awaiting payment',
  pending: 'Confirmed',
  processing: 'Packing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const STATUS_STYLES = {
  awaiting_payment: 'border-amber-200/40 text-amber-100',
  pending: 'border-emerald-200/40 text-emerald-100',
  processing: 'border-sky-200/40 text-sky-100',
  shipped: 'border-indigo-200/40 text-indigo-100',
  delivered: 'border-accent/50 text-accent-light',
  cancelled: 'border-white/15 text-dim',
};

export const shippingFor = (amount, s) => {
  if (!s.shippingFee) return 0;
  return s.freeShippingFrom > 0 && amount >= s.freeShippingFrom ? 0 : s.shippingFee;
};

// "Thu, 18 Dec" from an ISO date (YYYY-MM-DD, already an India date)
export const formatDay = (iso) =>
  new Date(`${String(iso).slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export const formatRange = (r) => (!r ? '' : r.from === r.to ? formatDay(r.from) : `${formatDay(r.from)} – ${formatDay(r.to)}`);
