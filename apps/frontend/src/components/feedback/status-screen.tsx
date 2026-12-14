import type { ReactNode } from 'react';
import { ProductLockup } from '@/components/common/brand-logo';

interface StatusScreenProps {
  /** Short status line, e.g. "404 · Not found". Shown under the heading, never as an eyebrow. */
  code: string;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

/** Full-page status (404, crash): the lock-up, one h1, what happened, one next step. */
export function StatusScreen({ code, title, description, actions, children }: StatusScreenProps) {
  return (
    <main className="container-page flex min-h-dvh flex-col justify-center gap-8 py-16">
      <ProductLockup />
      <div className="flex max-w-xl flex-col gap-3">
        <h1 className="text-h1 text-ink">{title}</h1>
        <p className="text-body-lg text-ink-muted">{description}</p>
        <p className="font-mono text-code text-ink-subtle">{code}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      {children}
    </main>
  );
}
