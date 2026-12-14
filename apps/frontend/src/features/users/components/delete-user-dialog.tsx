import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useDeleteUser } from '../apis/users.queries';
import type { User } from '../types/user.types';

interface DeleteUserDialogProps {
  user: User | null;
  onClose: () => void;
}

/** Irreversible action: always confirmed, danger button last. Errors (e.g. deleting yourself) pop up globally. */
export function DeleteUserDialog({ user, onClose }: DeleteUserDialogProps) {
  const deleteUser = useDeleteUser();

  return (
    <AlertDialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {user?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {user?.email} loses access immediately. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteUser.isPending}>Keep user</AlertDialogCancel>
          <Button
            variant="destructive"
            loading={deleteUser.isPending}
            onClick={() => user && deleteUser.mutate(user.id, { onSettled: onClose })}
          >
            Delete user
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
