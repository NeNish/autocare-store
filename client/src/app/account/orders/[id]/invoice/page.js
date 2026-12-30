'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import RequireAuth from '@/components/RequireAuth';
import { clientApi, errorMessage } from '@/lib/api';
import { business } from '@/lib/business';
import { formatDate, formatPrice, STATUS_LABELS } from '@/lib/format';

const METHOD = { cash: 'Cash on delivery', upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay Later' };

function Invoice() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    clientApi(`/orders/${id}`)
      .then((d) => setOrder(d.order))
      .catch((e) => setError(errorMessage(e)));
  }, [id]);

  if (error) return <p role="alert" className="text-sm text-rose-200">{error}</p>;
  if (!order) return <p className="py-24 text-center text-[11px] uppercase tracking-[0.34em] text-dim">Loading…</p>;

  const a = order.shippingAddress;
  const number = `AC-${String(order._id).slice(-8).toUpperCase()}`;
  const paid = order.payment?.status === 'paid';
  const payment =
    order.paymentMethod === 'cod'
      ? paid ? 'Cash on delivery (collected)' : 'Cash on delivery (to be collected)'
      : paid ? `Paid online${order.payment.method ? ` · ${METHOD[order.payment.method] || order.payment.method}` : ''}` : order.payment?.status === 'refunded' ? 'Refunded' : 'Not paid';
  const rows = [
    ['Subtotal', formatPrice(order.subtotal)],
    ...(order.discount > 0 ? [[`Discount${order.coupon?.code ? ` (${order.coupon.code})` : ''}`, `−${formatPrice(order.discount)}`]] : []),
    ['Delivery', order.shipping ? formatPrice(order.shipping) : 'Free'],
    ...(order.expressFee > 0 ? [['Express delivery', formatPrice(order.expressFee)]] : []),
    ...(order.codFee > 0 ? [['Cash on delivery fee', formatPrice(order.codFee)]] : []),
  ];

  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/account/orders/${id}`} className="link-tech text-[12px]">← Back to order</Link>
        <button type="button" className="btn-primary h-11" onClick={() => window.print()}>Print / Save as PDF</button>
      </div>
      <article className="invoice mx-auto max-w-3xl rounded-2xl bg-white p-8 text-[13px] leading-relaxed text-neutral-800 shadow-2xl sm:p-12">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-neutral-200 pb-6">
          <div>
            <p className="text-[22px] font-semibold tracking-tight text-neutral-950">{business.legalName || business.name}</p>
            {business.address && <p className="mt-1 max-w-xs text-neutral-600">{business.address}</p>}
            {(business.email || business.phone) && <p className="mt-1 text-neutral-600">{[business.email, business.phone].filter(Boolean).join(' · ')}</p>}
            {business.gstin && <p className="mt-1 text-neutral-600">GSTIN {business.gstin}</p>}
          </div>
          <div className="text-right">
            <p className="text-[20px] font-semibold uppercase tracking-[0.18em] text-neutral-950">Invoice</p>
            <p className="mt-2">No. <span className="font-mono">{number}</span></p>
            <p>Date {formatDate(order.createdAt)}</p>
            <p>Status {STATUS_LABELS[order.status] || order.status}</p>
          </div>
        </div>

        <section className="grid gap-6 border-b border-neutral-200 py-6 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Billed and shipped to</p>
            <p className="mt-2 font-medium text-neutral-950">{a.fullName}</p>
            <p>{a.line1}</p>
            {a.line2 && <p>{a.line2}</p>}
            <p>{a.city}, {a.state} {a.postalCode}</p>
            <p>{a.phone}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Payment</p>
            <p className="mt-2">{payment}</p>
            {order.payment?.razorpayPaymentId && <p className="font-mono text-[11px] text-neutral-500">Ref {order.payment.razorpayPaymentId}</p>}
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">Delivery</p>
            <p className="mt-1">{order.deliveryOption === 'express' ? 'Express' : 'Standard'}</p>
          </div>
        </section>

        <table className="mt-6 w-full text-left">
          <thead className="border-b border-neutral-300 text-[11px] uppercase tracking-[0.14em] text-neutral-500">
            <tr>
              <th className="py-2 font-semibold">Item</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Unit price</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {order.items.map((i) => (
              <tr key={String(i.product)}>
                <td className="py-3 pr-4 text-neutral-950">{i.name}</td>
                <td className="py-3 text-right tabular-nums">{i.quantity}</td>
                <td className="py-3 text-right tabular-nums">{formatPrice(i.price)}</td>
                <td className="py-3 text-right tabular-nums">{formatPrice(i.price * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto mt-4 w-full max-w-xs space-y-1.5 border-t border-neutral-300 pt-4">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between"><span className="text-neutral-600">{k}</span><span className="tabular-nums">{v}</span></div>
          ))}
          <div className="flex justify-between border-t border-neutral-300 pt-2 text-[15px] font-semibold text-neutral-950">
            <span>Total</span><span className="tabular-nums">{formatPrice(order.total)}</span>
          </div>
        </div>

        <div className="mt-10 border-t border-neutral-200 pt-5 text-[11px] text-neutral-500">
          <p>Prices are in Indian rupees. Thank you for shopping with {business.name}.</p>
          {!business.legalName && <p className="no-print mt-1 text-amber-700">Business name, address and GSTIN will appear here once they are added in the website settings.</p>}
        </div>
      </article>
    </>
  );
}

export default function InvoicePage() {
  return (
    <div className="container-page pb-24 pt-32">
      <RequireAuth>
        <Invoice />
      </RequireAuth>
    </div>
  );
}
