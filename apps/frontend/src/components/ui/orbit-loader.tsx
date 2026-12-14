import { cn } from '@/lib/utils';

interface OrbitLoaderProps {
  /** 16–32px. */
  size?: number;
  /** `current` inherits text colour (inside buttons); `accent` uses the brand accent. */
  tone?: 'current' | 'accent';
  /** Required when the loader stands alone, announced to screen readers. */
  label?: string;
  className?: string;
}

/**
 * Brand micro-loader: one satellite orbits, the diamond core breathes.
 * Never for page or section loads (use Skeleton). Reduced motion freezes it.
 */
export function OrbitLoader({ size = 16, tone = 'current', label, className }: OrbitLoaderProps) {
  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        'relative inline-block shrink-0',
        tone === 'accent' ? 'text-accent-text' : 'text-current',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" className="block">
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth="1.5"
        />
        <g className="origin-center animate-orbit">
          <circle cx="12" cy="3" r="2" fill="currentColor" />
        </g>
        <rect
          x="9.5"
          y="9.5"
          width="5"
          height="5"
          rx="1"
          fill="currentColor"
          className="origin-center rotate-45 animate-core [transform-box:fill-box]"
        />
      </svg>
    </span>
  );
}
