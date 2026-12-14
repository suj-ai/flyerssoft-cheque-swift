import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { ErrorCode } from '@flyers/shared';
import { catchError, type Observable, throwError, timeout, TimeoutError } from 'rxjs';
import { AppException } from '../errors/app.exception';

export const REQUEST_TIMEOUT_MS = 30_000;

/** Fails any request still running after REQUEST_TIMEOUT_MS with REQUEST_TIMEOUT. */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      timeout(REQUEST_TIMEOUT_MS),
      catchError((error: unknown) =>
        throwError(() =>
          error instanceof TimeoutError ? new AppException(ErrorCode.REQUEST_TIMEOUT) : error,
        ),
      ),
    );
  }
}
