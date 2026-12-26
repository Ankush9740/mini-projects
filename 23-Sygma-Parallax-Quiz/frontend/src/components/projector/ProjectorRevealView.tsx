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
    <div className="animate-screen-in grid flex-1 gap-5 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_450px] xl:gap-8">
      {/* Left: Question + Answer Reveal Distribution */}
      <div className="flex flex-col gap-4 xl:gap-5">
        <section className="quiz-question-surface rounded-2xl p-5 xl:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-[#6EE7B7] uppercase xl:text-sm">
              <CheckCircle2 className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
              Answer Revealed · Question{' '}
              <span className="tabular-nums font-mono text-ink-on-dark">
                {String(question.index + 1).padStart(2, '0')} /{' '}
                {String(sessionState.quiz.totalQuestions).padStart(2, '0')}
              </span>
            </span>

            <span className="text-sm font-medium text-[#CFC4EB] xl:text-base">
              <span className="tabular-nums font-mono font-bold text-[#6EE7B7]">
                {revealInfo.correctSubmissions}/{revealInfo.totalAnswered}
              </span>{' '}
              correct{' '}
              <span className="tabular-nums font-mono font-bold text-ink-on-dark">
                ({correctPct}%)
              </span>
            </span>
          </div>

          <h1 className="mt-3 text-balance break-words text-2xl font-bold leading-snug tracking-[-0.015em] text-ink-on-dark sm:text-3xl xl:text-4xl">
            {question.question}
          </h1>
        </section>

        {/* Animated horizontal answer distribution bars */}
        <section aria-label="Answer distribution" className="grid flex-1 gap-3 xl:gap-4">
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
                className={`relative flex flex-col justify-center overflow-hidden rounded-2xl border px-5 py-3.5 transition-colors duration-300 xl:px-6 xl:py-4.5 ${
                  isCorrect
                    ? 'border-[#34D399]/85 bg-[#0E7A55]/24 ring-1 ring-[#34D399]/35'
                    : 'border-deep-border/65 bg-[#160D2E]/70 opacity-75'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`animate-bar-grow pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-500 ease-out ${
                    isCorrect ? 'bg-[#34D399]/26' : 'bg-lavender/10'
                  }`}
                  style={{ width: `${percentage}%` }}
                />

                <div className="relative z-10 flex items-center gap-4">
                  <span
                    className={`font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl font-bold xl:h-12 xl:w-12 xl:text-2xl ${
                      isCorrect
                        ? 'bg-[#0E7A55] text-[#ECFDF5]'
                        : 'border border-deep-border bg-deep text-stage-ink-dim'
                    }`}
                  >
                    {getOptionLetter(index)}
                  </span>

                  <span
                    className={`min-w-0 flex-1 break-words text-lg font-semibold leading-snug xl:text-2xl ${
                      isCorrect ? 'text-ink-on-dark' : 'text-[#B4A6D6]'
                    }`}
                  >
                    {option}
                  </span>

                  <div className="flex shrink-0 items-center gap-3">
                    {isCorrect && (
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0E7A55] text-[#ECFDF5]">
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

        <p className="text-xs font-semibold tracking-[0.14em] text-[#CDB7FF]/85 uppercase xl:text-sm">
          {question.index + 1 < sessionState.quiz.totalQuestions
            ? 'Next question coming up…'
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
