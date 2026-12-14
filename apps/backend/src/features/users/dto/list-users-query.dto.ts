import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { USER_ROLES, USER_STATUSES, type UserRole, type UserStatus } from '../types/user.types';

export class ListUsersQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(USER_ROLES)
  role?: UserRole;

  @IsOptional()
  @IsIn(USER_STATUSES)
  status?: UserStatus;
}
