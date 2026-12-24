interface ProjectorTimerRingProps {
  remainingMs: number;
  timeLimitSeconds: number;
  expired: boolean;
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ProjectorTimerRing({
  remainingMs,
  timeLimitSeconds,
  expired,
}: ProjectorTimerRingProps) {
  const totalMs = Math.max(1000, timeLimitSeconds * 1000);
  const ratio = expired ? 0 : Math.max(0, Math.min(1, remainingMs / totalMs));
  const secondsLeft = expired ? 0 : Math.ceil(remainingMs / 1000);

  const isUrgent = !expired && secondsLeft <= 5;
  const isWarning = !expired && !isUrgent && ratio <= 0.35;

  const strokeColor = expired
    ? 'var(--color-timer-expired)'
    : isUrgent
      ? 'var(--color-timer-urgent)'
      : isWarning
        ? 'var(--color-timer-warning)'
        : 'var(--color-timer-active)';

  const dashOffset = CIRCUMFERENCE * (1 - ratio);

  return (
    <div
      className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28 xl:h-32 xl:w-32"
      role="timer"
      aria-live="off"
      aria-label={expired ? 'Time expired' : `${secondsLeft} seconds remaining`}
    >
      <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="var(--color-timer-surface)"
          stroke="var(--color-timer-track)"
          strokeWidth="7"
        />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke={strokeColor}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset,stroke] duration-150 ease-linear"
        />
      </svg>
      <span
        className={`tabular-nums absolute font-mono text-3xl font-bold xl:text-4xl ${
          isUrgent ? 'text-danger-soft' : expired ? 'text-ink-on-dark-muted' : 'text-ink-on-dark'
        }`}
      >
        {secondsLeft}
      </span>
    </div>
  );
}
