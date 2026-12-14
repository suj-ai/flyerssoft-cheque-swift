import { HttpException } from '@nestjs/common';
import { ErrorCode, type FieldIssue, getErrorDefinition } from '@flyers/shared';

export interface AppExceptionOptions {
  /** Overrides the default message from the error registry. */
  message?: string;
  /** Field issues (validation, duplicates) or any structured context safe to show clients. */
  details?: FieldIssue[] | Record<string, unknown>;
  /** Overrides the default HTTP status from the error registry. */
  status?: number;
  /** Original error, logged but never sent to clients. */
  cause?: unknown;
}

/**
 * The one exception type features throw.
 * Status and message default from the shared registry, so a feature only names the code:
 *
 *   throw new AppException(ErrorCode.USER_NOT_FOUND);
 */
export class AppException extends HttpException {
  readonly errorCode: ErrorCode;
  readonly details?: FieldIssue[] | Record<string, unknown>;

  constructor(errorCode: ErrorCode, options: AppExceptionOptions = {}) {
    const definition = getErrorDefinition(errorCode);
    const status = options.status ?? definition.status;
    const message = options.message ?? definition.message;
    super({ errorCode, message, details: options.details }, status, { cause: options.cause });
    this.errorCode = errorCode;
    this.details = options.details;
  }

  static validation(details: FieldIssue[], message?: string): AppException {
    return new AppException(ErrorCode.VALIDATION_FAILED, { details, message });
  }

  static notFound(code: ErrorCode = ErrorCode.NOT_FOUND, message?: string): AppException {
    return new AppException(code, { message });
  }
}
