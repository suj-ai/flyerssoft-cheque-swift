import { cn } from '@/lib/utils';
import { formatMinutes, minutesBetween } from '../types/cheque.format';

/** Review SLA left. Under 30 minutes turns warning, past due turns danger, and the words say so too. */
export function SlaLeft({
  dueAt,
  now,
  className,
}: {
  dueAt?: string;
  now: string;
  className?: string;
}) {
  if (!dueAt) return <span className="text-ink-subtle">–</span>;
  const left = minutesBetween(now, dueAt);
  const tone = left < 0 ? 'text-danger' : left <= 30 ? 'text-warning' : 'text-ink-muted';
  return (
    <span
      className={cn(
        'figures text-small whitespace-nowrap',
        tone,
        left < 0 && 'font-medium',
        className,
      )}
    >
      {left < 0 ? `Overdue ${formatMinutes(left)}` : `${formatMinutes(left)} left`}
    </span>
  );
}
