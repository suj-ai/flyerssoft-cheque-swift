import { SetMetadata } from '@nestjs/common';
import { ROLES_KEY } from '../constants';
import type { Role } from '../types/auth-user';

/** Restricts a route to the given roles. Checked by RolesGuard after authentication. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
