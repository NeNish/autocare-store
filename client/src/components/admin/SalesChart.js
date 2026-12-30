'use client';

import { useEffect, useState } from 'react';
import { clientApi, errorMessage } from '@/lib/api';
import { formatPrice, formatDay } from '@/lib/format';

// Money collected per day (paid online, or cash collected on delivery), one series.
const W = 720;
const H = 200;
const PAD = { top: 12, right: 8, bottom: 26, left: 52 };

function niceMax(v) {
  if (v <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
}

export default function SalesChart() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [hover, setHover] = useState(null);
  const [asTable, setAsTable] = useState(false);

  useEffect(() => {
    let live = true;
    clientApi(`/admin/stats?days=${days}`)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [days]);

  if (!data) return <div className="card p-5 text-sm text-dim">{error || 'Loading sales…'}</div>;
  const { series, top } = data;
  const total = series.reduce((s, p) => s + p.revenue, 0);
  const max = niceMax(Math.max(...series.map((p) => p.revenue)));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const step = plotW / series.length;
  const barW = Math.max(2, step - 2); // 2px gap between bars
  const y = (v) => PAD.top + plotH - (v / max) * plotH;
  const ticks = [0, max / 2, max];
  const labelEvery = Math.ceil(series.length / 6);
  const active = hover !== null ? series[hover] : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-dim">Money collected · last {days} days</p>
            <p className="display mt-1 text-3xl tabular-nums text-frost">{formatPrice(total)}</p>
          </div>
          <div className="flex items-center gap-2">
            {[7, 30, 90].map((d) => (
              <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`chip ${days === d ? 'border-accent text-accent-light' : ''}`}>
                {d}d
              </button>
            ))}
            <button type="button" className="link-tech ml-2 text-xs" onClick={() => setAsTable((t) => !t)}>{asTable ? 'Chart' : 'Table'}</button>
          </div>
        </div>

        {asTable ? (
          <div className="mt-4 max-h-[220px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-dim">
                <tr><th className="py-2 font-normal">Day</th><th className="py-2 text-right font-normal">Orders</th><th className="py-2 text-right font-normal">Collected</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...series].reverse().map((p) => (
                  <tr key={p.date}><td className="py-1.5 text-mute">{formatDay(p.date)}</td><td className="py-1.5 text-right tabular-nums">{p.orders}</td><td className="py-1.5 text-right tabular-nums">{formatPrice(p.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="relative mt-4">
            <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Money collected per day over the last ${days} days, ${formatPrice(total)} in total`} onMouseLeave={() => setHover(null)}>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#c8d2e0" strokeOpacity={t === 0 ? 0.25 : 0.08} />
                  <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#808a99">₹{t >= 1000 ? `${t / 1000}k` : t}</text>
                </g>
              ))}
              {series.map((p, i) => {
                const h = (p.revenue / max) * plotH;
                const x = PAD.left + i * step + (step - barW) / 2;
                const r = Math.min(4, barW / 2, h);
                return (
                  <g key={p.date}>
                    {h > 0 && (
                      <path
                        d={`M${x},${PAD.top + plotH} V${PAD.top + plotH - h + r} Q${x},${PAD.top + plotH - h} ${x + r},${PAD.top + plotH - h} H${x + barW - r} Q${x + barW},${PAD.top + plotH - h} ${x + barW},${PAD.top + plotH - h + r} V${PAD.top + plotH} Z`}
                        fill="#2f8cff"
                        fillOpacity={hover === null || hover === i ? 1 : 0.45}
                      />
                    )}
                    {/* Hit area larger than the bar */}
                    <rect x={PAD.left + i * step} y={PAD.top} width={step} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
                    {i % labelEvery === 0 && (
                      <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="#808a99">{formatDay(p.date).replace(/^\w+, /, '')}</text>
                    )}
                  </g>
                );
              })}
            </svg>
            {active && (
              <div
                className="pointer-events-none absolute top-0 rounded-xl border border-line bg-obsidian/95 px-3 py-2 text-xs shadow-lg"
                style={{ left: `${Math.min(80, Math.max(0, ((PAD.left + hover * step) / W) * 100))}%` }}
              >
                <p className="text-dim">{formatDay(active.date)}</p>
                <p className="mt-1 tabular-nums text-frost">{formatPrice(active.revenue)} collected</p>
                <p className="tabular-nums text-mute">{active.orders} order{active.orders === 1 ? '' : 's'}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card p-5">
        <p className="text-xs uppercase tracking-wide text-dim">Best sellers · {days} days</p>
        {top.length === 0 ? (
          <p className="mt-4 text-sm text-dim">No confirmed orders in this period.</p>
        ) : (
          <ol className="mt-3 divide-y divide-line">
            {top.map((p, i) => (
              <li key={p.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate text-frost"><span className="mr-2 font-mono text-dim">{i + 1}</span>{p.name}</span>
                <span className="shrink-0 tabular-nums text-mute">{p.units} sold</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
