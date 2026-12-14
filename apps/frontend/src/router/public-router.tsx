import type { RouteObject } from 'react-router';
import { PublicLayout } from '@/components/layout/public-layout';
import { GuestGuard } from './guards/guest-guard';
import type { AppRoute } from './route.types';

const toRouteObject = (route: AppRoute): RouteObject => ({
  path: route.path,
  handle: { title: route.title },
  lazy: async () => {
    const { Component } = await route.lazy();
    return { Component };
  },
});

/**
 * Public router: signed-out pages inside the public shell.
 * `guest` routes (login, register) redirect signed-in users; `public` routes are open to all.
 */
export function buildPublicRouter(routes: AppRoute[]): RouteObject[] {
  const guest = routes.filter((route) => route.access === 'guest');
  const open = routes.filter((route) => route.access === 'public');

  return [
    {
      element: (
        <GuestGuard>
          <PublicLayout />
        </GuestGuard>
      ),
      children: guest.map(toRouteObject),
    },
    { element: <PublicLayout />, children: open.map(toRouteObject) },
  ];
}
