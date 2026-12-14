import { ErrorCode } from '@flyers/shared';
import type { ErrorRequestHandler } from 'express';
import { AppException } from '../errors/app.exception';

/**
 * Express error middleware placed right after the body parser.
 * Turns parser failures into AppExceptions so clients get a clear message
 * instead of the raw JSON.parse output.
 */
export const bodyParserErrorMiddleware: ErrorRequestHandler = (
  err: { type?: string },
  _req,
  _res,
  next,
) => {
  if (err?.type === 'entity.parse.failed') {
    return next(
      new AppException(ErrorCode.BAD_REQUEST, { message: 'The request body is not valid JSON.' }),
    );
  }
  if (err?.type === 'entity.too.large') {
    return next(new AppException(ErrorCode.PAYLOAD_TOO_LARGE));
  }
  return next(err);
};
