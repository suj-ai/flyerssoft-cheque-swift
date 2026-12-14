import { PASSWORD_RULE_MESSAGE } from '@flyers/shared';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { SelectFormField } from '@/components/common/select-form-field';
import { TextFormField } from '@/components/common/text-form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Form, FormRootError } from '@/components/ui/form';
import { applyServerErrors } from '@/lib/forms/apply-server-errors';
import { useZodForm } from '@/lib/forms/use-zod-form';
import { useCreateUser } from '../apis/users.queries';
import { type CreateUserInput, createUserSchema } from '../types/user.schemas';

const ROLE_OPTIONS = [
  { value: 'member', label: 'Member' },
  { value: 'admin', label: 'Admin' },
] as const;

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'invited', label: 'Invited' },
  { value: 'suspended', label: 'Suspended' },
] as const;

const DEFAULTS: CreateUserInput = {
  name: '',
  email: '',
  password: '',
  role: 'member',
  status: 'active',
};

/**
 * Reference form: Zod validates on the client; the API's field errors (e.g. USER_EMAIL_TAKEN)
 * land under the right field via applyServerErrors, and the global popup stays quiet for them.
 */
export function CreateUserDialog() {
  const [open, setOpen] = useState(false);
  const createUser = useCreateUser();
  const form = useZodForm(createUserSchema, { defaultValues: DEFAULTS });

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) form.reset(DEFAULTS);
  };

  const onSubmit = (values: CreateUserInput) =>
    createUser.mutate(values, {
      onSuccess: () => handleOpenChange(false),
      onError: (error) =>
        applyServerErrors(error, form.setError, {
          fields: ['name', 'email', 'password', 'role', 'status'],
        }),
    });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon />
          Add user
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a user</DialogTitle>
          <DialogDescription>
            They can sign in right away with the password you set.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id="create-user-form"
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-1"
          >
            <FormRootError className="mb-3" />
            <TextFormField
              control={form.control}
              name="name"
              label="Full name"
              autoComplete="off"
              placeholder="Priya Raman"
            />
            <TextFormField
              control={form.control}
              name="email"
              label="Email"
              type="email"
              autoComplete="off"
              placeholder="name@company.com"
            />
            <TextFormField
              control={form.control}
              name="password"
              label="Temporary password"
              type="password"
              autoComplete="new-password"
              placeholder="Set a temporary password"
              hint={PASSWORD_RULE_MESSAGE}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectFormField
                control={form.control}
                name="role"
                label="Role"
                options={ROLE_OPTIONS}
                placeholder="Choose a role"
              />
              <SelectFormField
                control={form.control}
                name="status"
                label="Status"
                options={STATUS_OPTIONS}
                placeholder="Choose a status"
              />
            </div>
          </form>
        </Form>
        <DialogFooter>
          <Button variant="secondary" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="create-user-form" loading={createUser.isPending}>
            Create user
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
