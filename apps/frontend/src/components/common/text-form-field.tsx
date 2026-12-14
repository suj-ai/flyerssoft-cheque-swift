import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { type ComponentProps, useState } from 'react';
import type { Control, FieldPath, FieldValues } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type InputProps = Omit<
  ComponentProps<typeof Input>,
  'name' | 'defaultValue' | 'value' | 'onChange'
>;

interface TextFormFieldProps<T extends FieldValues> extends InputProps {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  /** Shown in the reserved message row while the field is valid. */
  hint?: string;
  optional?: boolean;
}

/**
 * Label + input + reserved message row, wired to React Hook Form.
 * Shows Zod errors and server errors mapped by applyServerErrors in the same place.
 * `type="password"` adds a show/hide toggle.
 */
export function TextFormField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  optional,
  type,
  className,
  ...inputProps
}: TextFormFieldProps<T>) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>
            {label}
            {optional && <span className="font-normal text-ink-subtle"> (optional)</span>}
          </FormLabel>
          <div className="relative">
            <FormControl>
              <Input
                {...inputProps}
                {...field}
                value={field.value ?? ''}
                type={isPassword && revealed ? 'text' : type}
                className={cn(isPassword && 'pr-12')}
              />
            </FormControl>
            {isPassword && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-ink-subtle"
                onClick={() => setRevealed((value) => !value)}
                aria-label={revealed ? 'Hide password' : 'Show password'}
              >
                {revealed ? <EyeOffIcon /> : <EyeIcon />}
              </Button>
            )}
          </div>
          <FormMessage>{hint}</FormMessage>
        </FormItem>
      )}
    />
  );
}
