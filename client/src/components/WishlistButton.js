'use client';

import { useState } from 'react';
import { useWishlist } from '@/context/WishlistContext';
import useHydrated from '@/lib/useHydrated';
import { HeartIcon } from './icons';

export default function WishlistButton({ product, variant = 'icon', className = '' }) {
  const { has, toggle } = useWishlist();
  const hydrated = useHydrated();
  const saved = hydrated && has(product._id);
  const [pulse, setPulse] = useState(false);
  const label = saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`;

  async function onClick(e) {
    e.preventDefault();
    e.stopPropagation();
    const now = await toggle(product._id);
    if (now) {
      setPulse(true);
      setTimeout(() => setPulse(false), 500);
    }
  }

  if (variant === 'button') {
    return (
      <button type="button" onClick={onClick} aria-pressed={saved} aria-label={label} className={`btn-secondary h-14 gap-2 px-6 ${className}`}>
        <HeartIcon size={18} filled={saved} className={saved ? 'text-rose-300' : ''} />
        {saved ? 'Saved' : 'Save for later'}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={label}
      className={`glass grid h-10 w-10 place-items-center rounded-full transition-transform duration-300 hover:scale-110 ${pulse ? 'scale-125' : ''} ${saved ? 'text-rose-300' : 'text-frost'} ${className}`}
    >
      <HeartIcon size={18} filled={saved} />
    </button>
  );
}
