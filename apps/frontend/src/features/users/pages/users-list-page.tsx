import { useState } from 'react';
import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useSessionStore } from '@/lib/auth/session-store';
import { useUsers } from '../apis/users.queries';
import { CreateUserDialog } from '../components/create-user-dialog';
import { DeleteUserDialog } from '../components/delete-user-dialog';
import { UsersPagination } from '../components/users-pagination';
import { UsersTable, UsersTableSkeleton } from '../components/users-table';
import { UsersToolbar } from '../components/users-toolbar';
import type { User, UserRole } from '../types/user.types';

const PAGE_SIZE = 8;

export function UsersListPage() {
  const isAdmin = useSessionStore((state) => state.user?.role === 'admin');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<UserRole | 'all'>('all');
  const [pendingDelete, setPendingDelete] = useState<User | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());

  const users = useUsers({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    role: role === 'all' ? undefined : role,
  });

  const resetToFirstPage =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const hasFilters = Boolean(debouncedSearch) || role !== 'all';

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Users"
        description="Everyone with access to Cheque Swift, their role and account status."
        actions={isAdmin && <CreateUserDialog />}
      />

      <UsersToolbar
        search={search}
        onSearchChange={resetToFirstPage(setSearch)}
        role={role}
        onRoleChange={resetToFirstPage(setRole)}
      />

      {users.isPending ? (
        <UsersTableSkeleton rows={PAGE_SIZE} canManage={isAdmin} />
      ) : users.isError ? (
        <EmptyState
          title="Users could not be loaded"
          description={users.error.message}
          action={
            <Button variant="secondary" onClick={() => void users.refetch()}>
              Try again
            </Button>
          }
        />
      ) : users.data.items.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No users match these filters' : 'No users yet'}
          description={
            hasFilters
              ? 'Try a different name, email or role.'
              : 'Add the first user to get started.'
          }
          action={
            hasFilters && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setRole('all');
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <>
          <UsersTable
            users={users.data.items}
            isFetching={users.isPlaceholderData}
            canManage={isAdmin}
            onDelete={setPendingDelete}
          />
          <UsersPagination meta={users.data.meta} onPageChange={setPage} />
        </>
      )}

      <DeleteUserDialog user={pendingDelete} onClose={() => setPendingDelete(null)} />
    </div>
  );
}
