import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { type ApiErrorResponse, ErrorCode, getErrorDefinition, isErrorCode } from '@flyers/shared';
import type { Request } from 'express';
import { PinoLogger } from 'nestjs-pino';
import { appConfig, type AppConfig } from '../../configs/app.config';
import { AppException } from '../errors/app.exception';
import { errorCodeForStatus } from '../errors/http-status-to-error-code';
import { mapMongoError } from './mongo-error.mapper';

interface NormalizedError {
  status: number;
  errorCode: ErrorCode;
  message: string;
  details?: ApiErrorResponse['details'];
}

interface HttpExceptionBody {
  errorCode?: unknown;
  message?: unknown;
  details?: ApiErrorResponse['details'];
}

/**
 * Catches everything thrown in the request pipeline and answers with the standard error envelope:
 * { success: false, statusCode, errorCode, message, details?, timestamp, path, requestId }
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly logger: PinoLogger,
    @Inject(appConfig.KEY) private readonly app: AppConfig,
  ) {
    this.logger.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request & { id?: string }>();

    const normalized = this.normalize(exception, request);
    const body: ApiErrorResponse = {
      success: false,
      statusCode: normalized.status,
      errorCode: normalized.errorCode,
      message: normalized.message,
      ...(normalized.details !== undefined && { details: normalized.details }),
      timestamp: new Date().toISOString(),
      path: httpAdapter.getRequestUrl(request) as string,
      ...(request.id && { requestId: String(request.id) }),
    };

    this.log(exception, body);
    httpAdapter.reply(ctx.getResponse(), body, normalized.status);
  }

  private normalize(exception: unknown, request: Request): NormalizedError {
    // 1. Our own exceptions carry everything already
    if (exception instanceof AppException) {
      return {
        status: exception.getStatus(),
        errorCode: exception.errorCode,
        message: exception.message,
        details: exception.details,
      };
    }

    // 2. Database errors
    const mongo = mapMongoError(exception);
    if (mongo) return this.normalize(mongo, request);

    // 3. Any other Nest HttpException (built-in or third party)
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      const body: HttpExceptionBody =
        typeof response === 'object' && response !== null ? response : {};
      const isUnknownRoute =
        status === HttpStatus.NOT_FOUND && exception.message.startsWith('Cannot ');
      const errorCode = isErrorCode(body.errorCode)
        ? body.errorCode
        : isUnknownRoute
          ? ErrorCode.ROUTE_NOT_FOUND
          : errorCodeForStatus(status);
      const rawMessage = Array.isArray(body.message) ? body.message.join(', ') : body.message;
      const message = isUnknownRoute
        ? `${request.method} ${request.originalUrl} does not exist.`
        : typeof rawMessage === 'string' && rawMessage.length > 0
          ? rawMessage
          : getErrorDefinition(errorCode).message;
      return { status, errorCode, message, details: body.details };
    }

    // 4. Body-parser errors (malformed JSON, payload too large) are plain errors with a status
    if (
      exception instanceof Error &&
      'status' in exception &&
      typeof exception.status === 'number'
    ) {
      const status = exception.status;
      const errorCode = errorCodeForStatus(status);
      const message =
        (exception as { type?: string }).type === 'entity.parse.failed'
          ? 'The request body is not valid JSON.'
          : getErrorDefinition(errorCode).message;
      return { status, errorCode, message, details: undefined };
    }

    // 5. Anything else is a bug: hide internals in production
    const errorCode = ErrorCode.INTERNAL_ERROR;
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode,
      message:
        !this.app.isProduction && exception instanceof Error
          ? exception.message
          : getErrorDefinition(errorCode).message,
      details: undefined,
    };
  }

  private log(exception: unknown, body: ApiErrorResponse): void {
    const context = { errorCode: body.errorCode, statusCode: body.statusCode, path: body.path };
    if (body.statusCode >= 500) {
      const cause = exception instanceof HttpException ? (exception.cause ?? exception) : exception;
      this.logger.error({ ...context, err: cause }, body.message);
    } else {
      this.logger.warn(context, body.message);
    }
  }
}
