import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RefreshCw, WifiOff } from 'lucide-react';
import { CharacterBackdrop } from '../components/participant/CharacterBackdrop';
import { CharacterAvatar } from '../components/participant/CharacterAvatar';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
import { useParticipantSession } from '../hooks/useParticipantSession';
import { assignCharacterVariants } from '../lib/characters';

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

  const characterVariants = useMemo(
    () => assignCharacterVariants(sessionState?.participants ?? []),
    [sessionState?.participants],
  );

  const isTransitioningOut = phase === 'question' || phase === 'reveal' || phase === 'finished';
  const showBanner =
    connectionStatus === 'reconnecting' || connectionStatus === 'disconnected';
  const displayName = sessionState?.self?.displayName ?? storedSession?.displayName ?? '';
  const selfCharacterId =
    sessionState?.self?.characterId ?? storedSession?.characterId ?? 'parallax';
  const selfVariantIndex = storedSession
    ? (characterVariants.get(storedSession.participantId) ?? 0)
    : 0;

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-deep text-ink-on-dark">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-on-dark"
      >
        Skip to main content
      </a>

      <CharacterBackdrop />

      {/* Minimal brand header */}
      <header className="relative z-10 w-full px-4 pt-4 pb-2 sm:px-6 lg:px-10 lg:pt-6">
        <div className="mx-auto flex w-full max-w-[1360px] items-center">
          <BrandMark compact />
        </div>
      </header>

      <main
        id="main-content"
        className={`relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col px-4 py-6 sm:px-6 lg:px-10 lg:py-8 ${
          isTransitioningOut ? 'lobby-launch-fade' : ''
        }`}
      >
        {showBanner && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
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
          <PageLoadingCard tone="dark" message="Entering the lobby…" />
        )}

        {(error || missingSession) && !loading && (
          <PageErrorCard
            tone="dark"
            title="Unable to enter lobby"
            message={error ?? 'No active participant session was found for this room.'}
            action={
              <Button variant="primary" onClick={() => navigate('/join')}>
                Back to join screen
              </Button>
            }
          />
        )}

        {sessionState && storedSession && (
          <section className="flex flex-1 flex-col items-center justify-center text-center">
            {/* 1. Small room code indicator */}
            <p
              aria-label={`Room ${sessionState.roomCode}`}
              className="animate-enter-up tabular-nums font-mono text-xs font-semibold tracking-[0.18em] text-[#CDB7FF] uppercase sm:text-[13px]"
              style={{ animationDelay: '0ms' }}
            >
              ROOM #{sessionState.roomCode}
            </p>

            {/* 2. Selected avatar as the visual centerpiece */}
            <div
              className="animate-enter-up relative mt-8 flex items-center justify-center sm:mt-10"
              style={{ animationDelay: '70ms' }}
            >
              <span
                aria-hidden="true"
                className="lobby-halo pointer-events-none absolute -inset-10 rounded-full blur-2xl sm:-inset-12"
                style={{
                  background:
                    'radial-gradient(circle, rgba(145, 77, 255, 0.44) 0%, rgba(84, 37, 184, 0.16) 48%, rgba(22, 13, 45, 0) 76%)',
                }}
              />

              <div className="relative rounded-[24px] p-[2px]">
                <span
                  aria-hidden="true"
                  className="lobby-orbital-ring pointer-events-none absolute inset-0 rounded-[24px] opacity-90"
                />
                <div className="relative rounded-[22px] border border-lavender/20 bg-deep p-2.5 shadow-[0_28px_64px_-20px_rgba(0,0,0,0.78)]">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-3 -left-3 h-3.5 w-3.5 border-t border-l border-lavender/45"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-3 -right-3 h-3.5 w-3.5 border-t border-r border-lavender/45"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 -left-3 h-3.5 w-3.5 border-b border-l border-lavender/35"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-3 -bottom-3 h-3.5 w-3.5 border-r border-b border-lavender/35"
                  />
                  <CharacterAvatar
                    characterId={selfCharacterId}
                    variantIndex={selfVariantIndex}
                    size={168}
                    priority
                    className="rounded-2xl"
                  />
                </div>
              </div>
            </div>

            {/* 3. Participant display name */}
            <h1
              className="animate-enter-up mt-8 max-w-full truncate text-3xl font-bold tracking-[-0.025em] text-ink-on-dark sm:text-4xl"
              style={{ animationDelay: '130ms' }}
            >
              {displayName}
            </h1>

            {/* 4. Minimal waiting status */}
            <div
              aria-live="polite"
              className="animate-enter-up mt-6 flex w-full max-w-[260px] flex-col items-center gap-3.5"
              style={{ animationDelay: '190ms' }}
            >
              <div className="inline-flex items-center gap-2.5">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="lobby-beacon-ping absolute inline-flex h-full w-full rounded-full bg-lavender" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-violet" />
                </span>
                <span className="text-xs font-bold tracking-[0.22em] text-[#CDB7FF] uppercase sm:text-[13px]">
                  WAITING FOR HOST
                </span>
              </div>
              <div className="lobby-standby-track h-[2px] w-full rounded-full" aria-hidden="true">
                <span className="lobby-standby-beam" />
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
