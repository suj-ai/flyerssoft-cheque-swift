import { toast } from 'sonner';
import { toApiError } from '@/lib/http/api-error';
import { useErrorDialogStore } from './error-dialog-store';
import { getErrorPresentation, isBlockingError } from './error-presentation';

export interface PresentErrorOptions {
  /** Only surface blocking errors (offline, unavailable, session expired); the caller shows the rest. */
  blockingOnly?: boolean;
}

/**
 * The single entry point for showing an error globally.
 * Transient errors → branded Sonner toast (deduplicated). Blocking errors → global AlertDialog.
 * Called automatically by React Query's QueryCache/MutationCache; call it yourself for errors
 * outside React Query.
 */
export function presentError(error: unknown, options: PresentErrorOptions = {}): void {
  const apiError = toApiError(error);
  if (options.blockingOnly && !isBlockingError(apiError)) return;

  const presentation = getErrorPresentation(apiError);
  if (presentation.channel === 'dialog') {
    useErrorDialogStore.getState().open(presentation.dialog);
    return;
  }

  toast.error(presentation.title, { id: presentation.id, description: presentation.description });
}
