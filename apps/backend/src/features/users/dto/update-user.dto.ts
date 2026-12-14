import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';

/** Every field optional; passwords change through a dedicated flow, not here. */
export class UpdateUserDto extends PartialType(OmitType(CreateUserDto, ['password'] as const)) {}
