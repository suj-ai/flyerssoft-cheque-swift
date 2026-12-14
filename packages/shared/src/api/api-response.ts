import type { ErrorCode } from '../errors/error-codes';

/** Pagination metadata attached to list responses as `meta`. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/** Envelope for every successful API response. */
export interface ApiSuccessResponse<TData = unknown, TMeta = Record<string, unknown>> {
  success: true;
  statusCode: number;
  message: string;
  data: TData;
  meta?: TMeta;
  timestamp: string;
}

/** One field-level validation problem. `field` is a dot path, e.g. `address.city`. */
export interface FieldIssue {
  field: string;
  message: string;
}

/** Envelope for every error API response. */
export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  /** `FieldIssue[]` for validation and duplicate-key errors; free-form otherwise. */
  details?: FieldIssue[] | Record<string, unknown>;
  timestamp: string;
  path: string;
  requestId?: string;
}

export type ApiResponse<TData = unknown, TMeta = Record<string, unknown>> =
  ApiSuccessResponse<TData, TMeta> | ApiErrorResponse;

export const isFieldIssueList = (value: unknown): value is FieldIssue[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as FieldIssue).field === 'string' &&
      typeof (item as FieldIssue).message === 'string',
  );

/** Header used to correlate a request across frontend, API logs and error payloads. */
export const REQUEST_ID_HEADER = 'x-request-id';
