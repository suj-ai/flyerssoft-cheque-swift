import { ValidationPipe, type ValidationError } from '@nestjs/common';
import type { FieldIssue } from '@flyers/shared';
import { AppException } from '../errors/app.exception';

/** Flattens nested class-validator errors into `{ field: 'a.b.0.c', message }`, first message per field. */
export function flattenValidationErrors(errors: ValidationError[], parentPath = ''): FieldIssue[] {
  return errors.flatMap((error) => {
    const field = parentPath ? `${parentPath}.${error.property}` : error.property;
    const own = error.constraints ? Object.values(error.constraints) : [];
    const issues: FieldIssue[] = own.length > 0 ? [{ field, message: sentenceCase(own[0]!) }] : [];
    return error.children?.length
      ? [...issues, ...flattenValidationErrors(error.children, field)]
      : issues;
  });
}

const sentenceCase = (message: string) => message.charAt(0).toUpperCase() + message.slice(1);

/**
 * Global validation: strips unknown fields, rejects extra ones, transforms payloads to DTO instances
 * and reports problems as VALIDATION_FAILED with field-level details.
 */
export const createValidationPipe = () =>
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
    stopAtFirstError: false,
    exceptionFactory: (errors) => {
      const details = flattenValidationErrors(errors);
      const count = details.length;
      return AppException.validation(
        details,
        `${count} field${count === 1 ? '' : 's'} need${count === 1 ? 's' : ''} attention.`,
      );
    },
  });
