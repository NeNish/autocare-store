// Product reviews and questions & answers
const mongoose = require('mongoose');
const { matchedData } = require('express-validator');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Question = require('../models/Question');
const ApiError = require('../utils/ApiError');
const { hasPurchased, refreshRating, displayName } = require('../utils/productStats');

async function findProduct(key) {
  const filter = mongoose.isValidObjectId(key) ? { _id: key } : { slug: key };
  const product = await Product.findOne(filter).select('_id isActive').lean();
  if (!product) throw ApiError.notFound('Product not found');
  return product;
}

const publicReview = (r, me) => ({
  _id: r._id,
  name: r.name,
  rating: r.rating,
  title: r.title,
  comment: r.comment,
  verified: r.verified,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
  mine: Boolean(me && String(r.user) === String(me)),
});

// GET /api/products/:idOrSlug/reviews
exports.listReviews = async (req, res) => {
  const product = await findProduct(req.params.idOrSlug);
  const reviews = await Review.find({ product: product._id, hidden: false }).sort({ createdAt: -1 }).limit(100).lean();
  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: reviews.filter((r) => r.rating === stars).length }));
  const count = reviews.length;
  const average = count ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;
  let canReview = false;
  if (req.user) canReview = await hasPurchased(req.user._id, product._id);
  res.json({
    success: true,
    summary: { average, count, breakdown },
    reviews: reviews.map((r) => publicReview(r, req.user?._id)),
    canReview,
  });
};

// POST /api/products/:idOrSlug/reviews — buyers only; posting again updates your review
exports.upsertReview = async (req, res) => {
  const { rating, title, comment } = matchedData(req, { locations: ['body'] });
  const product = await findProduct(req.params.idOrSlug);
  if (!(await hasPurchased(req.user._id, product._id))) {
    throw ApiError.forbidden('Only customers who bought this product can review it');
  }
  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    { rating, title, comment, name: displayName(req.user.name), verified: true },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const summary = await refreshRating(product._id);
  res.status(201).json({ success: true, review: publicReview(review.toObject(), req.user._id), summary });
};

// DELETE /api/reviews/:id — author or admin
exports.removeReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound('Review not found');
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') throw ApiError.notFound('Review not found');
  await review.deleteOne();
  await refreshRating(review.product);
  res.json({ success: true });
};

// GET /api/reviews — admin
exports.adminReviews = async (_req, res) => {
  const reviews = await Review.find().populate('product', 'name slug').populate('user', 'email').sort({ createdAt: -1 }).limit(300).lean();
  res.json({ success: true, reviews });
};

// PATCH /api/reviews/:id — admin: hide or show
exports.setReviewHidden = async (req, res) => {
  const { hidden } = matchedData(req, { locations: ['body'] });
  const review = await Review.findByIdAndUpdate(req.params.id, { hidden }, { new: true });
  if (!review) throw ApiError.notFound('Review not found');
  await refreshRating(review.product);
  res.json({ success: true, review });
};

// ---- Questions ----
const publicQuestion = (q, me) => ({
  _id: q._id,
  name: q.name,
  text: q.text,
  createdAt: q.createdAt,
  mine: Boolean(me && String(q.user) === String(me)),
  answers: q.answers.map((a) => ({ _id: a._id, name: a.name, role: a.role, text: a.text, createdAt: a.createdAt })),
});

// GET /api/products/:idOrSlug/questions
exports.listQuestions = async (req, res) => {
  const product = await findProduct(req.params.idOrSlug);
  const questions = await Question.find({ product: product._id, hidden: false }).sort({ createdAt: -1 }).limit(100).lean();
  let canAnswer = false;
  if (req.user) canAnswer = req.user.role === 'admin' || (await hasPurchased(req.user._id, product._id));
  res.json({ success: true, questions: questions.map((q) => publicQuestion(q, req.user?._id)), canAnswer });
};

// POST /api/products/:idOrSlug/questions — any signed-in shopper
exports.ask = async (req, res) => {
  const { text } = matchedData(req, { locations: ['body'] });
  const product = await findProduct(req.params.idOrSlug);
  const recent = await Question.countDocuments({ user: req.user._id, createdAt: { $gt: new Date(Date.now() - 3600000) } });
  if (recent >= 10) throw ApiError.badRequest('You have asked a lot of questions in the last hour. Please try again later.');
  const q = await Question.create({ product: product._id, user: req.user._id, name: displayName(req.user.name), text });
  res.status(201).json({ success: true, question: publicQuestion(q.toObject(), req.user._id) });
};

// POST /api/questions/:id/answers — the store, or a customer who bought the product
exports.answer = async (req, res) => {
  const { text } = matchedData(req, { locations: ['body'] });
  const q = await Question.findById(req.params.id);
  if (!q || q.hidden) throw ApiError.notFound('Question not found');
  const isSeller = req.user.role === 'admin';
  if (!isSeller && !(await hasPurchased(req.user._id, q.product))) {
    throw ApiError.forbidden('Only the store or customers who bought this product can answer');
  }
  q.answers.push({ user: req.user._id, name: isSeller ? 'AutoCare' : displayName(req.user.name), role: isSeller ? 'seller' : 'buyer', text });
  await q.save();
  res.status(201).json({ success: true, question: publicQuestion(q.toObject(), req.user._id) });
};

// DELETE /api/questions/:id — author or admin
exports.removeQuestion = async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q || (String(q.user) !== String(req.user._id) && req.user.role !== 'admin')) throw ApiError.notFound('Question not found');
  await q.deleteOne();
  res.json({ success: true });
};

// DELETE /api/questions/:id/answers/:answerId — admin
exports.removeAnswer = async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q) throw ApiError.notFound('Question not found');
  const before = q.answers.length;
  q.answers = q.answers.filter((a) => String(a._id) !== req.params.answerId);
  if (q.answers.length === before) throw ApiError.notFound('Answer not found');
  await q.save();
  res.json({ success: true });
};

// GET /api/questions — admin (unanswered first)
exports.adminQuestions = async (_req, res) => {
  const questions = await Question.find().populate('product', 'name slug').populate('user', 'email').sort({ createdAt: -1 }).limit(300).lean();
  questions.sort((a, b) => (a.answers.length > 0) - (b.answers.length > 0)); // stable: newest first within each group
  res.json({ success: true, questions });
};
