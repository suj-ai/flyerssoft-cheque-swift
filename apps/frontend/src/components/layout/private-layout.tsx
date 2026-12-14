import type { LucideIcon } from 'lucide-react';
import { ChevronsUpDownIcon, LogOutIcon, MenuIcon, MoonIcon, SunIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatches } from 'react-router';
import { BrandLogo, ProductLockup } from '@/components/common/brand-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import type { SessionUser } from '@/lib/auth/session-store';
import { useThemeStore } from '@/lib/theme/theme-store';
import { cn } from '@/lib/utils';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

interface PrivateLayoutProps {
  navItems: NavItem[];
  user: SessionUser | null;
  onSignOut: () => void;
}

const initials = (name = '') =>
  name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/**
 * Authenticated app shell. From `lg` the side nav sits on the warm canvas and the page floats beside
 * it on an inset panel that scrolls on its own; below `lg` the nav is a slide-out sheet and the
 * window scrolls. The Flyers Soft | Cheque Swift lock-up heads the nav. Receives nav and sign-out
 * from the router, so it depends on no feature.
 */
export function PrivateLayout({ navItems, user, onSignOut }: PrivateLayoutProps) {
  const [navOpen, setNavOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  // ScrollRestoration only tracks the window; the desktop panel scrolls itself, so reset it per route.
  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="min-h-dvh lg:bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:flex">
        <SideNav navItems={navItems} user={user} onSignOut={onSignOut} />
      </aside>

      <Sheet open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent side="left" className="lg:hidden">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Go to a section of Cheque Swift</SheetDescription>
          <SideNav
            navItems={navItems}
            user={user}
            onSignOut={onSignOut}
            onNavigate={() => setNavOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div
        ref={panelRef}
        className="flex min-h-dvh flex-col lg:fixed lg:inset-y-2 lg:right-2 lg:left-60 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:rounded-lg lg:bg-surface-page lg:shadow-elevation-1"
      >
        <TopBar onOpenNav={() => setNavOpen(true)} />
        <main id="main" className="container-page flex-1 pt-8 pb-16">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

interface SideNavProps extends PrivateLayoutProps {
  /** Called after a link is chosen (closes the mobile sheet). */
  onNavigate?: () => void;
}

function SideNav({ navItems, user, onSignOut, onNavigate }: SideNavProps) {
  return (
    <div className="flex h-full w-full flex-col bg-canvas px-3 pt-5 pb-3">
      <Link
        to="/"
        onClick={onNavigate}
        aria-label="Cheque Swift overview"
        className="mx-1.5 mb-8 self-start rounded-sm"
      >
        <ProductLockup />
      </Link>

      <p className="mx-2.5 mb-1.5 text-label text-ink-subtle">Workspace</p>
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex h-9 items-center gap-2.5 rounded-sm px-2.5 text-body font-medium',
                // Hover is colour only: nav is used tens of times a day (Emil: reduce motion there).
                'transition-[background-color,color,box-shadow] duration-(--duration-ui) ease-out-quart',
                isActive
                  ? 'bg-surface-raised text-ink shadow-control'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    'size-4 transition-colors duration-(--duration-ui)',
                    isActive ? 'text-accent-text' : 'text-ink-subtle group-hover:text-ink-muted',
                  )}
                />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto">
        <AccountMenu user={user} onSignOut={onSignOut} />
      </div>
    </div>
  );
}

function AccountMenu({ user, onSignOut }: Pick<PrivateLayoutProps, 'user' | 'onSignOut'>) {
  const { theme, toggleTheme } = useThemeStore();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="flex w-full items-center gap-3 rounded-sm p-2 text-left transition-colors duration-(--duration-ui) hover:bg-surface-hover data-[state=open]:bg-surface-hover"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-action text-on-action">
              {initials(user?.name)}
            </AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body font-medium text-ink">{user?.name}</span>
            <span className="truncate text-label text-ink-subtle capitalize">{user?.role}</span>
          </span>
          <ChevronsUpDownIcon className="size-4 text-ink-subtle" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-60">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="text-body font-medium text-ink">{user?.name}</span>
          <span className="truncate">{user?.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={toggleTheme}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          {theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onSignOut}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface RouteHandle {
  title?: string;
}

function TopBar({ onOpenNav }: { onOpenNav: () => void }) {
  const matches = useMatches();
  const title = [...matches]
    .reverse()
    .find((match) => (match.handle as RouteHandle | undefined)?.title)?.handle as
    RouteHandle | undefined;

  return (
    <header className="sticky top-0 z-20 border-b bg-surface-page/85 backdrop-blur-md">
      <div className="container-page flex h-14 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 lg:hidden"
          onClick={onOpenNav}
          aria-label="Open navigation"
        >
          <MenuIcon />
        </Button>
        <Link to="/" aria-label="Cheque Swift overview" className="rounded-sm lg:hidden">
          <BrandLogo variant="mark" />
        </Link>
        <p className="flex min-w-0 items-center gap-2 text-body">
          <span className="hidden text-ink-subtle sm:inline">Cheque Swift</span>
          <span aria-hidden className="hidden text-line-control sm:inline">
            /
          </span>
          <span className="truncate font-medium text-ink">{title?.title ?? 'Overview'}</span>
        </p>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
