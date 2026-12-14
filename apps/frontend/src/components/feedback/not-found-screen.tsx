import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { StatusScreen } from './status-screen';

export function NotFoundScreen() {
  return (
    <StatusScreen
      code="404 · Not found"
      title="This page does not exist"
      description="The link may be outdated or mistyped. Head back to the dashboard to continue."
      actions={
        <Button asChild>
          <Link to="/">Go to dashboard</Link>
        </Button>
      }
    />
  );
}
