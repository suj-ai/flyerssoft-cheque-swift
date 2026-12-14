import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';
import { type SessionRole, useSessionStore } from '@/lib/auth/session-store';

/** Renders children only for the given roles; others see a "no access" state inside the app shell. */
export function RoleGuard({ roles, children }: { roles: SessionRole[]; children: ReactNode }) {
  const role = useSessionStore((state) => state.user?.role);

  if (!role || !roles.includes(role)) {
    return (
      <EmptyState
        title="You do not have access to this page"
        description="Ask a workspace admin if you need it."
        action={
          <Button variant="secondary" asChild>
            <Link to="/">Back to overview</Link>
          </Button>
        }
      />
    );
  }

  return children;
}
