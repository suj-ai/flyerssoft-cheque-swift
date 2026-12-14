import { ScanLineIcon } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import {
  DemoDataBadge,
  DeskLead,
  DeskQueue,
  MyDayTally,
  operatingHour,
  PresentmentClock,
  SessionPulse,
  StartNextReview,
  useDemoClock,
} from '@/features/cheques';
import { useSessionStore } from '@/lib/auth/session-store';
import { StaffPanel } from '../components/staff-panel';

const greeting = (hour: number) =>
  hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

/**
 * The operator's desk: what is waiting on them, soonest due first, and the way into the next
 * cheque. The rail keeps the clock, their own tally and the session pulse; Clearing has the rest.
 */
export function DashboardPage() {
  const user = useSessionStore((state) => state.user);
  const now = useDemoClock();
  const hello = greeting(operatingHour(now));
  const firstName = user?.name.split(' ')[0];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={firstName ? `${hello}, ${firstName}` : hello}
        description={<DeskLead />}
        actions={
          <>
            <DemoDataBadge />
            <Button variant="secondary" asChild>
              <Link to="/capture">
                <ScanLineIcon />
                Capture cheque
              </Link>
            </Button>
            <StartNextReview className="max-sm:order-first max-sm:w-full" />
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <DeskQueue />
        <aside
          aria-label="Your day and the session"
          className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-1"
        >
          <PresentmentClock />
          <MyDayTally />
          <SessionPulse />
          {user?.role === 'admin' && <StaffPanel />}
        </aside>
      </div>
    </div>
  );
}
