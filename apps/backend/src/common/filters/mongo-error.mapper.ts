import { ErrorCode, type FieldIssue } from '@flyers/shared';
import { Error as MongooseError } from 'mongoose';
import { AppException } from '../errors/app.exception';

interface MongoServerErrorLike {
  name: string;
  code?: number;
  keyValue?: Record<string, unknown>;
  keyPattern?: Record<string, unknown>;
}

const isMongoServerError = (error: unknown): error is MongoServerErrorLike =>
  typeof error === 'object' &&
  error !== null &&
  ['MongoServerError', 'MongoError', 'MongoBulkWriteError'].includes(
    (error as { name?: string }).name ?? '',
  );

const toTitle = (field: string) => field.charAt(0).toUpperCase() + field.slice(1);

/**
 * Translates MongoDB driver and Mongoose errors into AppExceptions.
 * Returns null for anything that is not a database error.
 */
export function mapMongoError(error: unknown): AppException | null {
  // E11000 duplicate key → 409 with the offending fields as field issues
  if (isMongoServerError(error) && error.code === 11000) {
    const fields = Object.keys(error.keyValue ?? error.keyPattern ?? {});
    const details: FieldIssue[] = fields.map((field) => ({
      field,
      message: `${toTitle(field)} is already in use.`,
    }));
    return new AppException(ErrorCode.DUPLICATE_RESOURCE, { details, cause: error });
  }

  // Malformed ObjectId or wrong type in a query
  if (error instanceof MongooseError.CastError) {
    return new AppException(ErrorCode.INVALID_ID, {
      message: `"${String(error.value)}" is not a valid ${error.kind === 'ObjectId' ? 'id' : error.kind}.`,
      details: [{ field: error.path, message: `Must be a valid ${error.kind}.` }],
      cause: error,
    });
  }

  // Schema-level validation (runs after DTO validation, so this is a safety net)
  if (error instanceof MongooseError.ValidationError) {
    const details: FieldIssue[] = Object.values(error.errors).map((issue) => ({
      field: issue.path,
      message: issue.message,
    }));
    return AppException.validation(details);
  }

  if (error instanceof MongooseError.DocumentNotFoundError) {
    return new AppException(ErrorCode.NOT_FOUND, { cause: error });
  }

  // Connection lost / server selection timeout
  if (
    error instanceof Error &&
    ['MongoNetworkError', 'MongoServerSelectionError', 'MongoNotConnectedError'].includes(
      error.name,
    )
  ) {
    return new AppException(ErrorCode.SERVICE_UNAVAILABLE, { cause: error });
  }

  return null;
}
