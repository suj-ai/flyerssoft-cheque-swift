import { createBrowserRouter } from 'react-router';
import { NotFoundScreen } from '@/components/feedback/not-found-screen';
import { PageSkeleton } from '@/components/feedback/page-skeleton';
import { RouteErrorScreen } from '@/components/feedback/route-error-screen';
import { RootLayout } from '@/components/layout/root-layout';
import { buildPrivateRouter } from './private-router';
import { buildPublicRouter } from './public-router';
import { privateRoutes, publicRoutes } from './registry';

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorScreen />,
    hydrateFallbackElement: <PageSkeleton />,
    children: [
      ...buildPublicRouter(publicRoutes),
      ...buildPrivateRouter(privateRoutes),
      { path: '*', element: <NotFoundScreen />, handle: { title: 'Not found' } },
    ],
  },
]);
