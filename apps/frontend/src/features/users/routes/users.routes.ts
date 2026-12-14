import { UsersIcon } from 'lucide-react';
import { type AppRoute, lazyPage } from '@/router/route.types';

export const usersRoutes: AppRoute[] = [
  {
    path: '/users',
    access: 'private',
    title: 'Users',
    nav: { label: 'Users', icon: UsersIcon, order: 20 },
    lazy: lazyPage(() => import('../pages/users-list-page'), 'UsersListPage'),
  },
  {
    path: '/users/:id',
    access: 'private',
    title: 'User profile',
    lazy: lazyPage(() => import('../pages/user-detail-page'), 'UserDetailPage'),
  },
];
