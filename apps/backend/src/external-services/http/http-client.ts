import { ErrorCode } from '@flyers/shared';
import type { PinoLogger } from 'nestjs-pino';
import { AppException } from '../../common/errors/app.exception';

export interface HttpClientOptions {
  /** Name used in logs and error details, e.g. "resend". */
  service: string;
  baseUrl: string;
  timeoutMs: number;
  headers?: Record<string, string>;
  logger: PinoLogger;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
}

/**
 * Minimal fetch wrapper every third-party SDK-less integration builds on.
 * Adds timeouts, structured logs and maps any failure to EXTERNAL_SERVICE_ERROR,
 * so a vendor outage never leaks vendor internals to API clients.
 */
export class HttpClient {
  constructor(private readonly options: HttpClientOptions) {}

  async request<T>(
    path: string,
    { method = 'GET', body, headers, query }: RequestOptions = {},
  ): Promise<T> {
    const url = new URL(path, this.options.baseUrl);
    Object.entries(query ?? {}).forEach(([key, value]) => {
      if (value !== undefined) url.searchParams.set(key, String(value));
    });

    const startedAt = performance.now();
    const log = { service: this.options.service, method, url: url.pathname };

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...this.options.headers, ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      this.options.logger.error({ ...log, err: error }, 'External request failed');
      throw new AppException(ErrorCode.EXTERNAL_SERVICE_ERROR, {
        details: { service: this.options.service },
        cause: error,
      });
    }

    const durationMs = Math.round(performance.now() - startedAt);
    const text = await response.text();
    const payload: unknown = text ? safeJson(text) : null;

    if (!response.ok) {
      this.options.logger.error(
        { ...log, status: response.status, durationMs, payload },
        'External request rejected',
      );
      throw new AppException(ErrorCode.EXTERNAL_SERVICE_ERROR, {
        details: { service: this.options.service, status: response.status },
      });
    }

    this.options.logger.debug(
      { ...log, status: response.status, durationMs },
      'External request completed',
    );
    return payload as T;
  }
}

const safeJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};
