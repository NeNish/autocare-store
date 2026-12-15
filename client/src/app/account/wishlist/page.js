'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import RequireAuth from '@/components/RequireAuth';
import PageShell from '@/components/lux/PageShell';
import ProductArt from '@/components/ProductArt';
import StarRating from '@/components/StarRating';
import AddToCartButton from '@/components/AddToCartButton';
import { useWishlist } from '@/context/WishlistContext';
import { clientApi, errorMessage } from '@/lib/api';
import { formatPrice } from '@/lib/format';

function Saved() {
  const { ids, toggle } = useWishlist();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    clientApi('/me/wishlist')
      .then((d) => setProducts(d.products))
      .catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <p role="alert" className="text-sm text-rose-200">{error}</p>;
  if (!products) return <p className="py-16 text-center text-[11px] uppercase tracking-[0.34em] text-dim">Loading…</p>;
  const shown = products.filter((p) => ids.includes(String(p._id)));
  if (!shown.length) {
    return (
      <div className="flex flex-col items-start gap-8 border-t border-line pt-12">
        <p className="text-[17px] text-mute">Nothing saved yet. Tap the ♡ on any product to keep it here for later.</p>
        <Link href="/products" className="btn-primary">Browse products</Link>
      </div>
    );
  }
  return (
    <ul className="border-t border-line">
      {shown.map((p) => (
        <li key={p._id} className="grid grid-cols-[96px_1fr] gap-6 border-b border-line py-7 sm:grid-cols-[120px_1fr_auto] sm:items-center">
          <Link href={`/products/${p.slug}`} className="block aspect-square overflow-hidden rounded-2xl border border-line">
            <ProductArt product={p} />
          </Link>
          <div className="min-w-0">
            <Link href={`/products/${p.slug}`} className="text-[17px] text-frost hover:text-ice">{p.name}</Link>
            <StarRating value={p.ratingAvg || 0} count={p.ratingCount || 0} className="mt-2" />
            <p className="mt-2 font-mono text-[14px] text-ice">{formatPrice(p.price)}</p>
            {p.stock < 1 && <p className="mt-1 text-[12px] text-rose-200">Out of stock</p>}
          </div>
          <div className="col-span-2 flex flex-wrap items-center gap-4 sm:col-span-1">
            {p.stock > 0 && <AddToCartButton product={p} compact />}
            <button type="button" className="text-[12px] text-mute hover:text-rose-200" onClick={() => toggle(p._id)}>Remove</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function WishlistPage() {
  return (
    <PageShell eyebrow="Saved for later" title="Your" accent="wishlist.">
      <RequireAuth>
        <Saved />
      </RequireAuth>
    </PageShell>
  );
}
