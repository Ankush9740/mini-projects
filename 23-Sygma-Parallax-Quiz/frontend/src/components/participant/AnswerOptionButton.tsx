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
  tone?: 'light' | 'dark';
}

export function AnswerOptionButton({
  index,
  text,
  state,
  percentage,
  answerCount,
  disabled,
  onSelect,
  tone = 'light',
}: AnswerOptionButtonProps) {
  const label = getOptionLetter(index);

  const isDark = tone === 'dark';

  const lightContainerClasses: Record<OptionState, string> = {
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

  const darkContainerClasses: Record<OptionState, string> = {
    default:
      'quiz-option-dark border-[#48327D] bg-[#1E133D]/92 text-ink-on-dark hover:border-lavender/80 hover:bg-[#291A54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender cursor-pointer',
    selected:
      'border-lavender bg-primary/45 text-ink-on-dark ring-2 ring-violet/60 cursor-default',
    submitted:
      'border-[#D9C7FF] bg-primary text-ink-on-dark ring-2 ring-violet/60 shadow-[0_14px_30px_-14px_rgba(145,77,255,0.78)] cursor-default',
    locked:
      'border-deep-border/70 bg-[#140B29]/55 text-[#8E81B0] cursor-default opacity-55',
    'revealed-correct':
      'border-[#34D399]/80 bg-[#0E7A55]/24 text-[#ECFDF5] ring-2 ring-[#34D399]/30 cursor-default',
    'revealed-wrong':
      'border-[#F87171]/75 bg-[#B42318]/24 text-[#FEF2F2] ring-2 ring-[#F87171]/25 cursor-default',
    'revealed-neutral':
      'border-deep-border/70 bg-[#160D2E]/75 text-[#B4A6D6] cursor-default opacity-75',
  };

  const lightBadgeClasses: Record<OptionState, string> = {
    default: 'border-border-strong bg-surface-muted text-ink',
    selected: 'border-primary bg-primary text-ink-on-dark',
    submitted: 'border-lavender/50 bg-ink-on-dark text-primary',
    locked: 'border-border-subtle bg-card text-ink-secondary',
    'revealed-correct': 'border-success bg-success text-ink-on-dark',
    'revealed-wrong': 'border-danger bg-danger text-ink-on-dark',
    'revealed-neutral': 'border-border-subtle bg-surface-muted text-ink-secondary',
  };

  const darkBadgeClasses: Record<OptionState, string> = {
    default:
      'border-lavender/30 bg-[#130A26] text-[#DCD0F7] group-hover:border-lavender/70 group-hover:text-ink-on-dark',
    selected: 'border-lavender bg-violet text-ink-on-dark',
    submitted: 'border-ink-on-dark/20 bg-ink-on-dark text-primary',
    locked: 'border-deep-border/60 bg-deep/60 text-[#7A6F9B]',
    'revealed-correct': 'border-[#34D399] bg-[#0E7A55] text-[#ECFDF5]',
    'revealed-wrong': 'border-[#F87171] bg-[#B42318] text-[#FEF2F2]',
    'revealed-neutral': 'border-deep-border/80 bg-deep/70 text-[#9B8FC0]',
  };

  const containerClasses = isDark ? darkContainerClasses : lightContainerClasses;
  const badgeClasses = isDark ? darkBadgeClasses : lightBadgeClasses;

  const isRevealed =
    state === 'revealed-correct' ||
    state === 'revealed-wrong' ||
    state === 'revealed-neutral';

  const barBg = isDark
    ? state === 'revealed-correct'
      ? 'bg-[#34D399]/18'
      : state === 'revealed-wrong'
        ? 'bg-[#F87171]/18'
        : 'bg-lavender/10'
    : state === 'revealed-correct'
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
      className={`transition-select group relative flex w-full items-center gap-4 overflow-hidden rounded-xl border px-4 py-3.5 text-left md:px-5 ${
        isDark ? 'min-h-[70px] md:min-h-[92px] xl:min-h-[104px]' : 'min-h-[64px] md:min-h-[84px]'
      } ${containerClasses[state]}`}
    >
      {isRevealed && percentage !== undefined && (
        <span
          aria-hidden="true"
          className={`animate-bar-grow pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-300 ease-out ${barBg}`}
          style={{ width: `${percentage}%` }}
        />
      )}

      <span
        className={`transition-select relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-display text-sm font-bold ${
          isDark ? 'md:h-10 md:w-10 md:text-[15px]' : ''
        } ${badgeClasses[state]}`}
      >
        {label}
      </span>

      <span
        className={`relative z-10 min-w-0 flex-1 break-words font-sans font-semibold leading-snug ${
          isDark ? 'text-base md:text-[17px]' : 'text-base'
        }`}
      >
        {text}
      </span>

      <span className="relative z-10 flex shrink-0 items-center gap-2">
        {isRevealed && answerCount !== undefined && (
          <span
            className={`tabular-nums font-mono text-xs font-semibold ${
              isDark ? 'text-[#CFC4EB]' : 'text-ink-secondary'
            }`}
          >
            {answerCount}
          </span>
        )}
        {(state === 'submitted' || state === 'revealed-correct') && (
          <Check
            className={`h-5 w-5 shrink-0 ${
              state === 'submitted'
                ? 'text-ink-on-dark'
                : isDark
                  ? 'text-[#34D399]'
                  : 'text-success'
            }`}
            strokeWidth={2.75}
            aria-hidden="true"
          />
        )}
        {state === 'revealed-wrong' && (
          <X
            className={`h-5 w-5 shrink-0 ${isDark ? 'text-[#F87171]' : 'text-danger'}`}
            strokeWidth={2.75}
            aria-hidden="true"
          />
        )}
      </span>
    </button>
  );
}
