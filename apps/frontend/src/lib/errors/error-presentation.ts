import { ErrorCode } from '@flyers/shared';
import { useSessionStore } from '@/lib/auth/session-store';
import type { ApiError } from '@/lib/http/api-error';
import type { BlockingError } from './error-dialog-store';

export type ErrorPresentation =
  | { channel: 'dialog'; dialog: BlockingError }
  | { channel: 'toast'; id: string; title: string; description?: string };

/**
 * Errors that stop the user from continuing. They open the global AlertDialog
 * even when a form handles its own errors.
 */
export function isBlockingError(error: ApiError): boolean {
  if (error.code === ErrorCode.NETWORK_ERROR || error.code === ErrorCode.SERVICE_UNAVAILABLE)
    return true;
  if (error.code === ErrorCode.TOKEN_EXPIRED) return true;
  // UNAUTHORIZED is blocking only when it ended an active session (the HTTP client marked it expired)
  return error.code === ErrorCode.UNAUTHORIZED && useSessionStore.getState().expired;
}

/** Decides how an ApiError is shown. Copy follows the brand voice: what happened, what to do. */
export function getErrorPresentation(error: ApiError): ErrorPresentation {
  if (isBlockingError(error)) {
    switch (error.code) {
      case ErrorCode.NETWORK_ERROR:
        return {
          channel: 'dialog',
          dialog: {
            kind: 'network',
            title: 'You appear to be offline',
            description: 'We could not reach the server. Check your connection, then try again.',
          },
        };
      case ErrorCode.SERVICE_UNAVAILABLE:
        return {
          channel: 'dialog',
          dialog: {
            kind: 'unavailable',
            title: 'Service temporarily unavailable',
            description: 'The service is not responding right now. Try again in a moment.',
            requestId: error.requestId,
          },
        };
      default:
        return {
          channel: 'dialog',
          dialog: {
            kind: 'session-expired',
            title: 'Your session has expired',
            description:
              'For your security you were signed out. Sign in again to pick up where you left off.',
          },
        };
    }
  }

  const description =
    error.isServerError && error.requestId ? `Reference: ${error.requestId}` : undefined;

  if (error.code === ErrorCode.VALIDATION_FAILED && error.hasFieldIssues) {
    return {
      channel: 'toast',
      id: `${error.code}:${error.path ?? ''}`,
      title: error.message,
      description: error.fieldIssues
        .slice(0, 3)
        .map((issue) => issue.message)
        .join(' '),
    };
  }

  return {
    channel: 'toast',
    id: `${error.code}:${error.message}`,
    title: error.message,
    description,
  };
}
