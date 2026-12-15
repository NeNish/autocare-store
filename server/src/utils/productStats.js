// Keeps product rating and purchase counts in step with real reviews and orders.
const Product = require('../models/Product');
const Review = require('../models/Review');
const Order = require('../models/Order');

// An order counts as a purchase once it is confirmed (paid online, or cash on delivery placed)
const CONFIRMED = ['pending', 'processing', 'shipped', 'delivered'];

async function hasPurchased(userId, productId) {
  return Boolean(await Order.exists({ user: userId, 'items.product': productId, status: { $in: CONFIRMED } }));
}

async function refreshRating(productId) {
  const reviews = await Review.find({ product: productId, hidden: false }).select('rating').lean();
  const count = reviews.length;
  const avg = count ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;
  await Product.updateOne({ _id: productId }, { ratingAvg: avg, ratingCount: count });
  return { avg, count };
}

async function refreshPurchaseCounts(productIds) {
  for (const id of new Set(productIds.map(String))) {
    const buyers = await Order.distinct('user', { 'items.product': id, status: { $in: CONFIRMED } });
    await Product.updateOne({ _id: id }, { purchaseCount: buyers.length });
  }
}

// First name and last initial, e.g. "Priya S."
const displayName = (name = '') => {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.pop();
  return last ? `${first} ${last[0].toUpperCase()}.` : first || 'Customer';
};

module.exports = { CONFIRMED, hasPurchased, refreshRating, refreshPurchaseCounts, displayName };
