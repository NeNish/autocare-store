// Admin reporting: customers, sales over time, best sellers, order export
const User = require('../models/User');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');

const PAID = (o) => o.payment?.status === 'paid';
const ACTIVE = ['pending', 'processing', 'shipped', 'delivered'];

// GET /api/admin/customers?q=
exports.customers = async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase().slice(0, 80);
  const users = await User.find({ role: 'customer' }).select('name email createdAt addresses wishlist').sort({ createdAt: -1 }).lean();
  const orders = await Order.find({ user: { $in: users.map((u) => u._id) } }).select('user total status payment createdAt').lean();
  const byUser = new Map();
  for (const o of orders) {
    const k = String(o.user);
    const s = byUser.get(k) || { orders: 0, spent: 0, lastOrderAt: null, open: 0 };
    if (o.status !== 'cancelled' && o.status !== 'awaiting_payment') s.orders += 1;
    if (PAID(o)) s.spent += o.total;
    if (['pending', 'processing', 'shipped'].includes(o.status)) s.open += 1;
    if (!s.lastOrderAt || o.createdAt > s.lastOrderAt) s.lastOrderAt = o.createdAt;
    byUser.set(k, s);
  }
  let list = users.map((u) => ({
    _id: u._id,
    name: u.name,
    email: u.email,
    joinedAt: u.createdAt,
    city: u.addresses?.find((a) => a.isDefault)?.city || u.addresses?.[0]?.city || null,
    wishlist: u.wishlist?.length || 0,
    ...(byUser.get(String(u._id)) || { orders: 0, spent: 0, lastOrderAt: null, open: 0 }),
  }));
  if (q) list = list.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
  res.json({ success: true, customers: list, total: users.length });
};

// GET /api/admin/customers/:id/orders
exports.customerOrders = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'customer' }).select('name email').lean();
  if (!user) throw ApiError.notFound('Customer not found');
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).select('total status payment paymentMethod createdAt items').lean();
  res.json({ success: true, customer: user, orders });
};

// GET /api/admin/stats?days=30 — money collected per day (India dates) and best sellers
exports.stats = async (req, res) => {
  const days = Math.min(90, Math.max(7, Number(req.query.days) || 30));
  const since = new Date(Date.now() - days * 86400000);
  const orders = await Order.find({ createdAt: { $gte: since } }).select('total status payment items createdAt').lean();
  const ist = (d) => new Date(new Date(d).getTime() + 330 * 60000).toISOString().slice(0, 10);
  const series = [];
  for (let i = days - 1; i >= 0; i--) series.push({ date: ist(Date.now() - i * 86400000), revenue: 0, orders: 0 });
  const index = new Map(series.map((p, i) => [p.date, i]));
  const products = new Map();
  for (const o of orders) {
    if (!ACTIVE.includes(o.status)) continue;
    const day = index.get(ist(o.createdAt));
    if (day !== undefined) {
      series[day].orders += 1;
      if (PAID(o)) series[day].revenue += o.total;
    }
    for (const it of o.items) {
      const p = products.get(String(it.product)) || { name: it.name, units: 0, sales: 0 };
      p.units += it.quantity;
      p.sales += it.price * it.quantity;
      products.set(String(it.product), p);
    }
  }
  const top = [...products.values()].sort((a, b) => b.units - a.units).slice(0, 5);
  res.json({ success: true, days, series, top });
};

// GET /api/admin/orders.csv — every order as a spreadsheet
exports.ordersCsv = async (_req, res) => {
  const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 }).lean();
  const cell = (v) => {
    const s = String(v ?? '');
    // Excel would treat a leading = + - @ as a formula
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = [
    'Order', 'Date', 'Customer', 'Email', 'Phone', 'City', 'PIN', 'Items', 'Subtotal', 'Discount', 'Coupon',
    'Delivery', 'Express', 'COD fee', 'Total', 'Payment method', 'Payment status', 'Payment ref', 'Status', 'Delivery option',
  ];
  const rows = orders.map((o) => [
    String(o._id).slice(-8).toUpperCase(),
    new Date(o.createdAt).toISOString(),
    o.user?.name,
    o.user?.email,
    o.shippingAddress?.phone,
    o.shippingAddress?.city,
    o.shippingAddress?.postalCode,
    o.items.map((i) => `${i.quantity} x ${i.name}`).join('; '),
    o.subtotal, o.discount || 0, o.coupon?.code || '', o.shipping, o.expressFee || 0, o.codFee || 0, o.total,
    o.paymentMethod === 'cod' ? 'Cash on delivery' : o.payment?.method || 'Online',
    o.payment?.status, o.payment?.razorpayPaymentId || '', o.status, o.deliveryOption || 'standard',
  ]);
  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="autocare-orders-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
};
