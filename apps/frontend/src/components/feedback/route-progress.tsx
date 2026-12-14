import { useNavigation } from 'react-router';

/**
 * Boot hairline: a 2px violet line that scales across the top edge while a route
 * (and its lazy chunk) loads. Transform only; never blocks content. Frozen under reduced motion.
 */
export function RouteProgress() {
  const navigation = useNavigation();
  if (navigation.state === 'idle') return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left animate-boot bg-action"
    />
  );
}
