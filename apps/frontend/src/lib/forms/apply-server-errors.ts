import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { isBlockingError } from '@/lib/errors/error-presentation';
import { toApiError } from '@/lib/http/api-error';

export interface ApplyServerErrorsOptions<T extends FieldValues> {
  /**
   * Form field names. Issues for other fields are shown as a form-level error instead of being lost.
   * Omit to trust every `field` the server sends.
   */
  fields?: readonly Path<T>[];
  /** Map server field paths to form field names, e.g. `{ 'address.zip': 'zip' }`. */
  fieldMap?: Partial<Record<string, Path<T>>>;
  /**
   * Also show non-field errors (wrong password, conflict…) as the form-level error.
   * Use with `meta: { errorMode: 'manual' }`, where the global popup stays quiet.
   */
  rootFallback?: boolean;
  /** Focus the first invalid field (default true). */
  shouldFocus?: boolean;
}

export interface ApplyServerErrorsResult {
  /** Number of issues placed on form fields. */
  applied: number;
  /** True when the form now displays the error, so nothing else needs to. */
  handled: boolean;
}

/**
 * Maps the API's field-level `details` onto React Hook Form fields:
 *
 *   onError: (error) => applyServerErrors(error, form.setError, { fields: ['email', 'name'] })
 *
 * Pair with `meta: { errorMode: 'fields' }` on the mutation so the global popup is suppressed
 * whenever the error is shown inline. Form-level messages land in `root.server` (<FormRootError />).
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  options: ApplyServerErrorsOptions<T> = {},
): ApplyServerErrorsResult {
  const apiError = toApiError(error);
  const { fields, fieldMap = {}, rootFallback = false, shouldFocus = true } = options;
  const unmapped: string[] = [];
  let applied = 0;

  for (const issue of apiError.fieldIssues) {
    const name = (fieldMap[issue.field] ?? issue.field) as Path<T>;
    if (fields && !fields.includes(name)) {
      unmapped.push(issue.message);
      continue;
    }
    setError(
      name,
      { type: 'server', message: issue.message },
      { shouldFocus: shouldFocus && applied === 0 },
    );
    applied += 1;
  }

  if (unmapped.length > 0) {
    setError('root.server' as Path<T>, { type: 'server', message: unmapped.join(' ') });
    return { applied, handled: true };
  }

  if (applied > 0) return { applied, handled: true };

  if (rootFallback && !isBlockingError(apiError)) {
    setError('root.server' as Path<T>, { type: 'server', message: apiError.message });
    return { applied, handled: true };
  }

  return { applied, handled: false };
}
