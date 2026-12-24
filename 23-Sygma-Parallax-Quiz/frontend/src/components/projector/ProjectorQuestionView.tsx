import { Users } from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import { getOptionLetter } from '../../lib/constants';
import type { SessionStateView } from '../../types/protocol';
import { ProjectorTimerRing } from './ProjectorTimerRing';

const OPTION_ACCENTS = [
  'bg-option-a text-ink-on-dark',
  'bg-option-b text-ink-on-dark',
  'bg-option-c text-ink-on-dark',
  'bg-option-d text-ink-on-dark',
] as const;

interface ProjectorQuestionViewProps {
  sessionState: SessionStateView;
  serverOffsetMs: number;
}

export function ProjectorQuestionView({
  sessionState,
  serverOffsetMs,
}: ProjectorQuestionViewProps) {
  const question = sessionState.activeQuestion;
  const { remainingMs, expired } = useCountdown(
    sessionState.questionEndsAt,
    serverOffsetMs,
    sessionState.phase === 'question',
  );

  if (!question) {
    return null;
  }

  const totalMs = Math.max(1000, question.timeLimit * 1000);
  const ratio = expired ? 0 : Math.max(0, Math.min(1, remainingMs / totalMs));
  const participationPct =
    sessionState.participantCount > 0
      ? Math.round((sessionState.answeredCount / sessionState.participantCount) * 100)
      : 0;

  return (
    <div
      key={question.index}
      className="animate-screen-in flex flex-1 flex-col justify-between gap-6 xl:gap-8"
    >
      {/* Top row: Question badge, timer ring, submission counter */}
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-2 rounded-lg border border-lavender/35 bg-deep-elevated px-4 py-1.5 text-sm font-semibold text-lavender xl:text-base">
            Question{' '}
            <span className="tabular-nums font-mono font-bold text-ink-on-dark">
              {question.index + 1} / {sessionState.quiz.totalQuestions}
            </span>
          </span>
          <p className="text-xs font-medium text-ink-on-dark-muted xl:text-sm">
            {expired ? 'Time expired — waiting for answer reveal' : 'Choose your answer on your device'}
          </p>
        </div>

        <ProjectorTimerRing
          remainingMs={remainingMs}
          timeLimitSeconds={question.timeLimit}
          expired={expired}
        />

        <div className="hidden rounded-xl border border-deep-border bg-deep-elevated px-5 py-3 text-right sm:block">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.1em] text-lavender uppercase">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Answers
          </p>
          <p className="tabular-nums mt-0.5 font-mono text-2xl font-bold text-ink-on-dark xl:text-3xl">
            {sessionState.answeredCount}
            <span className="text-lg font-medium text-ink-on-dark-muted xl:text-xl">
              /{sessionState.participantCount}
            </span>
          </p>
        </div>
      </div>

      {/* Center hero question text */}
      <section className="flex flex-1 items-center justify-center rounded-2xl border border-deep-border bg-deep-elevated/85 px-6 py-10 text-center sm:px-10 xl:px-16 xl:py-14">
        <h1 className="max-w-5xl text-3xl font-bold leading-[1.2] tracking-tight text-ink-on-dark sm:text-4xl lg:text-[44px] xl:text-[52px]">
          {question.question}
        </h1>
      </section>

      {/* Large auditorium 2x2 option grid — zero correctness leakage */}
      <section
        aria-label="Answer options"
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:gap-5"
      >
        {question.options.map((option, index) => (
          <div
            key={index}
            className="flex min-h-[96px] items-center gap-4 rounded-xl border border-deep-border bg-deep-elevated px-5 py-4 xl:min-h-[116px] xl:gap-5 xl:px-7"
          >
            <span
              className={`font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-2xl font-bold xl:h-14 xl:w-14 xl:text-3xl ${
                OPTION_ACCENTS[index] ?? 'bg-primary text-ink-on-dark'
              }`}
            >
              {getOptionLetter(index)}
            </span>
            <span className="text-xl font-semibold leading-snug text-ink-on-dark xl:text-2xl">
              {option}
            </span>
          </div>
        ))}
      </section>

      {/* Subtle bottom progress bar + mobile answer count */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-ink-on-dark-muted sm:hidden">
          <span>
            <span className="tabular-nums font-mono font-bold text-ink-on-dark">
              {sessionState.answeredCount}/{sessionState.participantCount}
            </span>{' '}
            answered
          </span>
          <span className="tabular-nums font-mono">{participationPct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-deep-elevated">
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-150 ease-linear ${
              expired
                ? 'bg-ink-secondary'
                : Math.ceil(remainingMs / 1000) <= 5
                  ? 'bg-danger'
                  : 'bg-violet'
            }`}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
