import logoOnDark from '@/assets/brand/flyers-soft-logo-on-dark.svg';
import logo from '@/assets/brand/flyers-soft-logo.svg';
import markOnDark from '@/assets/brand/mark-on-dark.svg';
import mark from '@/assets/brand/mark.svg';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  /** `full` = bird + wordmark (min 80px wide). `mark` = bird alone, for anything smaller. */
  variant?: 'full' | 'mark';
  /** `auto` follows the theme. `on-dark` always uses the light-on-dark file (the aubergine brand plate). */
  tone?: 'auto' | 'on-dark';
  className?: string;
}

/**
 * The original Flyers Soft logo, unchanged. Never recolour, redraw, outline or add effects.
 * Keep clear space of at least the cap height of the "F".
 */
export function BrandLogo({ variant = 'full', tone = 'auto', className }: BrandLogoProps) {
  const [light, dark] = variant === 'full' ? [logo, logoOnDark] : [mark, markOnDark];
  const size = variant === 'full' ? 'h-8 w-auto min-w-20' : 'size-7';

  if (tone === 'on-dark') {
    return (
      <span className={cn('inline-flex shrink-0', className)}>
        <img src={dark} alt="Flyers Soft" className={size} />
      </span>
    );
  }

  return (
    <span className={cn('inline-flex shrink-0', className)}>
      <img src={light} alt="Flyers Soft" className={cn(size, 'dark:hidden')} />
      <img src={dark} alt="Flyers Soft" className={cn(size, 'hidden dark:block')} />
    </span>
  );
}

/** Product lock-up: Flyers Soft logo | Cheque Swift. */
export function ProductLockup({
  tone = 'auto',
  className,
}: {
  tone?: 'auto' | 'on-dark';
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <BrandLogo tone={tone} />
      <span
        aria-hidden
        className={cn('h-6 w-px', tone === 'on-dark' ? 'bg-panel-ink-muted/40' : 'bg-line-strong')}
      />
      <span
        className={cn(
          'text-body-lg font-semibold tracking-[-0.015em] whitespace-nowrap',
          tone === 'on-dark' ? 'text-panel-ink-strong' : 'text-ink',
        )}
      >
        Cheque Swift
      </span>
    </span>
  );
}
