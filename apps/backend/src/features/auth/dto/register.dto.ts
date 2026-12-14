import { PickType } from '@nestjs/swagger';
import { CreateUserDto } from '../../users';

/** Self sign-up: same rules as admin-created users, minus role and status. */
export class RegisterDto extends PickType(CreateUserDto, ['name', 'email', 'password'] as const) {}
