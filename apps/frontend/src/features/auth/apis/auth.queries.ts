import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useSessionStore } from '@/lib/auth/session-store';
import { type AuthResponse, toSessionUser } from '../types/auth.types';
import { authApi } from './auth.api';

export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const,
};

/** The signed-in user's profile. Refreshes the cached session identity as a side effect. */
export function useMe() {
  const token = useSessionStore((state) => state.accessToken);
  const updateUser = useSessionStore((state) => state.updateUser);

  return useQuery({
    queryKey: authKeys.me(),
    queryFn: async () => {
      const user = await authApi.me();
      updateUser(toSessionUser(user));
      return user;
    },
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
  });
}

function useStartSession() {
  const signIn = useSessionStore((state) => state.signIn);
  const queryClient = useQueryClient();
  return useCallback(
    ({ accessToken, user }: AuthResponse) => {
      signIn(accessToken, toSessionUser(user));
      queryClient.setQueryData(authKeys.me(), user);
    },
    [signIn, queryClient],
  );
}

/** Login form shows its own errors (wrong password stays inline); only blocking errors pop up. */
export function useLogin() {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: authApi.login,
    meta: { errorMode: 'manual' },
    onSuccess: startSession,
  });
}

/** Field issues (e.g. email taken) go inline on the form; anything else pops up globally. */
export function useRegister() {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: authApi.register,
    meta: { errorMode: 'fields', successMessage: 'Account created. Welcome aboard.' },
    onSuccess: startSession,
  });
}

export function useLogout() {
  const signOut = useSessionStore((state) => state.signOut);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useCallback(() => {
    signOut();
    queryClient.clear();
    void navigate('/login', { replace: true });
  }, [signOut, queryClient, navigate]);
}
