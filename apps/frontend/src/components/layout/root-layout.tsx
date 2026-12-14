import { useEffect } from 'react';
import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import { GlobalErrorDialog } from '@/components/feedback/global-error-dialog';
import { RouteProgress } from '@/components/feedback/route-progress';
import { Toaster } from '@/components/ui/sonner';
import { env } from '@/configs/env';

interface RouteHandle {
  title?: string;
}

/** Top of the route tree: global popups, route progress, scroll restoration and document titles. */
export function RootLayout() {
  const matches = useMatches();
  const title = [...matches]
    .reverse()
    .find((match) => (match.handle as RouteHandle | undefined)?.title)?.handle as
    RouteHandle | undefined;

  useEffect(() => {
    document.title = title?.title ? `${title.title} · ${env.appName}` : env.appName;
  }, [title?.title]);

  return (
    <>
      <RouteProgress />
      <Outlet />
      <GlobalErrorDialog />
      <Toaster />
      <ScrollRestoration />
    </>
  );
}
