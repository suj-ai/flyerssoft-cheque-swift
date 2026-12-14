import { type ErrorCode } from './error-codes';

export interface ErrorDefinition {
  /** HTTP status the API responds with for this code. */
  status: number;
  /** Default, user-safe message. Says what happened and what to do next. */
  message: string;
}

/**
 * Default HTTP status and message for every error code.
 * The backend uses it to build responses; the frontend uses it as fallback copy.
 */
export const ERROR_DEFINITIONS: Record<ErrorCode, ErrorDefinition> = {
  BAD_REQUEST: {
    status: 400,
    message: 'The request could not be processed. Check it and try again.',
  },
  VALIDATION_FAILED: { status: 400, message: 'Some fields need attention.' },
  INVALID_ID: { status: 400, message: 'That identifier is not valid.' },
  UNAUTHORIZED: { status: 401, message: 'Sign in to continue.' },
  TOKEN_EXPIRED: { status: 401, message: 'Your session has expired. Sign in again to continue.' },
  FORBIDDEN: { status: 403, message: 'You do not have access to this action.' },
  NOT_FOUND: { status: 404, message: 'We could not find what you were looking for.' },
  ROUTE_NOT_FOUND: { status: 404, message: 'This endpoint does not exist.' },
  CONFLICT: {
    status: 409,
    message: 'This change conflicts with the current state. Refresh and try again.',
  },
  DUPLICATE_RESOURCE: { status: 409, message: 'A record with these details already exists.' },
  PAYLOAD_TOO_LARGE: { status: 413, message: 'The request is too large. Send a smaller payload.' },
  RATE_LIMITED: { status: 429, message: 'Too many requests. Wait a moment and try again.' },
  REQUEST_TIMEOUT: { status: 408, message: 'The request took too long. Try again.' },
  INTERNAL_ERROR: {
    status: 500,
    message: 'Something went wrong on our side. Try again in a moment.',
  },
  SERVICE_UNAVAILABLE: {
    status: 503,
    message: 'The service is temporarily unavailable. Try again shortly.',
  },
  EXTERNAL_SERVICE_ERROR: {
    status: 502,
    message: 'A connected service did not respond. Try again shortly.',
  },
  NETWORK_ERROR: {
    status: 0,
    message: 'You appear to be offline. Check your connection and try again.',
  },
  AUTH_INVALID_CREDENTIALS: { status: 401, message: 'That email and password do not match.' },
  AUTH_ACCOUNT_SUSPENDED: {
    status: 403,
    message: 'This account is suspended. Contact your administrator.',
  },
  USER_NOT_FOUND: { status: 404, message: 'That user does not exist.' },
  USER_EMAIL_TAKEN: { status: 409, message: 'An account with this email already exists.' },
};

export const getErrorDefinition = (code: ErrorCode): ErrorDefinition => ERROR_DEFINITIONS[code];
