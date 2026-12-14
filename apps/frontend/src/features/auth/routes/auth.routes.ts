import { type AppRoute, lazyPage } from '@/router/route.types';

export const authRoutes: AppRoute[] = [
  {
    path: '/login',
    access: 'guest',
    title: 'Sign in',
    lazy: lazyPage(() => import('../pages/login-page'), 'LoginPage'),
  },
  {
    path: '/register',
    access: 'guest',
    title: 'Create account',
    lazy: lazyPage(() => import('../pages/register-page'), 'RegisterPage'),
  },
];
