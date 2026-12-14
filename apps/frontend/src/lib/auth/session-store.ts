import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type SessionRole = 'admin' | 'member';

/** Minimal identity kept with the token. Full profiles come from the auth feature's `useMe`. */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: SessionRole;
}

interface SessionState {
  accessToken: string | null;
  user: SessionUser | null;
  /** Set when an authenticated request came back 401: the global dialog asks to sign in again. */
  expired: boolean;
  signIn: (accessToken: string, user: SessionUser) => void;
  updateUser: (user: SessionUser) => void;
  signOut: () => void;
  markExpired: () => void;
}

/**
 * Global session state. Lives in lib (not a feature) because the HTTP client and route guards need it.
 * Persisted to localStorage. For stricter security, move the token to an httpOnly cookie set by the API.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      expired: false,
      signIn: (accessToken, user) => set({ accessToken, user, expired: false }),
      updateUser: (user) => set({ user }),
      signOut: () => set({ accessToken: null, user: null, expired: false }),
      markExpired: () => set({ accessToken: null, expired: true }),
    }),
    {
      name: 'flyers-session',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ accessToken, user }) => ({ accessToken, user }),
    },
  ),
);

/** Non-React accessors for the HTTP client and route loaders. */
export const session = {
  getToken: () => useSessionStore.getState().accessToken,
  isAuthenticated: () => Boolean(useSessionStore.getState().accessToken),
  markExpired: () => useSessionStore.getState().markExpired(),
};

export const useIsAuthenticated = () => useSessionStore((state) => Boolean(state.accessToken));
