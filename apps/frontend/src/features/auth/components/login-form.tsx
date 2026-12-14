import { useLocation, useNavigate } from 'react-router';
import { TextFormField } from '@/components/common/text-form-field';
import { Button } from '@/components/ui/button';
import { Form, FormRootError } from '@/components/ui/form';
import { env } from '@/configs/env';
import { applyServerErrors } from '@/lib/forms/apply-server-errors';
import { useZodForm } from '@/lib/forms/use-zod-form';
import { useLogin } from '../apis/auth.queries';
import { type LoginInput, loginSchema } from '../types/auth.schemas';

/** Seeded by `pnpm seed` (dev only; the seeder refuses to run in production). */
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@flyers.dev' },
  { label: 'Member', email: 'member@flyers.dev' },
] as const;
const DEMO_PASSWORD = 'Passw0rd!';

export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const form = useZodForm(loginSchema, { defaultValues: { email: '', password: '' } });

  const fillDemo = (email: string) => {
    form.clearErrors();
    form.setValue('email', email, { shouldDirty: true });
    form.setValue('password', DEMO_PASSWORD, { shouldDirty: true });
  };

  const onSubmit = (values: LoginInput) =>
    login.mutate(values, {
      onSuccess: () => {
        const from = (location.state as { from?: string } | null)?.from;
        void navigate(from && from !== '/login' ? from : '/', { replace: true });
      },
      // Wrong credentials and field issues stay in the form; offline/unavailable pop up globally.
      onError: (error) =>
        applyServerErrors(error, form.setError, {
          fields: ['email', 'password'],
          rootFallback: true,
        }),
    });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-2">
        <FormRootError className="mb-4" />
        <TextFormField
          control={form.control}
          name="email"
          label="Work email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@company.com"
        />
        <TextFormField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
        />
        <Button type="submit" size="lg" className="mt-2 w-full" loading={login.isPending}>
          Sign in
        </Button>
        {env.isDev && (
          <div className="mt-4 flex flex-col gap-2 border-t pt-4">
            <p className="text-small text-ink-subtle">
              Fill a demo account <span className="font-mono text-code">({DEMO_PASSWORD})</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(({ label, email }) => (
                <Button
                  key={email}
                  type="button"
                  variant="secondary"
                  size="sm"
                  title={email}
                  onClick={() => fillDemo(email)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </form>
    </Form>
  );
}
