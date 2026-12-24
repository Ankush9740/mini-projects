import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ExternalLink,
  Eye,
  Flag,
  Users,
} from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import type { HostActionType } from '../../hooks/useHostSession';
import { getOptionLetter } from '../../lib/constants';
import type { AnswerRevealSummary, SessionStateView } from '../../types/protocol';
import { CountdownTimer } from '../participant/CountdownTimer';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { HostParticipantMonitor } from './HostParticipantMonitor';

interface HostLiveViewProps {
  sessionState: SessionStateView;
  revealInfo: AnswerRevealSummary | null;
  serverOffsetMs: number;
  pendingAction: HostActionType | null;
  onReveal: () => void;
  onNext: () => void;
  onFinish: () => void;
  onOpenProjector: () => void;
}

export function HostLiveView({
  sessionState,
  revealInfo,
  serverOffsetMs,
  pendingAction,
  onReveal,
  onNext,
  onFinish,
  onOpenProjector,
}: HostLiveViewProps) {
  const [confirmFinish, setConfirmFinish] = useState(false);

  const isQuestion = sessionState.phase === 'question';
  const isReveal = sessionState.phase === 'reveal';
  const activeQuestion = sessionState.activeQuestion;
  const isLastQuestion =
    sessionState.currentQuestionIndex + 1 >= sessionState.quiz.totalQuestions;

  const { remainingMs, expired } = useCountdown(
    sessionState.questionEndsAt,
    serverOffsetMs,
    isQuestion,
  );

  // Allow Escape to cancel inline Finish Quiz confirmation.
  useEffect(() => {
    if (!confirmFinish) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setConfirmFinish(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmFinish]);

  const connectedCount = sessionState.participants.filter((p) => p.connected).length;
  const submittedCount = sessionState.answeredCount;
  const waitingCount = Math.max(0, sessionState.participantCount - submittedCount);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      {/* Main live control column */}
      <div className="space-y-5">
        {/* Session metrics bar */}
        <section
          aria-label="Live question metrics"
          className="grid grid-cols-3 gap-3"
        >
          <div className="rounded-xl border border-border-subtle bg-card px-4 py-3">
            <p className="text-xs font-medium text-ink-secondary">Connected</p>
            <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-ink">
              {connectedCount}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-card px-4 py-3">
            <p className="text-xs font-medium text-ink-secondary">Submitted</p>
            <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-primary">
              {submittedCount}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-card px-4 py-3">
            <p className="text-xs font-medium text-ink-secondary">Waiting</p>
            <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-ink">
              {waitingCount}
            </p>
          </div>
        </section>

        {/* Active question card */}
        {activeQuestion && (
          <section
            key={activeQuestion.index}
            className="animate-screen-in space-y-5 rounded-xl border border-border-subtle bg-card p-5 sm:p-6"
          >
            {/* Question progress overview */}
            <div
              aria-label={`Progress: question ${activeQuestion.index + 1} of ${sessionState.quiz.totalQuestions}`}
              className="flex flex-wrap items-center gap-1.5"
            >
              {Array.from({ length: sessionState.quiz.totalQuestions }, (_, idx) => {
                const isCurrent = idx === activeQuestion.index;
                const isPast = idx < activeQuestion.index;
                return (
                  <span
                    key={idx}
                    className={`tabular-nums inline-flex h-6 min-w-6 items-center justify-center rounded px-1.5 font-mono text-[11px] font-bold transition-colors ${
                      isCurrent
                        ? 'bg-primary text-ink-on-dark'
                        : isPast
                          ? 'bg-success-soft text-success'
                          : 'bg-surface-muted text-ink-secondary'
                    }`}
                  >
                    {idx + 1}
                  </span>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone="primary">
                  Question{' '}
                  <span className="tabular-nums font-mono font-bold">
                    {activeQuestion.index + 1} / {sessionState.quiz.totalQuestions}
                  </span>
                </StatusBadge>
                <StatusBadge tone={isReveal ? 'warning' : 'neutral'}>
                  {isReveal ? 'Answer revealed' : expired ? 'Timer closed' : 'Accepting answers'}
                </StatusBadge>
              </div>
              <span className="text-xs font-medium text-ink-secondary">
                Limit:{' '}
                <span className="tabular-nums font-mono font-semibold text-ink">
                  {activeQuestion.timeLimit}s
                </span>
              </span>
            </div>

            {isQuestion && (
              <CountdownTimer
                remainingMs={remainingMs}
                timeLimitSeconds={activeQuestion.timeLimit}
                expired={expired}
              />
            )}

            <h1 className="text-xl font-bold leading-snug tracking-tight text-ink sm:text-2xl">
              {activeQuestion.question}
            </h1>

            {/* Options — reveal-only correctness & response distribution */}
            <div className="space-y-2.5" aria-label="Question options">
              {activeQuestion.options.map((option, idx) => {
                const isRevealedOption = isReveal && revealInfo;
                const isCorrect = Boolean(isRevealedOption && idx === revealInfo.correctAnswer);
                const count = isRevealedOption
                  ? revealInfo.answerCounts[idx as 0 | 1 | 2 | 3]
                  : 0;
                const pct =
                  isRevealedOption && revealInfo.totalAnswered > 0
                    ? Math.round((count / revealInfo.totalAnswered) * 100)
                    : 0;

                return (
                  <div
                    key={idx}
                    className={`relative overflow-hidden rounded-lg border px-3.5 py-3 ${
                      isCorrect
                        ? 'border-success bg-success-soft/70'
                        : 'border-border-subtle bg-canvas'
                    }`}
                  >
                    {isRevealedOption && (
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-300 ease-out ${
                          isCorrect ? 'bg-success/15' : 'bg-primary/8'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-3">
                      <span
                        className={`font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-sm font-bold ${
                          isCorrect
                            ? 'border-success bg-success text-ink-on-dark'
                            : 'border-border-strong bg-card text-ink'
                        }`}
                      >
                        {getOptionLetter(idx)}
                      </span>
                      <span className="min-w-0 flex-1 text-sm font-semibold text-ink sm:text-base">
                        {option}
                      </span>
                      {isRevealedOption && (
                        <span className="inline-flex shrink-0 items-center gap-2">
                          <span className="tabular-nums font-mono text-xs font-bold text-ink">
                            {count} ({pct}%)
                          </span>
                          {isCorrect && (
                            <Check className="h-4 w-4 text-success" strokeWidth={3} aria-label="Correct answer" />
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {isReveal && revealInfo && (
              <p className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>
                  <span className="tabular-nums font-mono font-semibold text-ink">
                    {revealInfo.correctSubmissions}
                  </span>{' '}
                  of{' '}
                  <span className="tabular-nums font-mono font-semibold text-ink">
                    {revealInfo.totalAnswered}
                  </span>{' '}
                  submitted answers were correct.
                </span>
              </p>
            )}
          </section>
        )}

        {/* Authoritative Host Action Dock */}
        <section
          aria-label="Host controls"
          className="rounded-xl border border-deep-border bg-deep p-4 text-ink-on-dark sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                size="lg"
                disabled={!isQuestion || pendingAction !== null}
                loading={pendingAction === 'reveal'}
                icon={<Eye className="h-4 w-4" />}
                onClick={onReveal}
              >
                {pendingAction === 'reveal' ? 'Revealing…' : 'Reveal answer'}
              </Button>

              <Button
                size="lg"
                variant="secondary"
                disabled={!isReveal || pendingAction !== null}
                loading={pendingAction === 'next'}
                icon={<ArrowRight className="h-4 w-4" />}
                onClick={onNext}
              >
                {pendingAction === 'next'
                  ? 'Advancing…'
                  : isLastQuestion
                    ? 'Show final results'
                    : 'Next question'}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="dark-secondary"
                size="md"
                icon={<ExternalLink className="h-4 w-4 text-lavender" />}
                onClick={onOpenProjector}
              >
                Projector
              </Button>

              {!confirmFinish ? (
                <Button
                  variant="dark-danger"
                  size="md"
                  disabled={pendingAction !== null}
                  icon={<Flag className="h-4 w-4" />}
                  onClick={() => setConfirmFinish(true)}
                >
                  Finish quiz
                </Button>
              ) : (
                <div className="inline-flex items-center gap-2">
                  <Button
                    size="md"
                    variant="danger"
                    loading={pendingAction === 'finish'}
                    disabled={pendingAction !== null}
                    onClick={() => {
                      setConfirmFinish(false);
                      onFinish();
                    }}
                  >
                    Confirm end
                  </Button>
                  <Button
                    variant="dark-ghost"
                    size="md"
                    onClick={() => setConfirmFinish(false)}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Right column: real-time participant monitoring */}
      <HostParticipantMonitor
        participants={sessionState.participants}
        phase={sessionState.phase}
        maxParticipants={sessionState.maxParticipants}
      />
    </div>
  );
}
