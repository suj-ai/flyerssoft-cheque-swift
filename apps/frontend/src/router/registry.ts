import { authRoutes } from '@/features/auth';
import { chequesRoutes } from '@/features/cheques';
import { dashboardRoutes } from '@/features/dashboard';
import { usersRoutes } from '@/features/users';
import type { AppRoute } from './route.types';

/**
 * Every route in the app, collected from each feature's barrel (`@/features/<name>`).
 * To add a feature's pages: export `<feature>Routes` from its index.ts and spread it here.
 */
export const appRoutes: AppRoute[] = [
  ...authRoutes,
  ...dashboardRoutes,
  ...chequesRoutes,
  ...usersRoutes,
];

export const publicRoutes = appRoutes.filter((route) => route.access !== 'private');
export const privateRoutes = appRoutes.filter((route) => route.access === 'private');
