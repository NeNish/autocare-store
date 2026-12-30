'use client';

import Link from 'next/link';
import { Fragment, useEffect, useState } from 'react';
import { clientApi, errorMessage } from '@/lib/api';
import { formatDate, formatPrice, STATUS_LABELS } from '@/lib/format';

export default function CustomersPanel() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const [orders, setOrders] = useState({});

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      clientApi(`/admin/customers${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
        .then((d) => live && setData(d))
        .catch((e) => live && setError(errorMessage(e)));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  async function toggle(c) {
    if (open === c._id) return setOpen(null);
    setOpen(c._id);
    if (!orders[c._id]) {
      try {
        const d = await clientApi(`/admin/customers/${c._id}/orders`);
        setOrders((m) => ({ ...m, [c._id]: d.orders }));
      } catch (e) {
        setError(errorMessage(e));
      }
    }
  }

  const list = data?.customers || [];
  const buyers = list.filter((c) => c.orders > 0).length;
  const repeat = list.filter((c) => c.orders > 1).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><p className="text-xs uppercase tracking-wide text-dim">Customers</p><p className="display mt-2 text-4xl tabular-nums text-accent-light">{data?.total ?? '–'}</p></div>
        <div className="card p-4"><p className="text-xs uppercase tracking-wide text-dim">Have ordered</p><p className="display mt-2 text-4xl tabular-nums text-accent-light">{data ? buyers : '–'}</p></div>
        <div className="card p-4"><p className="text-xs uppercase tracking-wide text-dim">Repeat customers</p><p className="display mt-2 text-4xl tabular-nums text-accent-light">{data ? repeat : '–'}</p></div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="cust-q" className="sr-only">Search customers</label>
        <input id="cust-q" className="input max-w-sm" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <p role="alert" className="text-sm text-rose-200">{error}</p>}
      {!data ? (
        <p className="text-sm text-dim">Loading customers…</p>
      ) : list.length === 0 ? (
        <p className="card p-8 text-center text-sm text-dim">{q ? 'No customers match.' : 'No customers yet.'}</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-white/[0.03] text-xs uppercase text-dim">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3">Last order</th>
                <th className="px-4 py-3"><span className="sr-only">Details</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((c) => (
                <Fragment key={c._id}>
                  <tr>
                    <td className="px-4 py-3">{c.name}<span className="block text-xs text-dim">{c.email}</span></td>
                    <td className="px-4 py-3 text-mute">{formatDate(c.joinedAt)}</td>
                    <td className="px-4 py-3 text-mute">{c.city || '–'}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.orders}{c.open ? <span className="block text-xs text-amber-100">{c.open} open</span> : null}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatPrice(c.spent)}</td>
                    <td className="px-4 py-3 text-mute">{c.lastOrderAt ? formatDate(c.lastOrderAt) : '–'}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" className="link-tech text-xs" aria-expanded={open === c._id} onClick={() => toggle(c)}>
                        {open === c._id ? 'Hide orders' : 'Orders'}
                      </button>
                    </td>
                  </tr>
                  {open === c._id && (
                    <tr>
                      <td colSpan={7} className="bg-white/[0.02] px-4 py-3">
                        {!orders[c._id] ? (
                          <p className="text-xs text-dim">Loading…</p>
                        ) : orders[c._id].length === 0 ? (
                          <p className="text-xs text-dim">No orders yet.</p>
                        ) : (
                          <ul className="space-y-1.5 text-xs">
                            {orders[c._id].map((o) => (
                              <li key={o._id} className="flex flex-wrap gap-x-4">
                                <Link href={`/account/orders/${o._id}`} className="font-mono text-accent hover:underline">#{o._id.slice(-8).toUpperCase()}</Link>
                                <span className="text-mute">{formatDate(o.createdAt)}</span>
                                <span className="tabular-nums">{formatPrice(o.total)}</span>
                                <span className="text-mute">{STATUS_LABELS[o.status] || o.status}</span>
                                <span className="text-dim">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
