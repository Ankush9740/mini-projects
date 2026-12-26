import { Users } from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import { getOptionLetter } from '../../lib/constants';
import type { SessionStateView } from '../../types/protocol';
import { FormattedQuizContent, hasFencedCode, looksLikePlainCodeBlock } from './FormattedQuizContent';
import { ProjectorTimerRing } from './ProjectorTimerRing';

const OPTION_ACCENTS = [
  'bg-option-a text-ink-on-dark',
  'bg-option-b text-ink-on-dark',
  'bg-option-c text-ink-on-dark',
  'bg-option-d text-ink-on-dark',
] as const;

function getQuestionTypographyClasses(question: string): string {
  const isCode = hasFencedCode(question) || looksLikePlainCodeBlock(question);
  const lineCount = question.split('\n').length;
  const length = question.trim().length;

  if (isCode || lineCount >= 3 || length > 170) {
    return 'text-[clamp(1.2rem,2.9dvh,2.05rem)] leading-[1.28]';
  }
  if (length > 90 || lineCount === 2) {
    return 'text-[clamp(1.5rem,3.9dvh,2.75rem)] leading-[1.22]';
  }
  return 'text-[clamp(1.75rem,4.75dvh,3.45rem)] leading-[1.15]';
}

function getOptionTypographyClasses(options: readonly string[]): string {
  const maxLen = Math.max(...options.map((opt) => opt.trim().length));
  const hasMultiline = options.some((opt) => opt.includes('\n'));

  if (hasMultiline || maxLen > 90) {
    return 'text-[clamp(1.05rem,2.4dvh,1.55rem)] leading-[1.3]';
  }
  if (maxLen > 42) {
    return 'text-[clamp(1.2rem,3dvh,1.9rem)] leading-[1.26]';
  }
  return 'text-[clamp(1.35rem,3.6dvh,2.35rem)] leading-[1.2]';
}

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

  const questionTypeClass = getQuestionTypographyClasses(question.question);
  const optionTypeClass = getOptionTypographyClasses(question.options);

  return (
    <div
      key={question.index}
      className="animate-screen-in flex min-h-0 flex-1 flex-col gap-[clamp(0.6rem,1.6dvh,1.35rem)]"
    >
      {/* Question progress rail */}
      <div
        aria-label={`Progress: question ${question.index + 1} of ${sessionState.quiz.totalQuestions}`}
        className="flex shrink-0 gap-1.5"
      >
        {Array.from({ length: sessionState.quiz.totalQuestions }, (_, idx) => {
          const isCurrent = idx === question.index;
          const isPast = idx < question.index;
          return (
            <span
              key={idx}
              className={`h-1 flex-1 rounded-full transition-colors ${
                isCurrent
                  ? 'bg-violet'
                  : isPast
                    ? 'bg-[#34D399]/70'
                    : 'bg-lavender/15'
              }`}
            />
          );
        })}
      </div>

      {/* Top row: Question counter, height-responsive timer ring, answer progress */}
      <div className="flex shrink-0 items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold tracking-[0.18em] text-[#CDB7FF] uppercase sm:text-sm xl:text-base">
            Question{' '}
            <span className="tabular-nums font-mono text-ink-on-dark">
              {String(question.index + 1).padStart(2, '0')} /{' '}
              {String(sessionState.quiz.totalQuestions).padStart(2, '0')}
            </span>
          </p>
          <p className="text-xs font-medium text-ink-on-dark-muted xl:text-sm">
            {expired
              ? 'Time expired — waiting for reveal'
              : 'Choose your answer on your device'}
          </p>
        </div>

        <ProjectorTimerRing
          remainingMs={remainingMs}
          timeLimitSeconds={question.timeLimit}
          expired={expired}
        />

        <div className="hidden text-right sm:block">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-[#CDB7FF] uppercase">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Answers
          </p>
          <p className="tabular-nums mt-0.5 font-mono text-[clamp(1.5rem,3.4dvh,2.4rem)] font-bold leading-none text-ink-on-dark">
            {sessionState.answeredCount}
            <span className="text-[clamp(1.05rem,2.1dvh,1.5rem)] font-medium text-ink-on-dark-muted">
              /{sessionState.participantCount}
            </span>
          </p>
        </div>
      </div>

      {/* Compact, bounded, content-driven hero question section (supports code & long text) */}
      <section className="quiz-question-surface relative max-h-[42dvh] shrink-0 overflow-y-auto rounded-2xl px-6 py-[clamp(0.85rem,2.2dvh,1.75rem)] text-center sm:px-10 xl:px-14">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-lavender/30"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-lavender/30"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-lavender/20"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-2.5 w-2.5 border-r border-b border-lavender/20"
        />
        <div
          role="heading"
          aria-level={1}
          className={`mx-auto max-w-6xl text-balance font-display font-bold tracking-[-0.02em] text-ink-on-dark ${questionTypeClass}`}
        >
          <FormattedQuizContent content={question.question} mode="question" />
        </div>
      </section>

      {/* Auditorium 2x2 option grid — uniform card dimensions, larger readable text */}
      <section
        aria-label="Answer options"
        className="grid min-h-0 flex-1 grid-cols-1 gap-[clamp(0.7rem,1.7dvh,1.4rem)] md:grid-cols-2 md:grid-rows-2"
      >
        {question.options.map((option, index) => (
          <div
            key={index}
            className="flex h-full min-h-[clamp(76px,12dvh,140px)] items-center gap-4 overflow-y-auto rounded-2xl border border-[#48327D] bg-[#1E133D]/92 px-5 py-4 md:px-7 xl:gap-6 xl:px-8"
          >
            <span
              className={`font-display flex h-[clamp(2.75rem,6.4dvh,4.25rem)] w-[clamp(2.75rem,6.4dvh,4.25rem)] shrink-0 items-center justify-center rounded-xl text-[clamp(1.25rem,3dvh,2rem)] font-bold shadow-sm ${
                OPTION_ACCENTS[index] ?? 'bg-primary text-ink-on-dark'
              }`}
            >
              {getOptionLetter(index)}
            </span>
            <span
              className={`min-w-0 flex-1 font-sans font-semibold text-ink-on-dark ${optionTypeClass}`}
            >
              <FormattedQuizContent content={option} mode="option" />
            </span>
          </div>
        ))}
      </section>

      {/* Bottom countdown rail + mobile answer count */}
      <div className="shrink-0 space-y-1.5">
        <div className="flex items-center justify-between text-xs font-medium text-ink-on-dark-muted sm:hidden">
          <span>
            <span className="tabular-nums font-mono font-bold text-ink-on-dark">
              {sessionState.answeredCount}/{sessionState.participantCount}
            </span>{' '}
            answered
          </span>
          <span className="tabular-nums font-mono">{participationPct}%</span>
        </div>
        <div className="h-[clamp(5px,0.85dvh,8px)] w-full overflow-hidden rounded-full bg-deep-elevated/90">
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-150 ease-linear ${
              expired
                ? 'bg-timer-expired'
                : Math.ceil(remainingMs / 1000) <= 5
                  ? 'bg-[#F87171]'
                  : 'bg-violet'
            }`}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
