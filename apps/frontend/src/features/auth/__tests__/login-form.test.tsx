import { ErrorCode } from '@flyers/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { toast } from 'sonner';
import { createQueryClient } from '@/lib/query/query-client';
import { codeError, fieldError } from '@/test/factories';
import { authApi } from '../apis/auth.api';
import { LoginForm } from '../components/login-form';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('../apis/auth.api', () => ({
  authApi: { login: vi.fn(), register: vi.fn(), me: vi.fn() },
}));

function renderForm() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <LoginForm />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe('LoginForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fills a seeded demo account in dev', async () => {
    const user = renderForm();
    await user.click(screen.getByRole('button', { name: 'Member' }));

    expect(screen.getByLabelText('Work email')).toHaveValue('member@flyers.dev');
    expect(screen.getByLabelText('Password')).toHaveValue('Passw0rd!');
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('validates on the client before calling the API', async () => {
    const user = renderForm();
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('shows wrong credentials inline, without a global toast', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      codeError(ErrorCode.AUTH_INVALID_CREDENTIALS, 401, 'Email or password is incorrect.'),
    );
    const user = renderForm();
    await user.type(screen.getByLabelText('Work email'), 'admin@flyers.dev');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email or password is incorrect.')).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('maps server field issues onto the matching inputs', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      fieldError([{ field: 'email', message: 'Email must be an email.' }]),
    );
    const user = renderForm();
    await user.type(screen.getByLabelText('Work email'), 'admin@flyers.dev');
    await user.type(screen.getByLabelText('Password'), 'whatever');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email must be an email.')).toBeInTheDocument();
    expect(screen.getByLabelText('Work email')).toHaveAttribute('aria-invalid', 'true');
    expect(toast.error).not.toHaveBeenCalled();
  });
});
