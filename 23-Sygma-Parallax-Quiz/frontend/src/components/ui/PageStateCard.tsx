import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type StateCardTone = 'light' | 'dark';

export interface PageLoadingCardProps {
  message: string;
  tone?: StateCardTone;
  className?: string;
}

export function PageLoadingCard({
  message,
  tone = 'light',
  className = '',
}: PageLoadingCardProps) {
  if (tone === 'dark') {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-1 flex-col items-center justify-center text-center ${className}`}
      >
        <Loader2 className="h-10 w-10 animate-spin text-lavender" aria-hidden="true" />
        <p className="mt-4 text-lg font-medium text-ink-on-dark-muted">{message}</p>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-card px-6 py-16 text-center ${className}`}
    >
      <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-ink-secondary">{message}</p>
    </div>
  );
}

export interface PageErrorCardProps {
  title: string;
  message: string;
  tone?: StateCardTone;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function PageErrorCard({
  title,
  message,
  tone = 'light',
  icon,
  action,
  className = '',
}: PageErrorCardProps) {
  if (tone === 'dark') {
    return (
      <div
        role="alert"
        className={`mx-auto flex max-w-lg flex-1 flex-col items-center justify-center text-center ${className}`}
      >
        {icon && (
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-xl border border-danger-border/40 bg-danger/15 text-danger-soft">
            {icon}
          </div>
        )}
        <h1 className="text-2xl font-bold text-ink-on-dark">{title}</h1>
        <p className="mt-2 text-base text-ink-on-dark-muted">{message}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={`rounded-xl border border-danger-border bg-card p-6 text-center ${className}`}
    >
      {icon && (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-danger-soft text-danger">
          {icon}
        </div>
      )}
      <h1 className="text-lg font-bold text-ink">{title}</h1>
      <p className="mt-1.5 text-sm text-ink-secondary">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
