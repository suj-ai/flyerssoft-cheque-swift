import {
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PASSWORD_RULE,
  PASSWORD_RULE_MESSAGE,
} from '@flyers/shared';
import { z } from 'zod';
import { USER_ROLES, USER_STATUSES } from './user.types';

/** Same rules as the API's CreateUserDto (shared constants), so client and server agree. */
export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(NAME_MIN_LENGTH, `Name needs at least ${NAME_MIN_LENGTH} characters.`)
    .max(NAME_MAX_LENGTH, `Name can be at most ${NAME_MAX_LENGTH} characters.`),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().regex(PASSWORD_RULE, PASSWORD_RULE_MESSAGE),
  role: z.enum(USER_ROLES),
  status: z.enum(USER_STATUSES),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
