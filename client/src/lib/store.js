'use client';

// Store settings, coupon code and live server pricing for the cart and checkout
import { useEffect, useState, useSyncExternalStore } from 'react';
import { clientApi } from '@/lib/api';
import { DEFAULT_SETTINGS, shippingFor } from '@/lib/format';

let settingsCache = null;
let settingsPromise = null;
function loadSettings() {
  if (!settingsPromise) {
    settingsPromise = clientApi('/settings/public')
      .then(({ settings, delivery }) => (settingsCache = { ...settings, delivery }))
      .catch(() => (settingsCache = DEFAULT_SETTINGS));
  }
  return settingsPromise;
}

export function useStoreSettings() {
  const [settings, setSettings] = useState(settingsCache);
  useEffect(() => {
    let live = true;
    loadSettings().then((s) => live && setSettings(s));
    return () => {
      live = false;
    };
  }, []);
  return settings || DEFAULT_SETTINGS;
}

// Coupon code kept for the browser session, shared by the cart and checkout
const KEY = 'autocare-coupon';
const listeners = new Set();
const readCode = () => {
  try {
    return sessionStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
};
export function setCouponCode(code) {
  try {
    if (code) sessionStorage.setItem(KEY, code);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}
export function useCouponCode() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    readCode,
    () => ''
  );
}

// Server quote for the current cart; falls back to a local estimate while loading
export function useQuote(items, couponCode, paymentMethod = 'online', deliveryOption = 'standard') {
  const settings = useStoreSettings();
  const key = JSON.stringify([items.map((i) => [i.productId, i.quantity]), couponCode, paymentMethod, deliveryOption]);
  const [result, setResult] = useState({ key: null, quote: null });

  useEffect(() => {
    if (!items.length) return;
    let live = true;
    const t = setTimeout(() => {
      clientApi('/orders/quote', {
        method: 'POST',
        body: { items: items.map((i) => ({ product: i.productId, quantity: i.quantity })), couponCode: couponCode || undefined, paymentMethod, deliveryOption },
      })
        .then(({ quote }) => live && setResult({ key, quote }))
        .catch(() => live && setResult({ key, quote: null }));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
    // key captures items and coupon
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Local estimate while the server quote loads (the server price is always what is charged)
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = items.length ? shippingFor(subtotal, settings) : 0;
  const expressFee = items.length && deliveryOption === 'express' && settings.expressEnabled ? settings.expressFee || 0 : 0;
  const codFee = items.length && paymentMethod === 'cod' && settings.codEnabled !== false ? settings.codFee || 0 : 0;
  const estimate = {
    subtotal,
    discount: 0,
    codFee,
    expressFee,
    deliveryOption: expressFee ? 'express' : 'standard',
    delivery: settings.delivery || null,
    cod: { available: settings.codEnabled, reason: null, fee: settings.codFee },
    onlineAvailable: settings.paymentsEnabled,
    shipping,
    total: subtotal + shipping + expressFee + codFee,
    coupon: null,
    couponError: null,
    freeShippingFrom: settings.freeShippingFrom,
    shippingFee: settings.shippingFee,
  };
  const fresh = result.key === key && result.quote;
  return { quote: fresh ? result.quote : estimate, loading: !fresh && items.length > 0, settings };
}
