/**
 * Validation rules enforced identically by backend DTOs (class-validator)
 * and frontend forms (Zod). Change them here only.
 */
export const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;
export const PASSWORD_RULE_MESSAGE =
  'Password needs 8+ characters with an uppercase letter, a lowercase letter and a number.';

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 120;
