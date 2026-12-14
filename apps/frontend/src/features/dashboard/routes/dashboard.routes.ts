import { LayoutDashboardIcon } from 'lucide-react';
import { type AppRoute, lazyPage } from '@/router/route.types';

export const dashboardRoutes: AppRoute[] = [
  {
    path: '/',
    access: 'private',
    title: 'Overview',
    nav: { label: 'Overview', icon: LayoutDashboardIcon, order: 10 },
    lazy: lazyPage(() => import('../pages/dashboard-page'), 'DashboardPage'),
  },
];
