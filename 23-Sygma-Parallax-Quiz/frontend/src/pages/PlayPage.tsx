import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Hourglass, Loader2, Trophy, Wifi, WifiOff, XCircle } from 'lucide-react';
import { ParticipantShell } from '../app/ParticipantShell';
import { AnswerOptionButton } from '../components/participant/AnswerOptionButton';
import { CountdownTimer } from '../components/participant/CountdownTimer';
import { LeaderboardList } from '../components/participant/LeaderboardList';
import { Button } from '../components/ui/Button';
import { ConnectionBanner } from '../components/ui/ConnectionBanner';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useCountdown } from '../hooks/useCountdown';
import { useParticipantSession } from '../hooks/useParticipantSession';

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
        state: finalResults ? { results: finalResults } : undefined,
      });
    }
  }, [roomCode, phase, finalResults, navigate]);

  const currentSubmission =
    submission && submission.questionIndex === sessionState?.currentQuestionIndex
      ? submission
      : null;

  const hasSubmitted = Boolean(currentSubmission);
  const currentScore = sessionState?.self?.score ?? 0;

  return (
    <ParticipantShell
      roomCode={roomCode}
      maxWidth="medium"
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

        {loading && !sessionState && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-card px-6 py-16 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-ink-secondary">Syncing live question…</p>
          </div>
        )}

        {(error || missingSession) && !loading && (
          <div role="alert" className="rounded-xl border border-danger-border bg-card p-6 text-center">
            <h1 className="text-lg font-bold text-ink">Session unavailable</h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              {error ?? 'Please rejoin the room from the start screen.'}
            </p>
            <Button className="mt-5" onClick={() => navigate('/join')}>
              Back to join screen
            </Button>
          </div>
        )}

        {sessionState && storedSession && activeQuestion && (
          <>
            {/* Question header & timer */}
            <section className="space-y-4 rounded-xl border border-border-subtle bg-card p-4 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge tone="primary">
                  <span>
                    Question{' '}
                    <span className="tabular-nums font-mono font-bold">
                      {activeQuestion.index + 1} / {sessionState.quiz.totalQuestions}
                    </span>
                  </span>
                </StatusBadge>
                <span className="text-xs font-medium text-ink-secondary">
                  <span className="tabular-nums font-mono font-semibold text-ink">
                    {sessionState.answeredCount}/{sessionState.participantCount}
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

              <h1 className="text-xl font-bold leading-snug tracking-tight text-ink sm:text-2xl">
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

            {/* Answer options */}
            <section aria-label="Answer choices" className="space-y-2.5 sm:space-y-3">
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

                const optionDisabled =
                  !isQuestionPhase || hasSubmitted || expired;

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

            {/* Reveal outcome + standings */}
            {isRevealPhase && revealInfo && (
              <div className="animate-screen-in space-y-5">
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
                            +{yourResult.pointsAwarded} pts
                            {yourResult.responseTimeMs !== null
                              ? ` · ${(yourResult.responseTimeMs / 1000).toFixed(2)}s`
                              : ''}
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
                    {activeQuestion.index + 1 < sessionState.quiz.totalQuestions
                      ? 'Waiting for the host to launch the next question…'
                      : 'Waiting for the host to show final results…'}
                  </span>
                </div>

                <section className="rounded-xl border border-border-subtle bg-card p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-ink">Standings</h2>
                  </div>
                  <LeaderboardList
                    entries={sessionState.leaderboard.slice(0, 10)}
                    currentParticipantId={storedSession.participantId}
                    compact
                  />
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </ParticipantShell>
  );
}
