import { Badge } from '@/components/ui/badge';
import type { UserRole, UserStatus } from '../types/user.types';

const STATUS_VARIANT = {
  active: 'success',
  invited: 'secondary',
  suspended: 'destructive',
} as const satisfies Record<UserStatus, 'success' | 'secondary' | 'destructive'>;

/** State by shape as well as colour: solid = settled, ring = waiting, square = blocked. */
const STATUS_DOT = {
  active: 'size-1.5 rounded-full bg-current',
  invited: 'size-1.5 rounded-full ring-1 ring-current',
  suspended: 'size-1.5 rounded-[1px] bg-current',
} as const satisfies Record<UserStatus, string>;

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge variant={STATUS_VARIANT[status]} className="capitalize">
      <span aria-hidden className={STATUS_DOT[status]} />
      {status}
    </Badge>
  );
}

export function UserRoleBadge({ role }: { role: UserRole }) {
  return (
    <Badge variant={role === 'admin' ? 'default' : 'outline'} className="capitalize">
      {role}
    </Badge>
  );
}
