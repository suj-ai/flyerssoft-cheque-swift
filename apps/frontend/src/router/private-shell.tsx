import { type NavItem, PrivateLayout } from '@/components/layout/private-layout';
import { useLogout } from '@/features/auth';
import { useSessionStore } from '@/lib/auth/session-store';
import type { AppRoute } from './route.types';

/** Authenticated app shell: builds the nav from route metadata, filtered by the user's role. */
export function PrivateShell({ routes }: { routes: AppRoute[] }) {
  const user = useSessionStore((state) => state.user);
  const onSignOut = useLogout();

  const navItems: NavItem[] = routes
    .filter((route) => route.nav && (!route.roles || (user && route.roles.includes(user.role))))
    .sort((a, b) => (a.nav?.order ?? 0) - (b.nav?.order ?? 0))
    .map((route) => ({ to: route.path, label: route.nav!.label, icon: route.nav!.icon }));

  return <PrivateLayout navItems={navItems} user={user} onSignOut={onSignOut} />;
}
