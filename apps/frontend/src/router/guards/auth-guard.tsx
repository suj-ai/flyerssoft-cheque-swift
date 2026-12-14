import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useMe } from '@/features/auth';
import { useSessionStore } from '@/lib/auth/session-store';

/**
 * Private routes only. Signed-out visitors go to /login (and come back after signing in).
 * When a session expires mid-use, the page stays put under the "session expired" dialog
 * instead of jumping away, so nobody loses context.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const token = useSessionStore((state) => state.accessToken);
  const expired = useSessionStore((state) => state.expired);
  const location = useLocation();

  // Re-validates the stored token in the background and refreshes the cached identity.
  useMe();

  if (!token && !expired) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return children;
}
