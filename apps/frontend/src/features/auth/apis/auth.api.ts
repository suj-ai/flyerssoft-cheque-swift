import { api } from '@/lib/http/http-client';
import type { LoginInput } from '../types/auth.schemas';
import type { AuthResponse, AuthUser, RegisterRequest } from '../types/auth.types';

/** Raw endpoint calls. Components use the hooks in auth.queries.ts, not these. */
export const authApi = {
  login: async (input: LoginInput) => (await api.post<AuthResponse>('/auth/login', input)).data,
  register: async (input: RegisterRequest) =>
    (await api.post<AuthResponse>('/auth/register', input)).data,
  me: async () => (await api.get<AuthUser>('/auth/me')).data,
};
