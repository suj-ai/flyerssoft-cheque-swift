import { create } from 'zustand';

export type BlockingErrorKind = 'session-expired' | 'network' | 'unavailable';

export interface BlockingError {
  kind: BlockingErrorKind;
  title: string;
  description: string;
  requestId?: string;
}

interface ErrorDialogState {
  current: BlockingError | null;
  open: (error: BlockingError) => void;
  close: () => void;
}

/** Holds at most one blocking error. Repeats of the same kind while open are ignored (no dialog storms). */
export const useErrorDialogStore = create<ErrorDialogState>((set, get) => ({
  current: null,
  open: (error) => {
    if (get().current?.kind === error.kind) return;
    set({ current: error });
  },
  close: () => set({ current: null }),
}));
