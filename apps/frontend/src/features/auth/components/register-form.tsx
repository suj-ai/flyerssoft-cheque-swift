import { PASSWORD_RULE_MESSAGE } from '@flyers/shared';
import { useNavigate } from 'react-router';
import { TextFormField } from '@/components/common/text-form-field';
import { Button } from '@/components/ui/button';
import { Form, FormRootError } from '@/components/ui/form';
import { applyServerErrors } from '@/lib/forms/apply-server-errors';
import { useZodForm } from '@/lib/forms/use-zod-form';
import { useRegister } from '../apis/auth.queries';
import { type RegisterInput, registerSchema } from '../types/auth.schemas';

export function RegisterForm() {
  const navigate = useNavigate();
  const register = useRegister();
  const form = useZodForm(registerSchema, {
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = ({ name, email, password }: RegisterInput) =>
    register.mutate(
      { name, email, password },
      {
        onSuccess: () => void navigate('/', { replace: true }),
        // e.g. USER_EMAIL_TAKEN → shown under the email field, no global popup
        onError: (error) =>
          applyServerErrors(error, form.setError, { fields: ['name', 'email', 'password'] }),
      },
    );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-2">
        <FormRootError className="mb-4" />
        <TextFormField
          control={form.control}
          name="name"
          label="Full name"
          autoComplete="name"
          placeholder="Priya Raman"
        />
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
          autoComplete="new-password"
          placeholder="Create a password"
          hint={PASSWORD_RULE_MESSAGE}
        />
        <TextFormField
          control={form.control}
          name="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Type it again"
        />
        <Button type="submit" size="lg" className="mt-2 w-full" loading={register.isPending}>
          Create account
        </Button>
      </form>
    </Form>
  );
}
