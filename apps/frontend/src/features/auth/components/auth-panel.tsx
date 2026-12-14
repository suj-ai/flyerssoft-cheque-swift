import type { ReactNode } from 'react';

interface AuthPanelProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Shared frame for the sign-in and sign-up pages: one h1, the form panel, a switch link. */
export function AuthPanel({ title, description, children, footer }: AuthPanelProps) {
  return (
    // Seen once per session: a single short entrance is earned here (Emil: rare → can animate).
    <div className="flex w-full max-w-100 animate-fade-up flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-h1 text-ink">{title}</h1>
        <p className="text-body text-ink-muted">{description}</p>
      </div>
      <div className="rounded-lg bg-surface-raised p-6 shadow-elevation-1">{children}</div>
      <p className="text-body text-ink-muted">{footer}</p>
    </div>
  );
}
