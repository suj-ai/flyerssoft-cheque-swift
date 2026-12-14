import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { presentError } from '@/lib/errors/present-error';
import { type ApiError, toApiError } from '@/lib/http/api-error';

/**
 * How a query or mutation's errors reach the user.
 * - `global` (default): every error pops up globally (toast or blocking dialog).
 * - `fields`: field-level validation issues are shown inline by the form (applyServerErrors);
 *   anything else pops up globally. Use for forms.
 * - `manual`: the component shows errors itself; only blocking errors pop up globally.
 */
export type ErrorMode = 'global' | 'fields' | 'manual';

export interface AppQueryMeta extends Record<string, unknown> {
  errorMode?: Exclude<ErrorMode, 'fields'>;
}

export interface AppMutationMeta extends Record<string, unknown> {
  errorMode?: ErrorMode;
  /** Shows a success toast when the mutation resolves. */
  successMessage?: string;
}

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError;
    queryMeta: AppQueryMeta;
    mutationMeta: AppMutationMeta;
  }
}

const MAX_RETRIES = 2;

function routeError(error: unknown, mode: ErrorMode = 'global'): void {
  const apiError = toApiError(error);
  if (mode === 'manual') return presentError(apiError, { blockingOnly: true });
  if (mode === 'fields' && apiError.hasFieldIssues)
    return presentError(apiError, { blockingOnly: true });
  presentError(apiError);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => routeError(error, query.meta?.errorMode),
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) =>
        routeError(error, mutation.meta?.errorMode),
      onSuccess: (_data, _variables, _context, mutation) => {
        if (mutation.meta?.successMessage) toast.success(mutation.meta.successMessage);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Retry only what can succeed on retry: network blips and 5xx. Never 4xx.
        retry: (failureCount, error) => {
          const apiError = toApiError(error);
          return (apiError.isNetworkError || apiError.isServerError) && failureCount < MAX_RETRIES;
        },
      },
      mutations: { retry: false },
    },
  });
}

export const queryClient = createQueryClient();
