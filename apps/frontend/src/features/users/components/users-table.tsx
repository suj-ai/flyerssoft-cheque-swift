import { MoreHorizontalIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { User } from '../types/user.types';
import { UserRoleBadge, UserStatusBadge } from './user-badges';

interface UsersTableProps {
  users: User[];
  /** Dims rows while the next page loads (previous data stays on screen). */
  isFetching?: boolean;
  canManage: boolean;
  onDelete: (user: User) => void;
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function UsersTable({ users, isFetching, canManage, onDelete }: UsersTableProps) {
  return (
    <div className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1">
      <Table
        className={cn('transition-opacity duration-(--duration-ui)', isFetching && 'opacity-60')}
      >
        <UsersTableHeader canManage={canManage} />
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell>
                <Link to={`/users/${user.id}`} className="group flex items-center gap-3 rounded-sm">
                  <Avatar className="size-8">
                    <AvatarFallback>{initials(user.name)}</AvatarFallback>
                  </Avatar>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium text-ink underline-offset-4 group-hover:underline">
                      {user.name}
                    </span>
                    <span className="truncate text-small text-ink-muted">{user.email}</span>
                  </span>
                </Link>
              </TableCell>
              <TableCell>
                <UserRoleBadge role={user.role} />
              </TableCell>
              <TableCell>
                <UserStatusBadge status={user.status} />
              </TableCell>
              <TableCell className="text-ink-muted">
                {dateFormat.format(new Date(user.createdAt))}
              </TableCell>
              {canManage && (
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Actions for ${user.name}`}
                      >
                        <MoreHorizontalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link to={`/users/${user.id}`}>View profile</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onSelect={() => onDelete(user)}>
                        Delete user
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function UsersTableHeader({ canManage }: { canManage: boolean }) {
  return (
    <TableHeader>
      <TableRow className="hover:bg-transparent">
        {['User', 'Role', 'Status', 'Joined'].map((label) => (
          <TableHead key={label}>{label}</TableHead>
        ))}
        {canManage && <TableHead className="w-12" aria-label="Actions" />}
      </TableRow>
    </TableHeader>
  );
}

/** Same columns and row height as the real table, so content swaps in with no layout shift. */
export function UsersTableSkeleton({ rows = 8, canManage }: { rows?: number; canManage: boolean }) {
  return (
    <div
      className="overflow-hidden rounded-md bg-surface-raised shadow-elevation-1"
      aria-busy="true"
    >
      <Table>
        <UsersTableHeader canManage={canManage} />
        <TableBody>
          {Array.from({ length: rows }, (_, index) => (
            <TableRow key={index}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3.5 w-48" />
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-24" />
              </TableCell>
              {canManage && <TableCell />}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
