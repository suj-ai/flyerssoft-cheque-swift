import type { LucideIcon } from 'lucide-react';
import type { ComponentType } from 'react';
import type { SessionRole } from '@/lib/auth/session-store';

/**
 * - `public`  anyone (marketing, docs, status pages)
 * - `guest`   only signed-out visitors (login, register); signed-in users are redirected home
 * - `private` only signed-in users, inside the authenticated app shell
 */
export type RouteAccess = 'public' | 'guest' | 'private';

export type PageModuleLoader = () => Promise<{ Component: ComponentType }>;

/** What every feature's `routes/` file exports. The router turns these into React Router objects. */
export interface AppRoute {
  /** Absolute path, e.g. `/users/:id`. Use `/` for the private home. */
  path: string;
  access: RouteAccess;
  /** Lazy page loader: keeps each page in its own chunk. Build it with `lazyPage`. */
  lazy: PageModuleLoader;
  /** Restrict a private route to roles. Others see a "no access" screen. */
  roles?: SessionRole[];
  /** Document title (suffixed with the app name). */
  title?: string;
  /** Show in the private app navigation. */
  nav?: { label: string; icon: LucideIcon; order: number };
}

/**
 * Turns a page module import into a lazy route loader:
 *   lazy: lazyPage(() => import('../pages/users-list-page'), 'UsersListPage')
 */
export function lazyPage<TModule extends Record<string, unknown>>(
  loader: () => Promise<TModule>,
  exportName: keyof TModule & string,
): PageModuleLoader {
  return async () => {
    const module = await loader();
    return { Component: module[exportName] as ComponentType };
  };
}
