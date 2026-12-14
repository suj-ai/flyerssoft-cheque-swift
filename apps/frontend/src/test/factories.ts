import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { type ApiErrorResponse, ErrorCode } from '@flyers/shared';
import { ApiError } from '@/lib/http/api-error';

/** An AxiosError carrying a backend error envelope, as the HTTP client would receive it. */
export function axiosErrorWithEnvelope(envelope: Partial<ApiErrorResponse>): AxiosError {
  const data: ApiErrorResponse = {
    success: false,
    statusCode: 400,
    errorCode: ErrorCode.BAD_REQUEST,
    message: 'Bad request',
    timestamp: new Date().toISOString(),
    path: '/api/v1/test',
    ...envelope,
  };
  const config = { headers: new AxiosHeaders() };
  const response = {
    data,
    status: data.statusCode,
    statusText: '',
    headers: {},
    config,
  } as AxiosResponse;
  return new AxiosError(data.message, 'ERR_BAD_REQUEST', config, {}, response);
}

export const fieldError = (issues: { field: string; message: string }[]) =>
  new ApiError({
    status: 400,
    code: ErrorCode.VALIDATION_FAILED,
    message: `${issues.length} fields need attention.`,
    details: issues,
  });

export const codeError = (code: ErrorCode, status: number, message = 'Something went wrong.') =>
  new ApiError({ status, code, message });
