import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Hourglass, Loader2, Users, Wifi, WifiOff } from 'lucide-react';
import { ParticipantShell } from '../app/ParticipantShell';
import { CharacterAvatar } from '../components/participant/CharacterAvatar';
import { Button } from '../components/ui/Button';
import { ConnectionBanner } from '../components/ui/ConnectionBanner';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useParticipantSession } from '../hooks/useParticipantSession';
import { assignCharacterVariants, getCharacterById } from '../lib/characters';

export function LobbyPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();

  const {
    storedSession,
    sessionState,
    connectionStatus,
    loading,
    error,
    missingSession,
    retryConnection,
  } = useParticipantSession(roomCode);

  const phase = sessionState?.phase;
  const hasNavigatedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!roomCode || !phase) return;
    if ((phase === 'question' || phase === 'reveal') && hasNavigatedRef.current !== 'play') {
      hasNavigatedRef.current = 'play';
      navigate(`/play/${roomCode}`, { replace: true });
    } else if (phase === 'finished' && hasNavigatedRef.current !== 'results') {
      hasNavigatedRef.current = 'results';
      navigate(`/results/${roomCode}`, { replace: true });
    }
  }, [roomCode, phase, navigate]);

  const selfProfile = storedSession
    ? getCharacterById(sessionState?.self?.characterId ?? storedSession.characterId)
    : null;

  const characterVariants = useMemo(
    () => assignCharacterVariants(sessionState?.participants ?? []),
    [sessionState?.participants],
  );

  return (
    <ParticipantShell
      roomCode={roomCode}
      maxWidth="medium"
      compactHeader
      headerRight={
        connectionStatus === 'connected' ? (
          <StatusBadge
            tone="success"
            icon={<Wifi className="h-3.5 w-3.5" />}
            className="hidden sm:inline-flex"
          >
            Live
          </StatusBadge>
        ) : (
          <StatusBadge
            tone="warning"
            icon={<WifiOff className="h-3.5 w-3.5" />}
            className="hidden sm:inline-flex"
          >
            {connectionStatus === 'reconnecting' ? 'Reconnecting' : 'Connecting'}
          </StatusBadge>
        )
      }
    >
      <div className="space-y-5">
        <ConnectionBanner status={connectionStatus} onRetry={retryConnection} />

        {loading && !sessionState && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-card px-6 py-16 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-ink-secondary">Entering the lobby…</p>
          </div>
        )}

        {(error || missingSession) && !loading && (
          <div
            role="alert"
            className="rounded-xl border border-danger-border bg-card p-6 text-center"
          >
            <h1 className="text-lg font-bold text-ink">Unable to enter lobby</h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              {error ?? 'No active participant session was found for this room.'}
            </p>
            <Button className="mt-5" onClick={() => navigate('/join')}>
              Back to join screen
            </Button>
          </div>
        )}

        {sessionState && storedSession && (
          <>
            {/* Player identity card */}
            <section className="parallax-stage-pattern rounded-xl border border-deep-border p-5 text-ink-on-dark">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <CharacterAvatar
                    characterId={sessionState.self?.characterId ?? storedSession.characterId}
                    variantIndex={characterVariants.get(storedSession.participantId) ?? 0}
                    size={58}
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold tracking-[0.14em] text-lavender uppercase">
                      You&apos;re in
                    </span>
                    <h1 className="truncate text-xl font-extrabold text-ink-on-dark sm:text-2xl">
                      {sessionState.self?.displayName ?? storedSession.displayName}
                    </h1>
                    {selfProfile && (
                      <p className="text-xs text-ink-on-dark-muted">
                        {selfProfile.name} · {selfProfile.title}
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-deep-border bg-deep-elevated px-3.5 py-2 text-right">
                  <p className="text-[10px] font-semibold tracking-[0.12em] text-lavender uppercase">
                    Room code
                  </p>
                  <p className="tabular-nums font-mono text-2xl font-bold tracking-[0.06em] text-ink-on-dark">
                    {sessionState.roomCode}
                  </p>
                </div>
              </div>
            </section>

            {/* Waiting notice */}
            <section
              aria-live="polite"
              className="flex items-start gap-3.5 rounded-xl border border-primary/25 bg-lavender-tint p-4 sm:p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-ink-on-dark">
                <Hourglass className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">
                  Waiting for the host to start
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                  <span className="font-semibold text-ink">{sessionState.quiz.title}</span>
                  {' · '}
                  <span className="text-xs">
                    <span className="tabular-nums font-mono font-semibold">{sessionState.quiz.totalQuestions}</span>{' '}
                    questions ·{' '}
                    <span className="tabular-nums font-mono font-semibold">{sessionState.quiz.pointsPerCorrectAnswer}</span>{' '}
                    pts each
                  </span>
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Keep this screen open. Questions begin automatically once the host starts the quiz.
                </p>
              </div>
            </section>

            {/* Live participant list */}
            <section className="rounded-xl border border-border-subtle bg-card p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-ink">Players in lobby</h2>
                </div>
                <span className="tabular-nums rounded-md border border-border-subtle bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
                  {sessionState.participantCount}/{sessionState.maxParticipants}
                </span>
              </div>

              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Joined participants">
                {sessionState.participants.map((participant) => {
                  const isSelf = participant.id === storedSession.participantId;
                  return (
                    <li
                      key={participant.id}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
                        isSelf
                          ? 'border-violet bg-lavender-soft'
                          : 'border-border-subtle bg-canvas'
                      }`}
                    >
                      <CharacterAvatar
                        characterId={participant.characterId}
                        variantIndex={characterVariants.get(participant.id) ?? 0}
                        size={38}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-ink">
                            {participant.displayName}
                          </span>
                          {isSelf && (
                            <span className="shrink-0 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-ink-on-dark uppercase">
                              You
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                          <span
                            aria-hidden="true"
                            className={`h-2 w-2 rounded-full ${
                              participant.connected ? 'bg-success' : 'bg-border-strong'
                            }`}
                          />
                          {participant.connected ? 'Connected' : 'Away'}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}
      </div>
    </ParticipantShell>
  );
}
