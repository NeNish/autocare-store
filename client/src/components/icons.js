// Line icons (24px grid, 1.6 stroke) used across the store
const base = (size) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false',
});

export const CartIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M3 4h2.2l2.1 10.2a1.6 1.6 0 0 0 1.6 1.3h8.4a1.6 1.6 0 0 0 1.6-1.2L20.5 8H6.1" />
    <circle cx="9.5" cy="19.5" r="1.3" />
    <circle cx="17" cy="19.5" r="1.3" />
  </svg>
);
export const UserIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="8.2" r="3.7" />
    <path d="M4.5 20c1.3-3.6 4.2-5.4 7.5-5.4s6.2 1.8 7.5 5.4" />
  </svg>
);
export const HeartIcon = ({ size = 22, filled = false, ...p }) => (
  <svg {...base(size)} fill={filled ? 'currentColor' : 'none'} {...p}>
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />
  </svg>
);
export const HomeIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
  </svg>
);
export const ExploreIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m15.5 8.5-2 5-5 2 2-5z" />
  </svg>
);
export const OrdersIcon = ({ size = 22, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M4 7.5 12 3.5l8 4v9L12 20.5l-8-4z" />
    <path d="m4 7.5 8 4 8-4M12 11.5v9" />
  </svg>
);
export const TruckIcon = ({ size = 20, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M3 6.5h10.5v9H3zM13.5 9.5h4l3 3v3h-7" />
    <circle cx="7" cy="17.5" r="1.6" />
    <circle cx="17" cy="17.5" r="1.6" />
  </svg>
);
export const BoltIcon = ({ size = 20, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M13 3 5 13.5h6l-1 7.5 8-10.5h-6z" />
  </svg>
);
export const PinIcon = ({ size = 20, ...p }) => (
  <svg {...base(size)} {...p}>
    <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
    <circle cx="12" cy="10" r="2.3" />
  </svg>
);

export function StarIcon({ size = 14, fill = 1 }) {
  // fill: 0..1 portion of the star filled
  const id = `s${Math.round(fill * 100)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id}>
          <stop offset={`${fill * 100}%`} stopColor="#8fd0ff" />
          <stop offset={`${fill * 100}%`} stopColor="#8fd0ff" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill={`url(#${id})`} />
    </svg>
  );
}
