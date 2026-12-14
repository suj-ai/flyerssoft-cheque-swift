import { type ApiSuccessResponse, ErrorCode, type PaginationMeta } from '@flyers/shared';
import axios, { type AxiosRequestConfig } from 'axios';
import { env } from '@/configs/env';
import { session } from '@/lib/auth/session-store';
import { toApiError } from './api-error';
import { mockAdapter } from './mock-api';

/** Endpoints whose 401 means "wrong credentials", not "session expired". */
const AUTH_ENDPOINTS = ['/auth/login', '/auth/register'];

export const httpClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  ...(env.apiMock && { adapter: mockAdapter }),
});

httpClient.interceptors.request.use((config) => {
  const token = session.getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error);
    const url = axios.isAxiosError(error) ? (error.config?.url ?? '') : '';
    const isAuthEndpoint = AUTH_ENDPOINTS.some((endpoint) => url.endsWith(endpoint));

    // A signed-in request was rejected: end the session; the global dialog explains why.
    if (
      session.isAuthenticated() &&
      !isAuthEndpoint &&
      (apiError.code === ErrorCode.TOKEN_EXPIRED || apiError.code === ErrorCode.UNAUTHORIZED)
    ) {
      session.markExpired();
    }

    return Promise.reject(apiError);
  },
);

export interface ApiResult<T, M = undefined> {
  data: T;
  message: string;
  meta: M;
}

export type Paginated<T> = ApiResult<T[], PaginationMeta>;

async function send<T, M = undefined>(config: AxiosRequestConfig): Promise<ApiResult<T, M>> {
  const response = await httpClient.request<ApiSuccessResponse<T, M>>(config);
  const { data, message, meta } = response.data;
  return { data, message, meta: meta as M };
}

/**
 * Typed API helpers. They unwrap the success envelope and always reject with an ApiError.
 * Feature `apis/` files call these; components never call axios directly.
 */
export const api = {
  get: <T, M = undefined>(url: string, config?: AxiosRequestConfig) =>
    send<T, M>({ ...config, method: 'GET', url }),
  post: <T, M = undefined>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    send<T, M>({ ...config, method: 'POST', url, data: body }),
  put: <T, M = undefined>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    send<T, M>({ ...config, method: 'PUT', url, data: body }),
  patch: <T, M = undefined>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    send<T, M>({ ...config, method: 'PATCH', url, data: body }),
  delete: <T, M = undefined>(url: string, config?: AxiosRequestConfig) =>
    send<T, M>({ ...config, method: 'DELETE', url }),
};
