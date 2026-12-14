import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ApiSuccessResponse } from '@flyers/shared';
import type { Response } from 'express';
import { map, type Observable } from 'rxjs';
import { RESPONSE_MESSAGE_KEY, SKIP_ENVELOPE_KEY } from '../constants';
import { PaginatedResult } from '../dto/paginated-result';

const DEFAULT_MESSAGES: Record<string, string> = {
  GET: 'Fetched successfully',
  POST: 'Created successfully',
  PUT: 'Updated successfully',
  PATCH: 'Updated successfully',
  DELETE: 'Deleted successfully',
};

/**
 * Wraps every successful response in the standard envelope:
 * { success: true, statusCode, message, data, meta?, timestamp }
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiSuccessResponse<unknown> | T> {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessResponse<unknown> | T> {
    if (context.getType() !== 'http') return next.handle();

    const targets = [context.getHandler(), context.getClass()];
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_ENVELOPE_KEY, targets);
    if (skip) return next.handle();

    const http = context.switchToHttp();
    const method = http.getRequest<{ method: string }>().method;
    const response = http.getResponse<Response>();
    const message =
      this.reflector.getAllAndOverride<string>(RESPONSE_MESSAGE_KEY, targets) ??
      DEFAULT_MESSAGES[method] ??
      'OK';

    return next.handle().pipe(
      map((payload) => {
        if (payload instanceof StreamableFile) return payload;

        const isPaginated = payload instanceof PaginatedResult;
        return {
          success: true as const,
          statusCode: response.statusCode,
          message,
          data: isPaginated ? payload.items : (payload ?? null),
          ...(isPaginated && { meta: { ...payload.meta } }),
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
