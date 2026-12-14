import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useSessionStore } from '@/lib/auth/session-store';
import { useErrorDialogStore } from '@/lib/errors/error-dialog-store';
import { getErrorPresentation } from '@/lib/errors/error-presentation';
import { ApiError } from '@/lib/http/api-error';

/**
 * The global blocking-error popup (shadcn AlertDialog). Mounted once in RootLayout, inside the router.
 * Opened by presentError() for: session expired, offline, service unavailable.
 */
export function GlobalErrorDialog() {
  const current = useErrorDialogStore((state) => state.current);
  const close = useErrorDialogStore((state) => state.close);
  const open = useErrorDialogStore((state) => state.open);
  const expired = useSessionStore((state) => state.expired);
  const signOut = useSessionStore((state) => state.signOut);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  // A 401 can end the session outside React Query too; surface it the same way.
  useEffect(() => {
    if (!expired) return;
    const presentation = getErrorPresentation(
      new ApiError({ status: 401, code: 'TOKEN_EXPIRED', message: 'Session expired' }),
    );
    if (presentation.channel === 'dialog') open(presentation.dialog);
  }, [expired, open]);

  if (!current) return null;

  const isSession = current.kind === 'session-expired';

  const handlePrimary = () => {
    close();
    if (isSession) {
      signOut();
      queryClient.clear();
      void navigate('/login', { replace: true, state: { from: location.pathname } });
    } else {
      void queryClient.refetchQueries({ type: 'active' });
    }
  };

  return (
    <AlertDialog open onOpenChange={(isOpen) => !isOpen && !isSession && close()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{current.title}</AlertDialogTitle>
          <AlertDialogDescription>{current.description}</AlertDialogDescription>
          {current.requestId && (
            <p className="font-mono text-code text-ink-subtle">Reference: {current.requestId}</p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          {!isSession && <AlertDialogCancel onClick={close}>Dismiss</AlertDialogCancel>}
          <AlertDialogAction onClick={handlePrimary}>
            {isSession ? 'Sign in again' : 'Try again'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
