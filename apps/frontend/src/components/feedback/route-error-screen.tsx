import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button } from '@/components/ui/button';
import { env } from '@/configs/env';
import { NotFoundScreen } from './not-found-screen';
import { StatusScreen } from './status-screen';

/** Router errorElement: catches render crashes and failed lazy chunks anywhere below the root. */
export function RouteErrorScreen() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundScreen />;

  const message = error instanceof Error ? error.message : String(error);
  const isChunkError = /dynamically imported module|Loading chunk/i.test(message);

  return (
    <StatusScreen
      code={isChunkError ? 'Update available' : 'Unexpected error'}
      title={isChunkError ? 'A new version is available' : 'Something went wrong on this page'}
      description={
        isChunkError
          ? 'Reload to get the latest version of the app.'
          : 'Reload the page to try again. If it keeps happening, contact support with the details below.'
      }
      actions={<Button onClick={() => window.location.reload()}>Reload page</Button>}
    >
      {env.isDev && !isChunkError && (
        <pre className="max-h-64 overflow-auto rounded-md bg-surface-sunken p-4 font-mono text-code text-ink-muted">
          {error instanceof Error ? (error.stack ?? message) : message}
        </pre>
      )}
    </StatusScreen>
  );
}
