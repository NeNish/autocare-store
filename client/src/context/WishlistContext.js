'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clientApi } from '@/lib/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

// Wishlist / save for later, stored on the account so it follows the customer across devices
export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const router = useRouter();
  const [ids, setIds] = useState([]);
  const userId = user?._id;

  useEffect(() => {
    if (!userId) return;
    let live = true;
    clientApi('/me/wishlist')
      .then((d) => live && setIds(d.ids.map(String)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [userId]);

  const saved = useMemo(() => (userId ? ids : []), [userId, ids]);
  const has = useCallback((id) => saved.includes(String(id)), [saved]);

  const toggle = useCallback(
    async (productId) => {
      if (!userId) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return false;
      }
      const id = String(productId);
      const was = ids.includes(id);
      setIds((list) => (was ? list.filter((x) => x !== id) : [id, ...list]));
      try {
        if (was) await clientApi(`/me/wishlist/${id}`, { method: 'DELETE' });
        else await clientApi('/me/wishlist', { method: 'POST', body: { product: id } });
        return !was;
      } catch {
        setIds((list) => (was ? [id, ...list] : list.filter((x) => x !== id)));
        return was;
      }
    },
    [userId, ids, router]
  );

  const value = useMemo(() => ({ ids: saved, has, toggle, count: saved.length }), [saved, has, toggle]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
