import {
  type ApiErrorResponse,
  ErrorCode,
  type FieldIssue,
  getErrorDefinition,
  isErrorCode,
  isFieldIssueList,
} from '@flyers/shared';
import { isAxiosError } from 'axios';

/**
 * The one error type the app deals with. Every failure (API error envelope, network outage,
 * timeout, unexpected crash) is normalized into an ApiError by the HTTP client.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: ApiErrorResponse['details'];
  readonly requestId?: string;
  readonly path?: string;

  constructor(init: {
    status: number;
    code: ErrorCode;
    message: string;
    details?: ApiErrorResponse['details'];
    requestId?: string;
    path?: string;
    cause?: unknown;
  }) {
    super(init.message, { cause: init.cause });
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.requestId = init.requestId;
    this.path = init.path;
  }

  /** Field-level issues (validation or duplicate-key errors), or an empty list. */
  get fieldIssues(): FieldIssue[] {
    return isFieldIssueList(this.details) ? this.details : [];
  }

  get hasFieldIssues(): boolean {
    return this.fieldIssues.length > 0;
  }

  get isNetworkError(): boolean {
    return this.code === ErrorCode.NETWORK_ERROR;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

const isErrorEnvelope = (data: unknown): data is ApiErrorResponse =>
  typeof data === 'object' &&
  data !== null &&
  (data as ApiErrorResponse).success === false &&
  isErrorCode((data as ApiErrorResponse).errorCode);

const fromCode = (code: ErrorCode, cause?: unknown, status?: number) =>
  new ApiError({
    status: status ?? getErrorDefinition(code).status,
    code,
    message: getErrorDefinition(code).message,
    cause,
  });

/** Converts anything thrown into an ApiError. Safe to call on an ApiError (returns it unchanged). */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (isAxiosError(error)) {
    const data: unknown = error.response?.data;

    if (isErrorEnvelope(data)) {
      return new ApiError({
        status: data.statusCode,
        code: data.errorCode,
        message: data.message,
        details: data.details,
        requestId: data.requestId,
        path: data.path,
        cause: error,
      });
    }

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return fromCode(ErrorCode.REQUEST_TIMEOUT, error);
    }

    // No response at all: offline, DNS, CORS or the API is down
    if (!error.response) return fromCode(ErrorCode.NETWORK_ERROR, error);

    // A response that is not our envelope (proxy error page, gateway timeout…)
    const status = error.response.status;
    const code =
      status === 502 || status === 503 || status === 504
        ? ErrorCode.SERVICE_UNAVAILABLE
        : status >= 500
          ? ErrorCode.INTERNAL_ERROR
          : ErrorCode.BAD_REQUEST;
    return fromCode(code, error, status);
  }

  return new ApiError({
    status: 0,
    code: ErrorCode.INTERNAL_ERROR,
    message:
      error instanceof Error ? error.message : getErrorDefinition(ErrorCode.INTERNAL_ERROR).message,
    cause: error,
  });
}
