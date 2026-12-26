import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Hourglass,
  RefreshCw,
  Trophy,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { CharacterBackdrop } from '../components/participant/CharacterBackdrop';
import { AnswerOptionButton } from '../components/participant/AnswerOptionButton';
import { CountdownTimer } from '../components/participant/CountdownTimer';
import { LeaderboardList } from '../components/participant/LeaderboardList';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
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

  const showBanner =
    connectionStatus === 'reconnecting' || connectionStatus === 'disconnected';

  const questionContent = activeQuestion ? (
    <div key={activeQuestion.index} className="animate-screen-in space-y-5">
      {/* Focused question presentation panel */}
      <section className="quiz-question-surface relative overflow-hidden rounded-2xl p-5 sm:p-6 lg:p-8">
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

        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-[0.18em] text-[#CDB7FF] uppercase">
              Question{' '}
              <span className="tabular-nums font-mono text-ink-on-dark">
                {String(activeQuestion.index + 1).padStart(2, '0')} /{' '}
                {String(sessionState?.quiz.totalQuestions ?? 0).padStart(2, '0')}
              </span>
            </span>

            <span className="text-xs font-medium text-ink-on-dark-muted/85">
              <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                {sessionState?.answeredCount}/{sessionState?.participantCount}
              </span>{' '}
              answered
            </span>
          </div>

          {isQuestionPhase && (
            <CountdownTimer
              tone="dark"
              remainingMs={remainingMs}
              timeLimitSeconds={activeQuestion.timeLimit}
              expired={expired}
            />
          )}

          <h1 className="pt-1 text-balance break-words text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-ink-on-dark sm:text-[28px] lg:text-[32px] xl:text-[36px]">
            {activeQuestion.question}
          </h1>
        </div>
      </section>

      {/* Submission error alert */}
      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-[#F87171]/45 bg-[#3B1525]/85 px-4 py-3 text-sm font-medium text-[#FECACA]"
        >
          {actionError}
        </div>
      )}

      {/* Desktop 2x2 answer option grid (1-col on narrow mobile) */}
      <section
        aria-label="Answer choices"
        className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4"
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
              tone="dark"
              onSelect={(idx) => {
                void submitAnswer(idx);
              }}
            />
          );
        })}
      </section>

      {/* Active phase keyboard hint (restrained) */}
      {isQuestionPhase && !hasSubmitted && !expired && (
        <p className="hidden items-center justify-center gap-1.5 text-xs font-medium text-ink-on-dark-muted/70 md:flex">
          <span>
            Keys{' '}
            <kbd className="rounded border border-lavender/25 bg-deep-elevated/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-on-dark">
              1
            </kbd>
            –
            <kbd className="rounded border border-lavender/25 bg-deep-elevated/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-on-dark">
              4
            </kbd>{' '}
            or{' '}
            <kbd className="rounded border border-lavender/25 bg-deep-elevated/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-on-dark">
              A
            </kbd>
            –
            <kbd className="rounded border border-lavender/25 bg-deep-elevated/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-on-dark">
              D
            </kbd>{' '}
            to answer
          </span>
        </p>
      )}

      {/* Active phase submission feedback */}
      {isQuestionPhase && hasSubmitted && currentSubmission && (
        <section
          role="status"
          aria-live="polite"
          className="animate-enter-up flex items-center gap-3 rounded-xl border border-lavender/30 bg-deep-elevated/75 px-4 py-3.5"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-lavender" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink-on-dark">
              {currentSubmission.status === 'accepted'
                ? 'Answer locked in'
                : 'Submitting your answer…'}
            </p>
            <p className="text-xs text-[#CFC4EB]">
              {currentSubmission.status === 'accepted' &&
              currentSubmission.responseTimeMs !== undefined ? (
                <>
                  Recorded in{' '}
                  <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                    {(currentSubmission.responseTimeMs / 1000).toFixed(2)}s
                  </span>
                  . Waiting for the timer to close.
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
          className="animate-enter-up flex items-center gap-3 rounded-xl border border-[#FBBF24]/40 bg-[#3A2408]/75 px-4 py-3.5 text-[#FDE68A]"
        >
          <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold">Time&apos;s up</p>
            <p className="text-xs text-[#FDE68A]/85">Waiting for the reveal…</p>
          </div>
        </section>
      )}

      {/* Reveal outcome + waiting notice */}
      {isRevealPhase && revealInfo && (
        <div className="animate-screen-in space-y-3.5">
          {(() => {
            const yourResult = revealInfo.yourResult;
            if (yourResult?.isCorrect) {
              return (
                <section
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-3.5 rounded-xl border border-[#34D399]/45 bg-[#0E7A55]/25 p-4 text-[#ECFDF5]"
                >
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-[#34D399]" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="text-base font-bold">Correct</p>
                    <p className="tabular-nums text-sm font-medium text-[#A7F3D0]">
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
                  className="flex items-center gap-3.5 rounded-xl border border-[#F87171]/45 bg-[#B42318]/25 p-4 text-[#FEF2F2]"
                >
                  <XCircle className="h-6 w-6 shrink-0 text-[#F87171]" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="text-base font-bold">Not quite</p>
                    <p className="text-sm font-medium text-[#FECACA]">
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
                className="flex items-center gap-3.5 rounded-xl border border-deep-border bg-deep-elevated/75 p-4 text-ink-on-dark"
              >
                <Clock className="h-6 w-6 shrink-0 text-ink-on-dark-muted" aria-hidden="true" />
                <div className="flex-1">
                  <p className="text-base font-bold">No answer submitted</p>
                  <p className="text-sm text-[#CFC4EB]">
                    +0 pts · Correct answer highlighted above.
                  </p>
                </div>
              </section>
            );
          })()}

          <div className="flex items-center gap-2.5 rounded-xl border border-lavender/20 bg-deep/65 px-4 py-3 text-sm font-medium text-[#CFC4EB]">
            <Hourglass className="h-4 w-4 shrink-0 text-lavender" aria-hidden="true" />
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
    <div className="relative isolate flex min-h-dvh flex-col bg-deep text-ink-on-dark">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-on-dark"
      >
        Skip to main content
      </a>

      <CharacterBackdrop />

      {/* Clean dark header matching Join, Character Selection, and Waiting Lobby */}
      <header className="relative z-10 w-full px-4 pt-3.5 pb-2.5 sm:px-6 lg:px-10 lg:pt-5">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-3">
          <BrandMark compact />

          <div className="flex items-center gap-2.5">
            <span
              aria-label={`Your score is ${currentScore} points`}
              className="rounded-md border border-lavender/30 bg-deep-elevated/90 px-2.5 py-1 text-xs font-semibold text-ink-on-dark"
            >
              <span className="tabular-nums font-mono font-bold text-lavender">
                {currentScore}
              </span>{' '}
              pts
            </span>
            <span
              aria-label={connectionStatus === 'connected' ? 'Connected' : 'Reconnecting'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-deep-border bg-deep-elevated/90"
            >
              {connectionStatus === 'connected' ? (
                <Wifi className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
              )}
            </span>
            {roomCode && (
              <span
                aria-label={`Room code ${roomCode}`}
                className="tabular-nums hidden rounded-md border border-lavender/25 bg-deep-elevated/90 px-2.5 py-1 font-mono text-xs font-semibold tracking-[0.08em] text-ink-on-dark sm:inline-block"
              >
                #{roomCode}
              </span>
            )}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-center px-4 py-4 sm:px-6 lg:px-10 lg:py-6"
      >
        {showBanner && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              connectionStatus === 'reconnecting'
                ? 'border-[#FBBF24]/35 bg-[#3A2408]/80 text-[#FDE68A]'
                : 'border-[#F87171]/40 bg-[#3B1525]/85 text-[#FECACA]'
            }`}
          >
            <div className="flex items-center gap-2.5 font-medium">
              {connectionStatus === 'reconnecting' ? (
                <RefreshCw className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {connectionStatus === 'reconnecting'
                  ? 'Connection interrupted — reconnecting to the live session…'
                  : 'Disconnected from the live session (opened in another tab or lost connection).'}
              </span>
            </div>
            <button
              type="button"
              onClick={retryConnection}
              className="transition-press cursor-pointer rounded-md border border-current/30 bg-deep/60 px-3 py-1 text-xs font-semibold hover:bg-deep"
            >
              Retry now
            </button>
          </div>
        )}

        {loading && !sessionState && (
          <PageLoadingCard tone="dark" message="Syncing live question…" />
        )}

        {(error || missingSession) && !loading && (
          <PageErrorCard
            tone="dark"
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

              <section className="quiz-question-surface rounded-2xl p-4 sm:p-5 lg:sticky lg:top-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-lavender" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-ink-on-dark">Standings</h2>
                  </div>
                  <span className="text-xs text-ink-on-dark-muted/85">
                    Top{' '}
                    <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                      {topTenEntries.length}
                    </span>
                  </span>
                </div>

                <LeaderboardList
                  entries={topTenEntries}
                  currentParticipantId={storedSession.participantId}
                  variantById={variantById}
                  compact
                  tone="dark"
                />

                {selfIsOutsideTopTen && selfLeaderboardEntry && (
                  <div className="mt-3 border-t border-deep-border/80 pt-3">
                    <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-ink-on-dark-muted uppercase">
                      Your position
                    </p>
                    <LeaderboardList
                      entries={[selfLeaderboardEntry]}
                      currentParticipantId={storedSession.participantId}
                      variantById={variantById}
                      compact
                      tone="dark"
                    />
                  </div>
                )}
              </section>
            </div>
          ) : (
            /* Active question sits balanced and centered across desktop viewports */
            <div className="mx-auto w-full max-w-[1040px]">{questionContent}</div>
          )
        )}
      </main>
    </div>
  );
}
