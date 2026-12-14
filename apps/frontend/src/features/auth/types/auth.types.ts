import type { SessionRole, SessionUser } from '@/lib/auth/session-store';

/** Mirrors the API's UserResponseDto for the signed-in user. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: SessionRole;
  status: 'active' | 'invited' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

/** POST /auth/login and /auth/register → data */
export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthUser;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export const toSessionUser = ({ id, name, email, role }: AuthUser): SessionUser => ({
  id,
  name,
  email,
  role,
});
