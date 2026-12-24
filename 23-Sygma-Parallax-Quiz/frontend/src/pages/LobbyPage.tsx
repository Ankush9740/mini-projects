import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Hourglass, Users, Wifi, WifiOff } from 'lucide-react';
import { ParticipantShell } from '../app/ParticipantShell';
import { CharacterAvatar } from '../components/participant/CharacterAvatar';
import { Button } from '../components/ui/Button';
import { ConnectionBanner } from '../components/ui/ConnectionBanner';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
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

  useEffect(() => {
    document.title = roomCode ? `Lobby #${roomCode} — PARALLAX` : 'Lobby — PARALLAX';
  }, [roomCode]);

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

  const connectedCount = useMemo(
    () => (sessionState?.participants ?? []).filter((p) => p.connected).length,
    [sessionState?.participants],
  );

  return (
    <ParticipantShell
      roomCode={roomCode}
      maxWidth="wide"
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

        {loading && !sessionState && <PageLoadingCard message="Entering the lobby…" />}

        {(error || missingSession) && !loading && (
          <PageErrorCard
            title="Unable to enter lobby"
            message={error ?? 'No active participant session was found for this room.'}
            action={<Button onClick={() => navigate('/join')}>Back to join screen</Button>}
          />
        )}

        {sessionState && storedSession && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-start">
            {/* Left column: Player pass + session status */}
            <div className="space-y-4 lg:sticky lg:top-6">
              <section className="parallax-stage-pattern rounded-xl border border-deep-border p-5 text-ink-on-dark">
                <div className="flex items-center justify-between gap-2 pb-4">
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-lavender uppercase">
                    You&apos;re in
                  </span>
                  <span className="tabular-nums rounded-md border border-deep-border bg-deep-elevated px-2.5 py-0.5 font-mono text-xs font-bold tracking-[0.06em] text-ink-on-dark">
                    #{sessionState.roomCode}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <CharacterAvatar
                    characterId={sessionState.self?.characterId ?? storedSession.characterId}
                    variantIndex={characterVariants.get(storedSession.participantId) ?? 0}
                    size={72}
                    priority
                  />
                  <div className="min-w-0 flex-1">
                    <h1 className="truncate text-2xl font-bold text-ink-on-dark">
                      {sessionState.self?.displayName ?? storedSession.displayName}
                    </h1>
                    {selfProfile && (
                      <p className="mt-0.5 text-sm font-medium text-lavender">
                        {selfProfile.name} · {selfProfile.title}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section
                aria-live="polite"
                className="flex items-start gap-3.5 rounded-xl border border-primary/25 bg-lavender-tint p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-ink-on-dark">
                  <Hourglass className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-ink">Waiting for the host to start</h2>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {sessionState.quiz.title}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    <span className="tabular-nums font-mono font-semibold text-ink">
                      {sessionState.quiz.totalQuestions}
                    </span>{' '}
                    questions ·{' '}
                    <span className="tabular-nums font-mono font-semibold text-ink">
                      {sessionState.quiz.pointsPerCorrectAnswer}
                    </span>{' '}
                    pts each
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                    Keep this tab open. Questions start automatically when the host begins the quiz.
                  </p>
                </div>
              </section>
            </div>

            {/* Right column: Wide desktop participant roster */}
            <section className="rounded-xl border border-border-subtle bg-card p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3.5">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                  <h2 className="text-base font-bold text-ink">Players in lobby</h2>
                </div>
                <div className="flex items-center gap-3 text-xs font-medium text-ink-secondary">
                  <span>
                    <span
                      key={connectedCount}
                      className="animate-count-bump tabular-nums font-mono font-semibold text-ink"
                    >
                      {connectedCount}
                    </span>{' '}
                    online
                  </span>
                  <span className="tabular-nums rounded-md border border-border-subtle bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
                    <span key={sessionState.participantCount} className="animate-count-bump">
                      {sessionState.participantCount}
                    </span>
                    /{sessionState.maxParticipants}
                  </span>
                </div>
              </div>

              <ul
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3"
                aria-label="Joined participants"
              >
                {sessionState.participants.map((participant) => {
                  const isSelf = participant.id === storedSession.participantId;
                  return (
                    <li
                      key={participant.id}
                      className={`animate-pop-in flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors duration-200 ${
                        isSelf
                          ? 'border-violet bg-lavender-soft ring-1 ring-violet/25'
                          : 'border-border-subtle bg-canvas'
                      }`}
                    >
                      <CharacterAvatar
                        characterId={participant.characterId}
                        variantIndex={characterVariants.get(participant.id) ?? 0}
                        size={42}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-ink">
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
          </div>
        )}
      </div>
    </ParticipantShell>
  );
}
