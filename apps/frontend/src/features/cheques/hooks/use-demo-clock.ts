import { useEffect, useState } from 'react';
import { demoNow } from '../apis/cheques.fixtures';

/** The demo clock (14:28 GST on the demo day, ticking). Re-renders every 30 s for SLA countdowns. */
export function useDemoClock(intervalMs = 30_000): string {
  const [now, setNow] = useState(() => demoNow().toISOString());
  useEffect(() => {
    const timer = setInterval(() => setNow(demoNow().toISOString()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
