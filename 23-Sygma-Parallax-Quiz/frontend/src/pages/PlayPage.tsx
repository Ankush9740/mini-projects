import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Hourglass,
  Keyboard,
  Trophy,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { ParticipantShell } from '../app/ParticipantShell';
import { AnswerOptionButton } from '../components/participant/AnswerOptionButton';
import { CountdownTimer } from '../components/participant/CountdownTimer';
import { LeaderboardList } from '../components/participant/LeaderboardList';
import { Button } from '../components/ui/Button';
import { ConnectionBanner } from '../components/ui/ConnectionBanner';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useCountdown } from '../hooks/useCountdown';
import { useParticipantSession } from '../hooks/useParticipantSession';
import { assignCharacterVariants } from '../lib/characters';

const KEY_TO_OPTION: Record<string, number> = {
  '1': 0,
  '2': 1,
  '3': 2,
  '4': 3,
  a: 0,
  b: 1,
  c: 2,
  d: 3,
};

export function PlayPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();

  const {
    storedSession,
    sessionState,
    finalResults,
    revealInfo,
    submission,
    connectionStatus,
    serverOffsetMs,
    loading,
    error,
    actionError,
    missingSession,
    submitAnswer,
    retryConnection,
  } = useParticipantSession(roomCode);

  useEffect(() => {
    document.title = roomCode ? `Quiz #${roomCode} — PARALLAX` : 'Quiz — PARALLAX';
  }, [roomCode]);

  const phase = sessionState?.phase;
  const isQuestionPhase = phase === 'question';
  const isRevealPhase = phase === 'reveal';
  const activeQuestion = sessionState?.activeQuestion ?? null;

  const { remainingMs, expired } = useCountdown(
    sessionState?.questionEndsAt ?? null,
    serverOffsetMs,
    isQuestionPhase,
  );

  const hasNavigatedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!roomCode || !phase) return;
    if (phase === 'lobby' && hasNavigatedRef.current !== 'lobby') {
      hasNavigatedRef.current = 'lobby';
      navigate(`/lobby/${roomCode}`, { replace: true });
    } else if (phase === 'finished' && hasNavigatedRef.current !== 'finished') {
      hasNavigatedRef.current = 'finished';
      navigate(`/results/${roomCode}`, {
        replace: true,
        state: {
          ...(finalResults ? { results: finalResults } : {}),
          ...(sessionState?.participants ? { participants: sessionState.participants } : {}),
        },
      });
    }
  }, [roomCode, phase, finalResults, sessionState?.participants, navigate]);

  const currentSubmission =
    submission && submission.questionIndex === sessionState?.currentQuestionIndex
      ? submission
      : null;

  const hasSubmitted = Boolean(currentSubmission);
  const currentScore = sessionState?.self?.score ?? 0;

  const variantById = useMemo(
    () => assignCharacterVariants(sessionState?.participants ?? []),
    [sessionState?.participants],
  );

  // Desktop / lab-PC keyboard shortcuts: 1-4 and A-D select and submit an answer.
  useEffect(() => {
    if (!isQuestionPhase || hasSubmitted || expired || !activeQuestion) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }

      const optionIndex = KEY_TO_OPTION[event.key.toLowerCase()];
      if (optionIndex === undefined || optionIndex >= activeQuestion.options.length) {
        return;
      }

      event.preventDefault();
      void submitAnswer(optionIndex);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQuestionPhase, hasSubmitted, expired, activeQuestion, submitAnswer]);

  const topTenEntries = sessionState?.leaderboard.slice(0, 10) ?? [];
  const selfLeaderboardEntry =
    storedSession && sessionState
      ? sessionState.leaderboard.find((entry) => entry.participantId === storedSession.participantId)
      : undefined;
  const selfIsOutsideTopTen =
    Boolean(selfLeaderboardEntry) &&
    !topTenEntries.some((entry) => entry.participantId === selfLeaderboardEntry!.participantId);

  const questionContent = activeQuestion ? (
    <div key={activeQuestion.index} className="animate-screen-in space-y-5">
      {/* Question header & timer */}
      <section className="space-y-4 rounded-xl border border-border-subtle bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge tone="primary">
            <span>
              Question{' '}
              <span className="tabular-nums font-mono font-bold">
                {activeQuestion.index + 1} / {sessionState?.quiz.totalQuestions}
              </span>
            </span>
          </StatusBadge>
          <span className="text-xs font-medium text-ink-secondary">
            <span className="tabular-nums font-mono font-semibold text-ink">
              {sessionState?.answeredCount}/{sessionState?.participantCount}
            </span>{' '}
            answered
          </span>
        </div>

        {isQuestionPhase && (
          <CountdownTimer
            remainingMs={remainingMs}
            timeLimitSeconds={activeQuestion.timeLimit}
            expired={expired}
          />
        )}

        <h1 className="text-xl font-bold leading-snug tracking-tight text-ink sm:text-2xl lg:text-[28px]">
          {activeQuestion.question}
        </h1>
      </section>

      {/* Submission error alert */}
      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
        >
          {actionError}
        </div>
      )}

      {/* Desktop 2x2 answer option grid (1-col on narrow mobile) */}
      <section
        aria-label="Answer choices"
        className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-3.5"
      >
        {activeQuestion.options.map((optionText, index) => {
          let state:
            | 'default'
            | 'selected'
            | 'submitted'
            | 'locked'
            | 'revealed-correct'
            | 'revealed-wrong'
            | 'revealed-neutral' = 'default';
          let percentage: number | undefined;
          let answerCount: number | undefined;

          if (isRevealPhase && revealInfo) {
            const total = Math.max(1, revealInfo.totalAnswered);
            answerCount = revealInfo.answerCounts[index as 0 | 1 | 2 | 3];
            percentage = Math.round((answerCount / total) * 100);
            const chosenOption =
              revealInfo.yourResult?.selectedOption ?? currentSubmission?.selectedOption ?? null;

            if (index === revealInfo.correctAnswer) {
              state = 'revealed-correct';
            } else if (chosenOption === index) {
              state = 'revealed-wrong';
            } else {
              state = 'revealed-neutral';
            }
          } else if (currentSubmission) {
            if (currentSubmission.selectedOption === index) {
              state = currentSubmission.status === 'accepted' ? 'submitted' : 'selected';
            } else {
              state = 'locked';
            }
          } else if (expired) {
            state = 'locked';
          }

          const optionDisabled = !isQuestionPhase || hasSubmitted || expired;

          return (
            <AnswerOptionButton
              key={index}
              index={index}
              text={optionText}
              state={state}
              percentage={percentage}
              answerCount={answerCount}
              disabled={optionDisabled}
              onSelect={(idx) => {
                void submitAnswer(idx);
              }}
            />
          );
        })}
      </section>

      {/* Active phase keyboard hint */}
      {isQuestionPhase && !hasSubmitted && !expired && (
        <p className="hidden items-center justify-center gap-1.5 text-xs text-ink-secondary md:flex">
          <Keyboard className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>
            Press <kbd className="rounded border border-border-strong bg-card px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">1</kbd>–
            <kbd className="rounded border border-border-strong bg-card px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">4</kbd> or{' '}
            <kbd className="rounded border border-border-strong bg-card px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">A</kbd>–
            <kbd className="rounded border border-border-strong bg-card px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink">D</kbd> to answer quickly
          </span>
        </p>
      )}

      {/* Active phase status message */}
      {isQuestionPhase && hasSubmitted && currentSubmission && (
        <section
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-xl border border-primary/25 bg-lavender-tint px-4 py-3.5"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink">
              {currentSubmission.status === 'accepted'
                ? 'Answer locked in'
                : 'Submitting your answer…'}
            </p>
            <p className="text-xs text-ink-secondary">
              {currentSubmission.status === 'accepted' &&
              currentSubmission.responseTimeMs !== undefined ? (
                <>
                  Recorded in{' '}
                  <span className="tabular-nums font-mono font-semibold">
                    {(currentSubmission.responseTimeMs / 1000).toFixed(2)}s
                  </span>
                  . Waiting for the question timer to close.
                </>
              ) : (
                'Confirming your choice with the server…'
              )}
            </p>
          </div>
        </section>
      )}

      {isQuestionPhase && !hasSubmitted && expired && (
        <section
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-xl border border-warning-border bg-warning-soft px-4 py-3.5 text-warning"
        >
          <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold">Time&apos;s up</p>
            <p className="text-xs">Waiting for the reveal…</p>
          </div>
        </section>
      )}

      {/* Reveal outcome + waiting notice */}
      {isRevealPhase && revealInfo && (
        <div className="animate-screen-in space-y-4">
          {(() => {
            const yourResult = revealInfo.yourResult;
            if (yourResult?.isCorrect) {
              return (
                <section
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-3.5 rounded-xl border border-success-border bg-success-soft p-4 text-success"
                >
                  <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="text-base font-extrabold">Correct</p>
                    <p className="tabular-nums text-sm font-medium">
                      +<span className="font-mono font-bold">{yourResult.pointsAwarded}</span> pts
                      {yourResult.responseTimeMs !== null ? (
                        <>
                          {' · '}
                          <span className="font-mono">
                            {(yourResult.responseTimeMs / 1000).toFixed(2)}s
                          </span>
                        </>
                      ) : null}
                    </p>
                  </div>
                </section>
              );
            }

            if (yourResult && yourResult.selectedOption !== null) {
              return (
                <section
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-3.5 rounded-xl border border-danger-border bg-danger-soft p-4 text-danger"
                >
                  <XCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="text-base font-extrabold">Not quite</p>
                    <p className="text-sm font-medium">
                      +0 pts · Correct answer highlighted above.
                    </p>
                  </div>
                </section>
              );
            }

            return (
              <section
                role="status"
                aria-live="polite"
                className="flex items-center gap-3.5 rounded-xl border border-border-strong bg-surface-muted p-4 text-ink"
              >
                <Clock className="h-6 w-6 shrink-0 text-ink-secondary" aria-hidden="true" />
                <div className="flex-1">
                  <p className="text-base font-extrabold">No answer submitted</p>
                  <p className="text-sm text-ink-secondary">
                    +0 pts · Correct answer highlighted above.
                  </p>
                </div>
              </section>
            );
          })()}

          <div className="flex items-center gap-2.5 rounded-lg border border-primary/20 bg-lavender-tint px-4 py-3 text-sm font-medium text-ink">
            <Hourglass className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              {activeQuestion.index + 1 < (sessionState?.quiz.totalQuestions ?? 0)
                ? 'Waiting for the host to launch the next question…'
                : 'Waiting for the host to show final results…'}
            </span>
          </div>
        </div>
      )}
    </div>
  ) : null;

  return (
    <ParticipantShell
      roomCode={roomCode}
      maxWidth="wide"
      compactHeader
      headerRight={
        <div className="flex items-center gap-2">
          <span
            aria-label={`Your score is ${currentScore} points`}
            className="rounded-md border border-lavender/40 bg-deep-elevated px-2.5 py-1 text-xs font-semibold text-ink-on-dark"
          >
            <span className="tabular-nums font-mono font-bold">{currentScore}</span> pts
          </span>
          <span
            aria-label={connectionStatus === 'connected' ? 'Connected' : 'Reconnecting'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-deep-border bg-deep-elevated"
          >
            {connectionStatus === 'connected' ? (
              <Wifi className="h-3.5 w-3.5 text-lavender" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-warning-border" aria-hidden="true" />
            )}
          </span>
        </div>
      }
    >
      <div className="space-y-5">
        <ConnectionBanner status={connectionStatus} onRetry={retryConnection} />

        {loading && !sessionState && <PageLoadingCard message="Syncing live question…" />}

        {(error || missingSession) && !loading && (
          <PageErrorCard
            title="Session unavailable"
            message={error ?? 'Please rejoin the room from the start screen.'}
            action={<Button onClick={() => navigate('/join')}>Back to join screen</Button>}
          />
        )}

        {sessionState && storedSession && activeQuestion && (
          isRevealPhase && revealInfo ? (
            /* Reveal uses a balanced two-column desktop layout */
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
              {questionContent}

              <section className="rounded-xl border border-border-subtle bg-card p-4 sm:p-5 lg:sticky lg:top-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-ink">Standings</h2>
                  </div>
                  <span className="text-xs text-ink-secondary">
                    Top{' '}
                    <span className="tabular-nums font-mono font-semibold text-ink">
                      {topTenEntries.length}
                    </span>
                  </span>
                </div>

                <LeaderboardList
                  entries={topTenEntries}
                  currentParticipantId={storedSession.participantId}
                  variantById={variantById}
                  compact
                />

                {selfIsOutsideTopTen && selfLeaderboardEntry && (
                  <div className="mt-3 border-t border-border-subtle pt-3">
                    <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-ink-secondary uppercase">
                      Your position
                    </p>
                    <LeaderboardList
                      entries={[selfLeaderboardEntry]}
                      currentParticipantId={storedSession.participantId}
                      variantById={variantById}
                      compact
                    />
                  </div>
                )}
              </section>
            </div>
          ) : (
            /* Active question centers comfortably across lab PC screens */
            <div className="mx-auto w-full max-w-5xl">{questionContent}</div>
          )
        )}
      </div>
    </ParticipantShell>
  );
}
