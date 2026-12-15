'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RequireAuth from '@/components/RequireAuth';
import PageShell from '@/components/lux/PageShell';
import OrderSummary from '@/components/OrderSummary';
import AddressFields, { emptyAddress, formatAddress, trimAddress, validateAddress } from '@/components/AddressFields';
import { BoltIcon, PinIcon, TruckIcon } from '@/components/icons';
import { useCart } from '@/context/CartContext';
import useHydrated from '@/lib/useHydrated';
import { useAuth } from '@/context/AuthContext';
import { clientApi, errorMessage } from '@/lib/api';
import { formatPrice, formatRange } from '@/lib/format';
import { setCouponCode, useCouponCode, useQuote, useStoreSettings } from '@/lib/store';
import { openCheckout } from '@/lib/razorpay';

// Payment modes shown to the customer. Online ones open Razorpay on that method.
const MODES = [
  { id: 'upi', title: 'UPI', note: 'Google Pay, PhonePe, Paytm, BHIM or any UPI app', online: true },
  { id: 'card', title: 'Credit / Debit card', note: 'Visa, Mastercard, RuPay', online: true },
  { id: 'netbanking', title: 'Net banking', note: 'All major Indian banks', online: true },
  { id: 'wallet', title: 'Wallets, EMI & Pay Later', note: 'Paytm, PhonePe and other wallets; card EMI and Pay Later where your account allows', online: true },
  { id: 'cod', title: 'Cash on delivery', note: 'Pay the delivery partner in cash or UPI when your order arrives', online: false },
];

