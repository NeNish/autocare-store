// Saved delivery addresses and wishlist for the signed-in customer
const { matchedData } = require('express-validator');
const User = require('../models/User');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');

const MAX_ADDRESSES = 10;
const MAX_WISHLIST = 100;

const sortAddresses = (list) => [...list].sort((a, b) => b.isDefault - a.isDefault || new Date(b.updatedAt) - new Date(a.updatedAt));

exports.listAddresses = async (req, res) => {
  const user = await User.findById(req.user._id).select('addresses').lean();
  res.json({ success: true, addresses: sortAddresses(user.addresses || []) });
};

// Shared by the address book and by checkout ("save this address")
async function addAddress(userId, data) {
  const user = await User.findById(userId).select('addresses');
  if (user.addresses.length >= MAX_ADDRESSES) throw ApiError.badRequest(`You can save up to ${MAX_ADDRESSES} addresses`);
  const makeDefault = data.isDefault || user.addresses.length === 0;
  if (makeDefault) user.addresses.forEach((a) => (a.isDefault = false));
  user.addresses.push({ ...data, isDefault: makeDefault });
  await user.save();
  return user.addresses[user.addresses.length - 1];
}
exports.addAddress = addAddress;

exports.createAddress = async (req, res) => {
  const data = matchedData(req, { locations: ['body'] });
  const address = await addAddress(req.user._id, data);
  res.status(201).json({ success: true, address });
};

exports.updateAddress = async (req, res) => {
  const data = matchedData(req, { locations: ['body'] });
  const user = await User.findById(req.user._id).select('addresses');
  const address = user.addresses.id(req.params.id);
  if (!address) throw ApiError.notFound('Address not found');
  if (data.isDefault) user.addresses.forEach((a) => (a.isDefault = false));
  Object.assign(address, data);
  await user.save();
  res.json({ success: true, address });
};

exports.removeAddress = async (req, res) => {
  const user = await User.findById(req.user._id).select('addresses');
  const address = user.addresses.id(req.params.id);
  if (!address) throw ApiError.notFound('Address not found');
  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && user.addresses.length) user.addresses[0].isDefault = true;
  await user.save();
  res.json({ success: true });
};

// ---- Wishlist ----
const WISH_FIELDS = 'name slug price stock type image ratingAvg ratingCount isActive bladeLengthsIn';

exports.wishlist = async (req, res) => {
  const user = await User.findById(req.user._id).select('wishlist').populate('wishlist', WISH_FIELDS).lean();
  const products = (user.wishlist || []).filter((p) => p && p.isActive);
  res.json({ success: true, products, ids: products.map((p) => p._id) });
};

exports.addToWishlist = async (req, res) => {
  const { product } = matchedData(req, { locations: ['body'] });
  if (!(await Product.exists({ _id: product, isActive: true }))) throw ApiError.notFound('Product not found');
  const user = await User.findById(req.user._id).select('wishlist');
  if (!user.wishlist.some((id) => String(id) === product)) {
    if (user.wishlist.length >= MAX_WISHLIST) throw ApiError.badRequest('Your wishlist is full');
    user.wishlist.unshift(product);
    await user.save();
  }
  res.status(201).json({ success: true, ids: user.wishlist });
};

exports.removeFromWishlist = async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.productId } });
  res.json({ success: true });
};
