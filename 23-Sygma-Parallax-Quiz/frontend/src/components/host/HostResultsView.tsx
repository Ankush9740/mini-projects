import { Check, ExternalLink, Plus, Trophy } from 'lucide-react';
import { getOptionLetter } from '../../lib/constants';
import type { FinalResultsView } from '../../types/protocol';
import { LeaderboardList } from '../participant/LeaderboardList';
import { Button } from '../ui/Button';

interface HostResultsViewProps {
  results: FinalResultsView;
  onCreateNewRoom: () => void;
  onOpenProjector: () => void;
}

export function HostResultsView({
  results,
  onCreateNewRoom,
  onOpenProjector,
}: HostResultsViewProps) {
  const totalSubmitted = results.questions.reduce((sum, q) => sum + q.totalAnswered, 0);
  const totalCorrect = results.questions.reduce((sum, q) => sum + q.correctSubmissions, 0);
  const overallAccuracy = totalSubmitted > 0 ? Math.round((totalCorrect / totalSubmitted) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="parallax-stage-pattern rounded-xl border border-deep-border p-6 text-ink-on-dark">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-lavender uppercase">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              Session Complete
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink-on-dark sm:text-3xl">
              {results.quizTitle}
            </h1>
            <p className="mt-1 text-sm text-ink-on-dark-muted">
              <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                {results.totalParticipants}
              </span>{' '}
              participants ·{' '}
              <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                {results.totalQuestions}
              </span>{' '}
              questions ·{' '}
              <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                {overallAccuracy}%
              </span>{' '}
              overall accuracy
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="dark-secondary"
              size="lg"
              icon={<ExternalLink className="h-4 w-4 text-lavender" />}
              onClick={onOpenProjector}
            >
              Projector
            </Button>
            <Button size="lg" icon={<Plus className="h-4 w-4" />} onClick={onCreateNewRoom}>
              New session
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
        <section className="rounded-xl border border-border-subtle bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">Final leaderboard</h2>
            <span className="text-xs text-ink-secondary">
              <span className="tabular-nums font-mono font-semibold text-ink">
                {results.leaderboard.length}
              </span>{' '}
              ranked
            </span>
          </div>
          <LeaderboardList entries={results.leaderboard} />
        </section>

        <section className="rounded-xl border border-border-subtle bg-card p-5">
          <h2 className="mb-4 text-base font-bold text-ink">Question breakdown</h2>
          <div className="space-y-4">
            {results.questions.map((question) => {
              const accuracyPct =
                question.totalAnswered > 0
                  ? Math.round((question.correctSubmissions / question.totalAnswered) * 100)
                  : 0;

              return (
                <article
                  key={question.index}
                  className="rounded-lg border border-border-subtle bg-canvas p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-primary">
                      Question{' '}
                      <span className="tabular-nums font-mono">{question.index + 1}</span>
                    </span>
                    <span className="text-xs font-medium text-ink-secondary">
                      <span className="tabular-nums font-mono font-semibold text-ink">
                        {question.correctSubmissions}/{question.totalAnswered}
                      </span>{' '}
                      correct (
                      <span className="tabular-nums font-mono font-semibold text-ink">
                        {accuracyPct}%
                      </span>
                      )
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ink">{question.question}</p>
                  <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {question.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === question.correctAnswer;
                      const count = question.answerCounts[optIdx as 0 | 1 | 2 | 3];
                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                            isCorrect
                              ? 'border-success-border bg-success-soft font-semibold text-success'
                              : 'border-border-subtle bg-card text-ink-secondary'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="font-display font-bold">{getOptionLetter(optIdx)}</span>
                            <span className="truncate">{opt}</span>
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1">
                            <span className="tabular-nums font-mono font-semibold">{count}</span>
                            {isCorrect && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
