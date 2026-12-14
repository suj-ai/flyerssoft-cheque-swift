import type { Request } from 'express';

export const ROLES = ['admin', 'member'] as const;
export type Role = (typeof ROLES)[number];

/** What the JWT guard attaches to `request.user`. */
export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
}

export type AuthenticatedRequest = Request & { user?: AuthUser; id?: string };
