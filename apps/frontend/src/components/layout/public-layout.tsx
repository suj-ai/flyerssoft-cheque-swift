import { Link, Outlet } from 'react-router';
import { ProductLockup } from '@/components/common/brand-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';

/**
 * Shell for signed-out pages: the form column on the left; from `lg`, an aubergine brand panel on
 * the right that carries the lock-up, so the sign-in screen opens in the product's own colours.
 */
export function PublicLayout() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
      <div className="flex min-h-dvh flex-col">
        <header className="flex h-20 items-center justify-between px-6 sm:px-10">
          <Link to="/login" aria-label="Cheque Swift sign in" className="rounded-sm lg:invisible">
            <ProductLockup />
          </Link>
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-start justify-center px-6 py-10 sm:items-center sm:px-10">
          <Outlet />
        </main>
      </div>

      <aside
        aria-hidden
        className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-b from-panel to-panel-deep p-12 lg:flex"
      >
        <ProductLockup tone="on-dark" />
        <div className="flex flex-col gap-4">
          <p className="max-w-sm text-h1 text-panel-ink-strong">
            Every cheque, from capture to clearance.
          </p>
          <p className="max-w-sm text-body-lg text-panel-ink">
            The cheque operations workspace for your clearing team, by Flyers Soft.
          </p>
        </div>
      </aside>
    </div>
  );
}
