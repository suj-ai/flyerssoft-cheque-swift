import type { ValidationError } from '@nestjs/common';
import { flattenValidationErrors } from '../pipes/validation.pipe';

describe('flattenValidationErrors', () => {
  it('produces dot paths for nested errors and keeps the first message per field', () => {
    const errors: ValidationError[] = [
      {
        property: 'email',
        constraints: { isEmail: 'enter a valid email', isNotEmpty: 'required' },
        children: [],
      },
      {
        property: 'address',
        children: [
          { property: 'city', constraints: { isString: 'city must be a string' }, children: [] },
        ],
      },
    ];

    expect(flattenValidationErrors(errors)).toEqual([
      { field: 'email', message: 'Enter a valid email' },
      { field: 'address.city', message: 'City must be a string' },
    ]);
  });
});
