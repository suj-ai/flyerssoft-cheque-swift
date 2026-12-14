import { create } from 'zustand';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'flyers-theme';

const readInitialTheme = (): Theme => {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
};

/**
 * Swap the theme class with transitions paused for one frame, so every surface changes at once
 * instead of each element easing its own colour at its own speed.
 */
const applyThemeClass = (theme: Theme) => {
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.classList.remove('dark', 'light');
  root.classList.add(theme);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => root.classList.remove('theme-switching')),
  );
};

interface ThemeState {
  /** `light` = Linen (default), `dark` = Aubergine night. */
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: readInitialTheme(),
  setTheme: (theme) => {
    applyThemeClass(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* storage unavailable (private mode): theme still applies for this visit */
    }
    set({ theme });
  },
  toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),
}));
