import { ErrorCode } from '@flyers/shared';
import { useSessionStore } from '@/lib/auth/session-store';
import { codeError, fieldError } from '@/test/factories';
import { applyServerErrors } from '../apply-server-errors';

interface Values {
  name: string;
  email: string;
}

describe('applyServerErrors', () => {
  beforeEach(() => useSessionStore.setState({ expired: false }));

  it('puts each field issue on its form field and focuses only the first', () => {
    const setError = vi.fn();
    const result = applyServerErrors<Values>(
      fieldError([
        { field: 'email', message: 'Email is already in use.' },
        { field: 'name', message: 'Name is too short.' },
      ]),
      setError,
    );

    expect(result).toEqual({ applied: 2, handled: true });
    expect(setError).toHaveBeenNthCalledWith(
      1,
      'email',
      { type: 'server', message: 'Email is already in use.' },
      { shouldFocus: true },
    );
    expect(setError).toHaveBeenNthCalledWith(
      2,
      'name',
      { type: 'server', message: 'Name is too short.' },
      { shouldFocus: false },
    );
  });

  it('renames server paths through fieldMap', () => {
    const setError = vi.fn();
    applyServerErrors<Values>(
      fieldError([{ field: 'profile.email', message: 'Taken.' }]),
      setError,
      {
        fieldMap: { 'profile.email': 'email' },
      },
    );
    expect(setError).toHaveBeenCalledWith(
      'email',
      expect.objectContaining({ message: 'Taken.' }),
      expect.anything(),
    );
  });

  it('sends issues for fields the form does not have to the form-level error', () => {
    const setError = vi.fn();
    const result = applyServerErrors<Values>(
      fieldError([{ field: 'role', message: 'Role is invalid.' }]),
      setError,
      { fields: ['name', 'email'] },
    );
    expect(result.handled).toBe(true);
    expect(setError).toHaveBeenCalledWith('root.server', {
      type: 'server',
      message: 'Role is invalid.',
    });
  });

  it('leaves non-field errors to the global popup unless rootFallback is set', () => {
    const error = codeError(
      ErrorCode.AUTH_INVALID_CREDENTIALS,
      401,
      'Email or password is incorrect.',
    );

    const quiet = vi.fn();
    expect(applyServerErrors<Values>(error, quiet).handled).toBe(false);
    expect(quiet).not.toHaveBeenCalled();

    const inline = vi.fn();
    expect(applyServerErrors<Values>(error, inline, { rootFallback: true }).handled).toBe(true);
    expect(inline).toHaveBeenCalledWith('root.server', {
      type: 'server',
      message: 'Email or password is incorrect.',
    });
  });

  it('never swallows blocking errors into the form', () => {
    const setError = vi.fn();
    const result = applyServerErrors<Values>(codeError(ErrorCode.NETWORK_ERROR, 0), setError, {
      rootFallback: true,
    });
    expect(result.handled).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });
});
