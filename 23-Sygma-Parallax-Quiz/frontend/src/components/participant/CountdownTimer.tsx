import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  remainingMs: number;
  timeLimitSeconds: number;
  expired: boolean;
}

export function CountdownTimer({ remainingMs, timeLimitSeconds, expired }: CountdownTimerProps) {
  const totalMs = Math.max(1000, timeLimitSeconds * 1000);
  const ratio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const isUrgent = !expired && secondsLeft <= 5;
  const isWarning = !expired && !isUrgent && ratio <= 0.35;

  const barColor = expired
    ? 'bg-border-strong'
    : isUrgent
      ? 'bg-danger'
      : isWarning
        ? 'bg-warning'
        : 'bg-violet';

  const pillClasses = expired
    ? 'border-border-strong bg-surface-muted text-ink-secondary'
    : isUrgent
      ? 'border-danger-border bg-danger-soft text-danger'
      : isWarning
        ? 'border-warning-border bg-warning-soft text-warning'
        : 'border-deep-border bg-deep text-ink-on-dark';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-ink-secondary uppercase">
          {expired ? 'Time is up' : 'Time remaining'}
        </span>
        <div
          aria-live="off"
          aria-label={expired ? 'Time expired' : `${secondsLeft} seconds remaining`}
          className={`tabular-nums inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-sm font-bold ${pillClasses}`}
        >
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{expired ? '0s' : `${secondsLeft}s`}</span>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-150 ease-linear ${barColor}`}
          style={{ width: `${expired ? 0 : ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
