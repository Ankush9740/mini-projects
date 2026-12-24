import { useMemo } from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import { assignCharacterVariants } from '../../lib/characters';
import { getOptionLetter } from '../../lib/constants';
import type { AnswerRevealSummary, SessionStateView } from '../../types/protocol';
import { ProjectorLeaderboardView } from './ProjectorLeaderboardView';

interface ProjectorRevealViewProps {
  sessionState: SessionStateView;
  revealInfo: AnswerRevealSummary;
  rankDeltas: Map<string, number>;
}

export function ProjectorRevealView({
  sessionState,
  revealInfo,
  rankDeltas,
}: ProjectorRevealViewProps) {
  const question = sessionState.activeQuestion;

  const variantById = useMemo(
    () => assignCharacterVariants(sessionState.participants),
    [sessionState.participants],
  );

  if (!question) {
    return null;
  }

  const correctPct =
    revealInfo.totalAnswered > 0
      ? Math.round((revealInfo.correctSubmissions / revealInfo.totalAnswered) * 100)
      : 0;

  return (
    <div className="animate-screen-in grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-8">
      {/* Left: Question + Answer Reveal Distribution */}
      <div className="flex flex-col gap-4 xl:gap-5">
        <section className="rounded-xl border border-deep-border bg-deep-elevated p-5 xl:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-md border border-success-border/45 bg-success/20 px-3.5 py-1 text-xs font-semibold tracking-[0.1em] text-success-soft uppercase xl:text-sm">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Answer Revealed · Question{' '}
              <span className="tabular-nums font-mono font-bold">
                {question.index + 1} / {sessionState.quiz.totalQuestions}
              </span>
            </span>

            <span className="text-sm font-medium text-ink-on-dark-muted xl:text-base">
              <span className="tabular-nums font-mono font-bold text-success-soft">
                {revealInfo.correctSubmissions}/{revealInfo.totalAnswered}
              </span>{' '}
              correct (
              <span className="tabular-nums font-mono font-bold text-ink-on-dark">
                {correctPct}%
              </span>
              )
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold leading-snug tracking-tight text-ink-on-dark sm:text-3xl xl:text-4xl">
            {question.question}
          </h1>
        </section>

        {/* Animated horizontal answer distribution bars */}
        <section aria-label="Answer distribution" className="grid flex-1 gap-3.5 xl:gap-4">
          {question.options.map((option, index) => {
            const isCorrect = index === revealInfo.correctAnswer;
            const count = revealInfo.answerCounts[index as 0 | 1 | 2 | 3];
            const percentage =
              revealInfo.totalAnswered > 0
                ? Math.round((count / revealInfo.totalAnswered) * 100)
                : 0;

            return (
              <div
                key={index}
                className={`relative flex flex-col justify-center overflow-hidden rounded-xl border px-5 py-3.5 transition-colors duration-300 xl:px-6 xl:py-4.5 ${
                  isCorrect
                    ? 'border-success-border bg-success/20 ring-2 ring-success-border/35'
                    : 'border-stage-border-muted bg-stage-surface'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`animate-bar-grow pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-500 ease-out ${
                    isCorrect ? 'bg-success/30' : 'bg-stage-muted'
                  }`}
                  style={{ width: `${percentage}%` }}
                />

                <div className="relative z-10 flex items-center gap-4">
                  <span
                    className={`font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xl font-bold xl:h-12 xl:w-12 xl:text-2xl ${
                      isCorrect
                        ? 'bg-success text-ink-on-dark'
                        : 'border border-stage-border-muted bg-deep text-stage-ink-dim'
                    }`}
                  >
                    {getOptionLetter(index)}
                  </span>

                  <span
                    className={`min-w-0 flex-1 text-lg font-semibold leading-snug xl:text-2xl ${
                      isCorrect ? 'text-ink-on-dark' : 'text-stage-ink-dim'
                    }`}
                  >
                    {option}
                  </span>

                  <div className="flex shrink-0 items-center gap-3">
                    {isCorrect && (
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-success text-ink-on-dark">
                        <Check className="h-5 w-5" strokeWidth={3} aria-label="Correct answer" />
                      </span>
                    )}
                    <div className="text-right">
                      <p className="tabular-nums font-mono text-2xl font-bold leading-none text-ink-on-dark xl:text-3xl">
                        {percentage}%
                      </p>
                      <p className="mt-1 text-xs font-medium text-ink-on-dark-muted">
                        <span className="tabular-nums font-mono">{count}</span>{' '}
                        {count === 1 ? 'vote' : 'votes'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <p className="text-sm font-medium text-ink-on-dark-muted">
          {question.index + 1 < sessionState.quiz.totalQuestions
            ? 'Waiting for the host to start the next question…'
            : 'Final results coming up next…'}
        </p>
      </div>

      {/* Right: Live Standings side panel */}
      <ProjectorLeaderboardView
        entries={sessionState.leaderboard}
        rankDeltas={rankDeltas}
        variantById={variantById}
        title="Live Leaderboard"
        limit={7}
      />
    </div>
  );
}