function Step({ n, title, children, aside }) {
  return (
    <section className="mt-16 first:mt-0" aria-labelledby={`step-${n}`}>
      <div className="flex items-baseline justify-between gap-5">
        <div className="flex items-baseline gap-5">
          <span className="display text-3xl text-accent">{n}.</span>
          <h2 id={`step-${n}`} className="display text-4xl text-frost">{title}</h2>
        </div>
        {aside}
      </div>
      <div className="hairline mt-8" />
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Choice({ name, id, checked, disabled, onChange, children, className = '' }) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-4 rounded-2xl border p-5 transition-colors ${
        checked ? 'border-accent/70 bg-accent/[0.07]' : 'border-line hover:border-silver/30'
      } ${disabled ? 'cursor-not-allowed opacity-50' : ''} ${className}`}
    >
      <input id={id} type="radio" name={name} className="mt-1 h-4 w-4 shrink-0 accent-[#2f8cff]" checked={checked} disabled={disabled} onChange={onChange} />
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}

function PurchaseOrder({ items, quote, address, deliveryLabel, modeLabel }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-[14px]">
          <caption className="sr-only">Order summary</caption>
          <thead className="border-b border-line bg-white/[0.03] text-[11px] uppercase tracking-[0.18em] text-dim">
            <tr>
              <th scope="col" className="px-5 py-3 font-normal">Product</th>
              <th scope="col" className="px-5 py-3 text-right font-normal">Qty</th>
              <th scope="col" className="px-5 py-3 text-right font-normal">Price</th>
              <th scope="col" className="px-5 py-3 text-right font-normal">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((i) => (
              <tr key={i.productId}>
                <td className="px-5 py-4 text-frost">{i.name}</td>
                <td className="px-5 py-4 text-right tabular-nums text-mute">{i.quantity}</td>
                <td className="px-5 py-4 text-right tabular-nums text-mute">{formatPrice(i.price)}</td>
                <td className="px-5 py-4 text-right tabular-nums text-frost">{formatPrice(i.price * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-line text-mute">
            <tr><td colSpan={3} className="px-5 pt-4 text-right">Subtotal</td><td className="px-5 pt-4 text-right tabular-nums text-frost">{formatPrice(quote.subtotal)}</td></tr>
            {quote.discount > 0 && (
              <tr><td colSpan={3} className="px-5 pt-2 text-right">Discount{quote.coupon ? ` (${quote.coupon.code})` : ''}</td><td className="px-5 pt-2 text-right tabular-nums text-accent-light">−{formatPrice(quote.discount)}</td></tr>
            )}
            <tr><td colSpan={3} className="px-5 pt-2 text-right">Delivery charges</td><td className="px-5 pt-2 text-right tabular-nums text-frost">{quote.shipping ? formatPrice(quote.shipping) : 'Free'}</td></tr>
            {quote.expressFee > 0 && (
              <tr><td colSpan={3} className="px-5 pt-2 text-right">Express delivery</td><td className="px-5 pt-2 text-right tabular-nums text-frost">{formatPrice(quote.expressFee)}</td></tr>
            )}
            {quote.codFee > 0 && (
              <tr><td colSpan={3} className="px-5 pt-2 text-right">Cash on delivery fee</td><td className="px-5 pt-2 text-right tabular-nums text-frost">{formatPrice(quote.codFee)}</td></tr>
            )}
            <tr>
              <td colSpan={3} className="px-5 pb-5 pt-4 text-right text-[12px] uppercase tracking-[0.2em] text-frost">Total payable</td>
              <td className="px-5 pb-5 pt-4 text-right font-mono text-[18px] tabular-nums text-accent-light">{formatPrice(quote.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <dl className="grid gap-5 border-t border-line p-5 text-[13px] sm:grid-cols-3">
        <div>
          <dt className="hud">Deliver to</dt>
          <dd className="mt-2 text-mute">{address ? <><span className="text-frost">{address.fullName}</span><br />{formatAddress(address)}</> : 'Choose an address above'}</dd>
        </div>
        <div>
          <dt className="hud">Delivery</dt>
          <dd className="mt-2 text-mute">{deliveryLabel}</dd>
        </div>
        <div>
          <dt className="hud">Payment</dt>
          <dd className="mt-2 text-mute">{modeLabel}</dd>
        </div>
      </dl>
    </div>
  );
}

function CheckoutForm() {
  const { items, clear, ready } = useCart();
  const code = useCouponCode();
  const settings0 = useStoreSettings();
  const hydrated = useHydrated();
  const { user } = useAuth();
  const router = useRouter();

  // Payment: online modes need Razorpay; otherwise cash on delivery
  const [chosenMode, setMode] = useState('');
  const mode = chosenMode || (settings0.paymentsEnabled ? 'upi' : 'cod');
  const paymentMethod = mode === 'cod' ? 'cod' : 'online';
  const [delivery, setDelivery] = useState('standard');
  const { quote, loading, settings } = useQuote(items, code, paymentMethod, delivery);
  const onlineOk = settings.paymentsEnabled;
  const codOk = settings.codEnabled !== false && quote.cod?.available !== false;
  const modeOk = paymentMethod === 'online' ? onlineOk : codOk;

  // Addresses: pick a saved one or add a new one
  const [addresses, setAddresses] = useState(null);
  const [selected, setSelected] = useState(''); // address id or 'new'
  const [draft, setDraft] = useState(() => emptyAddress(user?.name || ''));
  const [saveNew, setSaveNew] = useState(true);
  useEffect(() => {
    clientApi('/me/addresses')
      .then((d) => {
        setAddresses(d.addresses);
        setSelected(d.addresses.length ? d.addresses[0]._id : 'new');
      })
      .catch(() => {
        setAddresses([]);
        setSelected('new');
      });
  }, []);

  const [remind, setRemind] = useState(true);
  const [stage, setStage] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ready || !hydrated) return <p className="py-24 text-center text-[11px] uppercase tracking-[0.34em] text-dim">Loading…</p>;
  if (items.length === 0 && !busy) {
    return (
      <div className="flex flex-col items-start gap-8 border-t border-line pt-12">
        <p className="text-[17px] text-mute">Your cart is empty, so there is nothing to check out yet.</p>
        <Link href="/products" className="btn-primary">Browse products</Link>
      </div>
    );
  }

  const hasBlades = items.some((i) => i.type === 'Wiper Blades' || i.type === 'Kit');
  const savedAddress = addresses?.find((a) => a._id === selected);
  const shipTo = selected === 'new' ? (Object.keys(validateAddress(draft)).length ? null : trimAddress(draft)) : savedAddress && trimAddress(savedAddress);
  const est = quote.delivery || settings.delivery;
  const express = est?.express && settings.expressEnabled !== false;
  const deliveryOption = delivery === 'express' && express ? 'express' : 'standard';
  const deliveryLabel =
    deliveryOption === 'express'
      ? `Express · arrives ${formatRange(est.express)}`
      : `Standard · arrives ${est?.standard ? formatRange(est.standard) : 'in a few days'}`;
  const modeInfo = MODES.find((m) => m.id === mode);

  async function placeOrder(e) {
    e.preventDefault();
    setServerError('');
    let shippingAddress;
    if (selected === 'new') {
      const v = validateAddress(draft);
      setErrors(v);
      if (Object.keys(v).length) {
        document.getElementById(`addr-${Object.keys(v)[0]}`)?.focus();
        return;
      }
      shippingAddress = trimAddress(draft);
    } else if (savedAddress) {
      shippingAddress = trimAddress(savedAddress);
    } else {
      setServerError('Choose a delivery address.');
      return;
    }
    if (code && quote.couponError) {
      setServerError(`Promo code ${code}: ${quote.couponError}. Remove it or try another.`);
      return;
    }

    setBusy(true);
    setStage('Reserving your items…');
    let order;
    let checkout;
    try {
      ({ order, checkout } = await clientApi('/orders', {
        method: 'POST',
        body: {
          items: items.map((i) => ({ product: i.productId, quantity: i.quantity })),
          shippingAddress,
          saveAddress: selected === 'new' && saveNew,
          couponCode: code || undefined,
          reminderOptIn: hasBlades && settings.remindersEnabled && remind,
          paymentMethod,
          preferredMethod: paymentMethod === 'online' ? mode : undefined,
          deliveryOption,
        },
      }));
    } catch (err) {
      setServerError(errorMessage(err));
      setBusy(false);
      setStage('');
      return;
    }

    // The order now holds the stock; the cart is no longer needed
    clear();
    setCouponCode('');
    if (paymentMethod === 'cod') {
      router.push(`/account/orders/${order._id}?placed=1`);
      return;
    }
    setStage('Waiting for payment…');
    try {
      const response = await openCheckout(checkout);
      setStage('Confirming payment…');
      await clientApi(`/orders/${order._id}/pay/verify`, { method: 'POST', body: response });
      router.push(`/account/orders/${order._id}?placed=1`);
    } catch (err) {
      // Closed the window, or the payment could not be confirmed: the order page lets them pay again
      router.push(`/account/orders/${order._id}?payment=${err?.dismissed ? 'pending' : 'failed'}`);
    }
  }

  return (
    <form onSubmit={placeOrder} noValidate className="grid gap-14 lg:grid-cols-[1fr_400px]">
      <div>
        {serverError && (
          <p role="alert" className="mb-10 rounded-2xl border border-rose-300/30 bg-rose-500/10 p-4 text-sm text-rose-100">{serverError}</p>
        )}

        <Step n="I" title="Delivery address" aside={<Link href="/account" className="link-tech hidden text-[12px] sm:inline">Manage addresses</Link>}>
          {addresses === null ? (
            <p className="text-sm text-dim">Loading your addresses…</p>
          ) : (
            <fieldset className="space-y-3">
              <legend className="sr-only">Choose a delivery address</legend>
              {addresses.map((a) => (
                <Choice key={a._id} name="address" id={`address-${a._id}`} checked={selected === a._id} onChange={() => setSelected(a._id)}>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] text-frost">{a.fullName}</span>
                    <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-silver">{a.label || 'Home'}</span>
                    {a.isDefault && <span className="text-[11px] text-dim">Default</span>}
                  </span>
                  <span className="mt-1.5 block text-[13px] leading-relaxed text-mute">{formatAddress(a)}</span>
                  <span className="mt-1 block text-[13px] text-dim">{a.phone}</span>
                </Choice>
              ))}
              <Choice name="address" id="address-new" checked={selected === 'new'} onChange={() => setSelected('new')}>
                <span className="flex items-center gap-2 text-[15px] text-frost"><PinIcon size={18} /> Add a new delivery address</span>
              </Choice>
              {selected === 'new' && (
                <div className="rounded-2xl border border-line p-5 sm:p-7">
                  <AddressFields value={draft} onChange={setDraft} errors={errors} idPrefix="addr-" withLabel />
                  <label className="mt-6 flex items-center gap-3 text-[13px] text-mute">
                    <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} className="h-4 w-4 accent-[#2f8cff]" />
                    Save this address for next time
                  </label>
                </div>
              )}
            </fieldset>
          )}
        </Step>

        <Step n="II" title="Delivery speed">
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Delivery speed</legend>
            <Choice name="delivery" id="delivery-standard" checked={deliveryOption === 'standard'} onChange={() => setDelivery('standard')}>
              <span className="flex items-center gap-2 text-[15px] text-frost"><TruckIcon /> Standard</span>
              <span className="mt-2 block text-[13px] text-mute">
                {est?.standard ? <>Arrives <span className="text-ice">{formatRange(est.standard)}</span></> : 'Arrives in a few days'}
              </span>
              <span className="mt-1 block text-[12px] text-dim">{quote.shipping ? `${formatPrice(quote.shipping)} delivery` : 'Free delivery'}</span>
            </Choice>
            {express && (
              <Choice name="delivery" id="delivery-express" checked={deliveryOption === 'express'} onChange={() => setDelivery('express')}>
                <span className="flex items-center gap-2 text-[15px] text-frost"><BoltIcon /> Express</span>
                <span className="mt-2 block text-[13px] text-mute">
                  Arrives <span className="text-ice">{formatRange(est.express)}</span>
                </span>
                <span className="mt-1 block text-[12px] text-dim">+{formatPrice(est.express.fee ?? settings.expressFee)} for priority dispatch</span>
              </Choice>
            )}
          </fieldset>
          <p className="mt-3 text-[12px] text-dim">Estimated dates; Sundays and public holidays may add a day.</p>
        </Step>

        <Step n="III" title="Payment mode">
          <fieldset className="space-y-3">
            <legend className="sr-only">Payment mode</legend>
            {MODES.filter((m) => m.online || settings.codEnabled !== false).map((m) => {
              const ok = m.online ? onlineOk : codOk;
              let note = m.note;
              if (m.online && !onlineOk) note = 'Online payments are being set up and will be available shortly.';
              if (!m.online && !codOk) note = quote.cod?.reason || 'Not available for this order';
              if (!m.online && codOk && settings.codFee > 0) note += `. A ${formatPrice(settings.codFee)} cash-handling fee applies.`;
              return (
                <Choice key={m.id} name="payment" id={`pay-${m.id}`} checked={mode === m.id} disabled={!ok} onChange={() => setMode(m.id)}>
                  <span className="block text-[15px] text-frost">{m.title}</span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-dim">{note}</span>
                </Choice>
              );
            })}
          </fieldset>
          {paymentMethod === 'online' && onlineOk && (
            <p className="mt-3 text-[12px] text-dim">Secure checkout by Razorpay. We never see your card or UPI details.</p>
          )}
          {hasBlades && settings.remindersEnabled && (
            <label className="mt-6 flex cursor-pointer items-start gap-4 rounded-2xl border border-line p-5">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-[#2f8cff]" checked={remind} onChange={(e) => setRemind(e.target.checked)} />
              <span>
                <span className="block text-[15px] text-frost">Remind me to check my blades in {settings.reminderMonths} months</span>
                <span className="mt-1 block text-[13px] text-dim">One email when it&apos;s time. You can cancel it any time from your orders.</span>
              </span>
            </label>
          )}
        </Step>

        <Step n="IV" title="Review your order">
          <PurchaseOrder items={items} quote={quote} address={shipTo} deliveryLabel={deliveryLabel} modeLabel={modeInfo?.title} />
        </Step>
      </div>

      <OrderSummary quote={quote} loading={loading} code={code}>
        <button type="submit" data-magnetic="0.2" className="btn-primary h-14 w-full" disabled={busy || loading || !modeOk || addresses === null}>
          {busy ? stage : paymentMethod === 'cod' ? `Place order · ${formatPrice(quote.total)}` : `Pay ${formatPrice(quote.total)}`}
        </button>
        <p className="text-center text-[11px] text-dim">
          By placing your order you agree to our <Link href="/policies/terms" className="link-tech">terms</Link> and{' '}
          <Link href="/policies/refunds" className="link-tech">refund policy</Link>.
        </p>
      </OrderSummary>
    </form>
  );
}

export default function CheckoutPage() {
  return (
    <PageShell eyebrow="Checkout" title="Secure" accent="checkout.">
      <RequireAuth>
        <CheckoutForm />
      </RequireAuth>
    </PageShell>
  );
}
