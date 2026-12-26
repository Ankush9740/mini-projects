import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  remainingMs: number;
  timeLimitSeconds: number;
  expired: boolean;
  tone?: 'light' | 'dark';
}

export function CountdownTimer({
  remainingMs,
  timeLimitSeconds,
  expired,
  tone = 'light',
}: CountdownTimerProps) {
  const totalMs = Math.max(1000, timeLimitSeconds * 1000);
  const ratio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const isUrgent = !expired && secondsLeft <= 5;
  const isWarning = !expired && !isUrgent && ratio <= 0.35;

  if (tone === 'dark') {
    const barColor = expired
      ? 'bg-timer-expired'
      : isUrgent
        ? 'bg-[#F87171]'
        : isWarning
          ? 'bg-[#FBBF24]'
          : 'bg-violet';

    const pillClasses = expired
      ? 'border-deep-border bg-deep/75 text-stage-ink-dim'
      : isUrgent
        ? 'quiz-timer-urgent border-[#F87171]/60 bg-[#3B1525]/90 text-[#FECACA]'
        : isWarning
          ? 'border-[#FBBF24]/50 bg-[#3A2408]/85 text-[#FDE68A]'
          : 'border-lavender/35 bg-deep/85 text-ink-on-dark';

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-bold tracking-[0.16em] text-[#CDB7FF] uppercase">
            {expired ? 'Time expired' : 'Time remaining'}
          </span>
          <div
            aria-live="off"
            aria-label={expired ? 'Time expired' : `${secondsLeft} seconds remaining`}
            className={`tabular-nums inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-lg font-bold leading-none transition-colors duration-200 sm:text-xl ${pillClasses}`}
          >
            <Clock className="h-4 w-4 shrink-0 opacity-85" aria-hidden="true" />
            <span>{expired ? '0s' : `${secondsLeft}s`}</span>
          </div>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-deep/90 ring-1 ring-lavender/10">
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-150 ease-linear ${barColor}`}
            style={{ width: `${expired ? 0 : ratio * 100}%` }}
          />
        </div>
      </div>
    );
  }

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
