const mongoose = require('mongoose');
const { mongoUri } = require('./env');

// Reuse one connection across requests. On Vercel each warm serverless instance
// keeps this module in memory, so we only connect on a cold start.
let connecting = null;

// A brand-new database gets the standard catalogue, so the store is never empty.
// Databases that already have products are left alone (use Admin → Update catalogue).
async function ensureCatalogue() {
  try {
    const Product = require('../models/Product');
    if ((await Product.estimatedDocumentCount()) > 0) return;
    const { syncCatalogue } = require('../seed/catalogue');
    const r = await syncCatalogue();
    console.log(`Empty catalogue: added ${r.newProducts} products and ${r.newKits} kit(s)`);
  } catch (err) {
    console.error('Catalogue check failed:', err.message);
  }
}

async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connecting) {
    mongoose.set('strictQuery', true);
    connecting = mongoose
      .connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
      .then(async (m) => {
        console.log(`MongoDB connected: ${m.connection.host}/${m.connection.name}`);
        await ensureCatalogue();
        return m.connection;
      })
      .catch((err) => {
        connecting = null; // allow a retry on the next request
        throw err;
      });
  }
  return connecting;
}

module.exports = connectDB;
