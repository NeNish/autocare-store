'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import useHydrated from '@/lib/useHydrated';
import { CartIcon, ExploreIcon, HomeIcon, OrdersIcon, UserIcon } from './icons';

// App-style navigation for phones and tablets
export default function BottomNav() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { user } = useAuth();
  const { count } = useCart();
  const signedIn = hydrated && user;
  const items = [
    { href: '/', label: 'Home', Icon: HomeIcon, match: (p) => p === '/' },
    { href: '/products', label: 'Explore', Icon: ExploreIcon, match: (p) => p.startsWith('/products') || p === '/fit' || p === '/simulator' },
    { href: '/cart', label: 'Cart', Icon: CartIcon, match: (p) => p === '/cart' || p === '/checkout', badge: hydrated ? count : 0 },
    { href: signedIn ? '/account/orders' : '/login?next=/account/orders', label: 'Orders', Icon: OrdersIcon, match: (p) => p.startsWith('/account/orders') },
    { href: signedIn ? '/account' : '/login?next=/account', label: 'Profile', Icon: UserIcon, match: (p) => p === '/account' || p.startsWith('/account/') && !p.startsWith('/account/orders') || p === '/login' || p === '/register' },
  ];
  if (pathname.startsWith('/admin')) return null;

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-obsidian/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {items.map(({ href, label, Icon, match, badge }) => {
          const active = match(pathname);
          return (
            <li key={label}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-1 text-[10px] uppercase tracking-[0.14em] transition-colors ${active ? 'text-accent-light' : 'text-mute'}`}
              >
                <span className="relative">
                  <Icon size={22} />
                  {badge > 0 && (
                    <span aria-label={`${badge} in cart`} className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-light px-1 text-[9px] font-semibold tracking-normal text-obsidian">
                      {badge}
                    </span>
                  )}
                </span>
                {label}
                {active && <span aria-hidden="true" className="absolute top-0 h-px w-8 bg-accent" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
