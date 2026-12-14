import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PASSWORD_RULE,
  PASSWORD_RULE_MESSAGE,
} from '@flyers/shared';
import { USER_ROLES, USER_STATUSES, type UserRole, type UserStatus } from '../types/user.types';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class CreateUserDto {
  /** Full name. */
  @IsString()
  @Transform(trim)
  @MinLength(NAME_MIN_LENGTH, { message: `Name needs at least ${NAME_MIN_LENGTH} characters.` })
  @MaxLength(NAME_MAX_LENGTH, { message: `Name can be at most ${NAME_MAX_LENGTH} characters.` })
  name: string;

  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email: string;

  @IsString()
  @Matches(PASSWORD_RULE, { message: PASSWORD_RULE_MESSAGE })
  password: string;

  @IsOptional()
  @IsIn(USER_ROLES, { message: `Role must be one of: ${USER_ROLES.join(', ')}.` })
  role?: UserRole;

  @IsOptional()
  @IsIn(USER_STATUSES, { message: `Status must be one of: ${USER_STATUSES.join(', ')}.` })
  status?: UserStatus;
}
