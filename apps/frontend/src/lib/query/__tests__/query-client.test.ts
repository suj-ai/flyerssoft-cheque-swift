import { ErrorCode } from '@flyers/shared';
import { toast } from 'sonner';
import { useSessionStore } from '@/lib/auth/session-store';
import { useErrorDialogStore } from '@/lib/errors/error-dialog-store';
import { codeError, fieldError } from '@/test/factories';
import { type AppMutationMeta, createQueryClient } from '../query-client';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

async function runFailingMutation(error: unknown, meta?: AppMutationMeta) {
  const client = createQueryClient();
  const mutation = client.getMutationCache().build(client, {
    mutationFn: () => Promise.reject(error),
    meta,
  });
  await mutation.execute(undefined).catch(() => undefined);
}

describe('global error routing', () => {
  beforeEach(() => {
    vi.mocked(toast.error).mockClear();
    useErrorDialogStore.setState({ current: null });
    useSessionStore.setState({ expired: false });
  });

  it('shows a toast for transient errors by default', async () => {
    await runFailingMutation(codeError(ErrorCode.CONFLICT, 409, 'Already exists.'));
    expect(toast.error).toHaveBeenCalledWith(
      'Already exists.',
      expect.objectContaining({ id: expect.any(String) }),
    );
    expect(useErrorDialogStore.getState().current).toBeNull();
  });

  it("suppresses the popup when a 'fields' form shows the issues inline", async () => {
    await runFailingMutation(fieldError([{ field: 'email', message: 'Taken.' }]), {
      errorMode: 'fields',
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("still pops up non-field errors in 'fields' mode", async () => {
    await runFailingMutation(codeError(ErrorCode.FORBIDDEN, 403, 'Not allowed.'), {
      errorMode: 'fields',
    });
    expect(toast.error).toHaveBeenCalledOnce();
  });

  it("stays quiet in 'manual' mode", async () => {
    await runFailingMutation(codeError(ErrorCode.AUTH_INVALID_CREDENTIALS, 401), {
      errorMode: 'manual',
    });
    expect(toast.error).not.toHaveBeenCalled();
    expect(useErrorDialogStore.getState().current).toBeNull();
  });

  it("opens the blocking dialog for network errors, even in 'manual' mode", async () => {
    await runFailingMutation(codeError(ErrorCode.NETWORK_ERROR, 0), { errorMode: 'manual' });
    expect(useErrorDialogStore.getState().current?.kind).toBe('network');
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('opens the session-expired dialog when the token expires', async () => {
    await runFailingMutation(codeError(ErrorCode.TOKEN_EXPIRED, 401));
    expect(useErrorDialogStore.getState().current?.kind).toBe('session-expired');
  });
});
