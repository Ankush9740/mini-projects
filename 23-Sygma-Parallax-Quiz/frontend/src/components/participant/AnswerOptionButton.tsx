import { Check, X } from 'lucide-react';
import { getOptionLetter } from '../../lib/constants';

type OptionState =
  | 'default'
  | 'selected'
  | 'submitted'
  | 'locked'
  | 'revealed-correct'
  | 'revealed-wrong'
  | 'revealed-neutral';

interface AnswerOptionButtonProps {
  index: number;
  text: string;
  state: OptionState;
  percentage?: number;
  answerCount?: number;
  disabled: boolean;
  onSelect: (index: number) => void;
}

export function AnswerOptionButton({
  index,
  text,
  state,
  percentage,
  answerCount,
  disabled,
  onSelect,
}: AnswerOptionButtonProps) {
  const label = getOptionLetter(index);

  const containerClasses: Record<OptionState, string> = {
    default:
      'border-border-strong bg-card text-ink hover:border-primary hover:bg-lavender-tint cursor-pointer',
    selected:
      'border-primary bg-lavender-soft text-ink ring-2 ring-violet/35 cursor-default',
    submitted:
      'border-primary bg-primary text-ink-on-dark ring-2 ring-violet/35 cursor-default',
    locked:
      'border-border-subtle bg-surface-muted text-ink-secondary cursor-default opacity-80',
    'revealed-correct':
      'border-success bg-success-soft text-ink ring-2 ring-success/25 cursor-default',
    'revealed-wrong':
      'border-danger bg-danger-soft text-ink ring-2 ring-danger/20 cursor-default',
    'revealed-neutral':
      'border-border-subtle bg-card text-ink-secondary cursor-default opacity-85',
  };

  const badgeClasses: Record<OptionState, string> = {
    default: 'border-border-strong bg-surface-muted text-ink',
    selected: 'border-primary bg-primary text-ink-on-dark',
    submitted: 'border-lavender/50 bg-ink-on-dark text-primary',
    locked: 'border-border-subtle bg-card text-ink-secondary',
    'revealed-correct': 'border-success bg-success text-ink-on-dark',
    'revealed-wrong': 'border-danger bg-danger text-ink-on-dark',
    'revealed-neutral': 'border-border-subtle bg-surface-muted text-ink-secondary',
  };

  const isRevealed =
    state === 'revealed-correct' ||
    state === 'revealed-wrong' ||
    state === 'revealed-neutral';

  const barBg =
    state === 'revealed-correct'
      ? 'bg-success/15'
      : state === 'revealed-wrong'
        ? 'bg-danger/12'
        : 'bg-primary/8';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(index)}
      aria-pressed={state === 'selected' || state === 'submitted'}
      aria-keyshortcuts={index >= 0 && index <= 3 ? `${index + 1} ${label}` : undefined}
      className={`transition-select relative flex min-h-[64px] w-full items-center gap-3.5 overflow-hidden rounded-xl border px-4 py-3.5 text-left md:min-h-[84px] md:px-5 ${containerClasses[state]}`}
    >
      {isRevealed && percentage !== undefined && (
        <span
          aria-hidden="true"
          className={`animate-bar-grow pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-300 ease-out ${barBg}`}
          style={{ width: `${percentage}%` }}
        />
      )}

      <span
        className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border font-display text-sm font-bold ${badgeClasses[state]}`}
      >
        {label}
      </span>

      <span className="relative z-10 min-w-0 flex-1 text-base font-semibold leading-snug">
        {text}
      </span>

      <span className="relative z-10 flex shrink-0 items-center gap-2">
        {isRevealed && answerCount !== undefined && (
          <span className="tabular-nums font-mono text-xs font-semibold text-ink-secondary">
            {answerCount}
          </span>
        )}
        {(state === 'submitted' || state === 'revealed-correct') && (
          <Check
            className={`h-5 w-5 shrink-0 ${
              state === 'submitted' ? 'text-ink-on-dark' : 'text-success'
            }`}
            strokeWidth={2.75}
            aria-hidden="true"
          />
        )}
        {state === 'revealed-wrong' && (
          <X className="h-5 w-5 shrink-0 text-danger" strokeWidth={2.75} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
