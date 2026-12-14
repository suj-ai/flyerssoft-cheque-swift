import { Link } from 'react-router';
import { SidePanel, SidePanelLink } from '@/components/common/side-panel';
import { Skeleton } from '@/components/ui/skeleton';
import { useUsers } from '@/features/users';

const NEWEST = 3;
const joined = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/**
 * Admins only: the staff work an admin may owe today (invites nobody has accepted) and the newest
 * accounts. Composes the users feature's public hook; limit=1 when only `meta.total` is needed.
 */
export function StaffPanel() {
  const newest = useUsers({ page: 1, limit: NEWEST });
  const invited = useUsers({ page: 1, limit: 1, status: 'invited' });
  const loading = newest.isPending || invited.isPending;
  const failed = newest.isError || invited.isError;

  return (
    <SidePanel title="Staff" footer={<SidePanelLink to="/users">Manage users</SidePanelLink>}>
      {failed ? (
        <p className="text-small text-ink-muted">Staff could not be loaded.</p>
      ) : loading ? (
        <div aria-busy="true" className="flex flex-col gap-2.5">
          <Skeleton className="h-4 w-full" />
          {Array.from({ length: NEWEST }, (_, index) => (
            <Skeleton key={index} className="h-4 w-4/5" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="flex items-baseline justify-between gap-4 text-small">
            <span className="text-ink-muted">Invited, not signed in yet</span>
            <span className="figures font-medium text-ink">{invited.data?.meta.total ?? 0}</span>
          </p>
          {newest.data && newest.data.items.length > 0 && (
            <div className="flex flex-col gap-1">
              <h3 className="text-label text-ink-subtle">Newest accounts</h3>
              <ul className="flex flex-col">
                {newest.data.items.map((user) => (
                  <li key={user.id}>
                    <Link
                      to={`/users/${user.id}`}
                      className="-mx-2 flex items-baseline justify-between gap-4 rounded-xs px-2 py-1 text-small transition-colors duration-(--duration-ui) hover:bg-surface-hover"
                    >
                      <span className="truncate text-ink">{user.name}</span>
                      <span className="figures shrink-0 text-ink-subtle">
                        {joined.format(new Date(user.createdAt))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </SidePanel>
  );
}
