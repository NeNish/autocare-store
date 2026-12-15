import { StarIcon } from './icons';

// Read-only star rating. Shows "No reviews yet" when there are none, never a made-up score.
export default function StarRating({ value = 0, count = 0, size = 14, showCount = true, className = '' }) {
  if (!count) {
    return <p className={`text-[12px] text-dim ${className}`}>No reviews yet</p>;
  }
  return (
    <p className={`flex items-center gap-2 ${className}`}>
      <span className="flex items-center gap-0.5" role="img" aria-label={`Rated ${value} out of 5 from ${count} review${count === 1 ? '' : 's'}`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <StarIcon key={i} size={size} fill={Math.max(0, Math.min(1, value - i))} />
        ))}
      </span>
      <span aria-hidden="true" className="font-mono text-[12px] text-ice">{value.toFixed(1)}</span>
      {showCount && <span aria-hidden="true" className="text-[12px] text-dim">({count})</span>}
    </p>
  );
}
