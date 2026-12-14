import { ArrowLeftIcon } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useUser } from '../apis/users.queries';
import { UserRoleBadge, UserStatusBadge } from '../components/user-badges';

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' });

export function UserDetailPage() {
  const { id = '' } = useParams();
  const user = useUser(id);

  const back = (
    <Button variant="ghost" size="sm" asChild className="w-fit">
      <Link to="/users">
        <ArrowLeftIcon />
        All users
      </Link>
    </Button>
  );

  if (user.isPending) {
    return (
      <div className="flex flex-col gap-8">
        {back}
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-5 w-80" />
        </div>
        <Skeleton className="h-44 w-full rounded-md" />
      </div>
    );
  }

  if (user.isError) {
    return (
      <div className="flex flex-col gap-8">
        {back}
        <EmptyState title="This user is not available" description={user.error.message} />
      </div>
    );
  }

  const { data } = user;
  const facts = [
    { label: 'Email', value: data.email },
    { label: 'Member since', value: dateTime.format(new Date(data.createdAt)) },
    { label: 'Last updated', value: dateTime.format(new Date(data.updatedAt)) },
    { label: 'User ID', value: data.id, mono: true },
  ];

  return (
    <div className="flex flex-col gap-8">
      {back}
      <PageHeader title={data.name} description={data.email} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            Account <UserRoleBadge role={data.role} /> <UserStatusBadge status={data.status} />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col gap-1">
                <dt className="text-label text-ink-subtle">{fact.label}</dt>
                <dd
                  className={
                    fact.mono
                      ? 'font-mono text-code text-ink-muted'
                      : 'text-body font-medium text-ink'
                  }
                >
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
