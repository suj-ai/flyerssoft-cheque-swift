import type { RouteObject } from 'react-router';
import { AuthGuard } from './guards/auth-guard';
import { RoleGuard } from './guards/role-guard';
import { PrivateShell } from './private-shell';
import type { AppRoute } from './route.types';

const toRouteObject = (route: AppRoute): RouteObject => ({
  path: route.path,
  handle: { title: route.title },
  lazy: async () => {
    const { Component: Page } = await route.lazy();
    if (!route.roles?.length) return { Component: Page };
    const roles = route.roles;
    return {
      Component: () => (
        <RoleGuard roles={roles}>
          <Page />
        </RoleGuard>
      ),
    };
  },
});

/** Private router: every route requires a session and renders inside the authenticated app shell. */
export function buildPrivateRouter(routes: AppRoute[]): RouteObject[] {
  return [
    {
      element: (
        <AuthGuard>
          <PrivateShell routes={routes} />
        </AuthGuard>
      ),
      children: routes.map(toRouteObject),
    },
  ];
}
