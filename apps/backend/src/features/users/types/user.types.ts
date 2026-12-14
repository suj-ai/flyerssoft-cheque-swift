import { ROLES, type Role } from '../../../common/types/auth-user';

export const USER_ROLES = ROLES;
export type UserRole = Role;

export const USER_STATUSES = ['active', 'invited', 'suspended'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Domain entity returned by UsersRepository. Never contains the password hash. */
export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

/** Only used by authentication. */
export interface UserWithCredentials extends User {
  passwordHash: string;
}

export interface UserListFilters {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
}
