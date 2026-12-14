import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode } from '@flyers/shared';
import { ROLES_KEY } from '../constants';
import { AppException } from '../errors/app.exception';
import type { AuthenticatedRequest, Role } from '../types/auth-user';

/** Global guard: enforces @Roles(...) after JwtAuthGuard has set request.user. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (user && required.includes(user.role)) return true;
    throw new AppException(ErrorCode.FORBIDDEN);
  }
}
