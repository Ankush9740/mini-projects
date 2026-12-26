import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Crown } from 'lucide-react';
import { CharacterBackdrop } from '../components/participant/CharacterBackdrop';
import { CharacterAvatar } from '../components/participant/CharacterAvatar';
import { LeaderboardList } from '../components/participant/LeaderboardList';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
import { ApiError, parallaxApi } from '../lib/api/client';
import { assignCharacterVariants } from '../lib/characters';
import { getParticipantSession } from '../lib/storage';
import type { FinalResultsView, PublicParticipantView } from '../types/protocol';

interface ResultsLocationState {
  results?: FinalResultsView;
  participants?: PublicParticipantView[];
}

export function ResultsPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const validRoomCode = roomCode && /^\d{6}$/.test(roomCode) ? roomCode : null;

  // Stabilize stored session per roomCode so JSON.parse does not create a new reference each render.
  const storedSession = useMemo(
    () => (validRoomCode ? getParticipantSession(validRoomCode) : null),
    [validRoomCode],
  );

  // Reuse final results and participant roster passed from quiz:finished when available.
  const locationState = location.state as ResultsLocationState | null;
  const initialResults =
    locationState?.results && validRoomCode && locationState.results.roomCode === validRoomCode
      ? locationState.results
      : null;
  const initialParticipants =
    Array.isArray(locationState?.participants) ? locationState.participants : [];

  const [results, setResults] = useState<FinalResultsView | null>(initialResults);
  const [participants, setParticipants] = useState<PublicParticipantView[]>(initialParticipants);
  const [loading, setLoading] = useState<boolean>(Boolean(validRoomCode) && !initialResults);
  const [error, setError] = useState<string | null>(null);

  const fetchedRoomRef = useRef<string | null>(initialResults ? validRoomCode : null);
  const variantsFetchedRef = useRef<string | null>(
    initialParticipants.length > 0 ? validRoomCode : null,
  );
  const hasRedirectedRef = useRef(false);
  const hasParticipantSession = Boolean(storedSession?.participantToken);

  useEffect(() => {
    document.title = validRoomCode ? `Results #${validRoomCode} — PARALLAX` : 'Results — PARALLAX';
  }, [validRoomCode]);

  useEffect(() => {
    if (!validRoomCode) {
      setResults(null);
      setError('Invalid room code.');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    // Fetch participant roster once if not passed via router state (used solely for duplicate variants).
    if (variantsFetchedRef.current !== validRoomCode) {
      variantsFetchedRef.current = validRoomCode;
      parallaxApi
        .getRoomState(validRoomCode, undefined, controller.signal)
        .then((snapshot) => {
          if (!cancelled) {
            setParticipants(snapshot.participants);
          }
        })
        .catch(() => {
          // Non-critical: base portraits still render cleanly without variant metadata.
        });
    }

    // If results for this exact room are already loaded, retain them without resetting loading state.
    if (fetchedRoomRef.current === validRoomCode) {
      setLoading(false);
      return () => {
        cancelled = true;
        controller.abort();
      };
    }

    setLoading(true);
    setError(null);

    parallaxApi
      .getResults(validRoomCode, controller.signal)
      .then((data) => {
        if (cancelled) return;
        fetchedRoomRef.current = validRoomCode;
        setResults(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) return;
        if (err instanceof ApiError && err.code === 'QUIZ_NOT_FINISHED') {
          if (hasParticipantSession && !hasRedirectedRef.current) {
            hasRedirectedRef.current = true;
            navigate(`/play/${validRoomCode}`, { replace: true });
            return;
          }
          setError('Final results are not ready yet because this quiz is still running.');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load final results.');
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [validRoomCode, navigate, hasParticipantSession]);

  const variantById = useMemo(
    () => assignCharacterVariants(participants),
    [participants],
  );

  const winners = useMemo(
    () => (results ? results.leaderboard.filter((entry) => entry.rank === 1) : []),
    [results],
  );
  const primaryWinner = winners[0] ?? null;
  const isTiedForFirst = winners.length > 1;

  const selfEntry =
    results && storedSession
      ? results.leaderboard.find((entry) => entry.participantId === storedSession.participantId)
      : undefined;

  const tiedWithSelf =
    results && selfEntry
      ? results.leaderboard.filter((entry) => entry.rank === selfEntry.rank).length > 1
      : false;

  const selfIsWinner = Boolean(selfEntry && selfEntry.rank === 1);
  const featuredWinner =
    isTiedForFirst && selfIsWinner && selfEntry ? selfEntry : primaryWinner;

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-deep text-ink-on-dark">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-on-dark"
      >
        Skip to main content
      </a>

      <CharacterBackdrop />

      {/* Minimal dark header aligned across all participant screens */}
      <header className="relative z-10 w-full px-4 pt-3.5 pb-2.5 sm:px-6 lg:px-10 lg:pt-5">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-3">
          <BrandMark compact />

          {validRoomCode && (
            <span
              aria-label={`Room code ${validRoomCode}`}
              className="tabular-nums rounded-md border border-lavender/25 bg-deep-elevated/90 px-2.5 py-1 font-mono text-xs font-semibold tracking-[0.08em] text-ink-on-dark"
            >
              #{validRoomCode}
            </span>
          )}
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-center px-4 py-4 sm:px-6 lg:px-10 lg:py-6"
      >
        {loading && <PageLoadingCard tone="dark" message="Loading final results…" />}

        {error && !loading && (
          <PageErrorCard
            tone="dark"
            title="Results unavailable"
            message={error}
            action={<Button onClick={() => navigate('/join')}>Join another room</Button>}
          />
        )}

        {results && !loading && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,450px)_minmax(0,1fr)] xl:gap-8">
            {/* Left column: Winner centerpiece + participant final summary */}
            <div className="space-y-4">
              <section className="results-winner-surface animate-enter-up relative overflow-hidden rounded-2xl p-6 text-center">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-lavender/35"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-lavender/35"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-lavender/25"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 bottom-3 h-2.5 w-2.5 border-r border-b border-lavender/25"
                />

                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-[#CDB7FF] uppercase">
                  <Crown className="h-3.5 w-3.5 text-[#FDE68A]" aria-hidden="true" />
                  {isTiedForFirst ? 'Co-winners' : 'Winner'}
                </p>

                <h1 className="mt-1.5 text-balance text-xl font-bold tracking-tight text-ink-on-dark sm:text-2xl">
                  {results.quizTitle}
                </h1>

                {featuredWinner ? (
                  <div className="mt-6 flex flex-col items-center">
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-4 rounded-full opacity-55 blur-xl"
                        style={{
                          background:
                            'radial-gradient(circle, rgba(145, 77, 255, 0.5) 0%, rgba(251, 191, 36, 0.16) 52%, transparent 76%)',
                        }}
                      />
                      <div className="animate-pop-in relative rounded-2xl border border-[#FDE68A]/45 bg-deep p-1.5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.75)]">
                        <CharacterAvatar
                          characterId={featuredWinner.characterId}
                          variantIndex={variantById.get(featuredWinner.participantId) ?? 0}
                          size={108}
                          priority
                          className="rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex max-w-full items-center justify-center gap-2">
                      <p className="font-display truncate text-2xl font-bold tracking-tight text-ink-on-dark sm:text-[26px]">
                        {featuredWinner.displayName}
                      </p>
                      {selfIsWinner && (
                        <span className="shrink-0 rounded bg-violet px-1.5 py-0.5 font-sans text-[10px] font-bold text-ink-on-dark uppercase">
                          You
                        </span>
                      )}
                    </div>

                    {isTiedForFirst && (
                      <p className="mt-1 text-xs font-medium text-[#CFC4EB]">
                        Tied across{' '}
                        <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                          {winners.length}
                        </span>{' '}
                        players
                      </p>
                    )}

                    <p className="mt-2 tabular-nums font-mono text-2xl font-bold text-[#FDE68A]">
                      {featuredWinner.score}
                      <span className="ml-1.5 font-sans text-xs font-semibold tracking-[0.12em] text-ink-on-dark-muted uppercase">
                        pts
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="mt-5 text-sm text-ink-on-dark-muted">No rankings recorded.</p>
                )}

                {/* Concise personal summary: rank, score, total participants (zero derived stats) */}
                {selfEntry && (
                  <div className="mt-6 border-t border-lavender/15 pt-5">
                    {!selfIsWinner && (
                      <div className="mb-4 flex items-center justify-center gap-3">
                        <CharacterAvatar
                          characterId={selfEntry.characterId}
                          variantIndex={variantById.get(selfEntry.participantId) ?? 0}
                          size={44}
                        />
                        <div className="min-w-0 text-left">
                          <p className="text-[11px] font-semibold tracking-[0.12em] text-lavender uppercase">
                            {tiedWithSelf ? `Your result · tied` : 'Your result'}
                          </p>
                          <p className="font-display truncate text-base font-bold text-ink-on-dark">
                            {selfEntry.displayName}
                          </p>
                        </div>
                      </div>
                    )}

                    <dl className="grid grid-cols-3 divide-x divide-lavender/15">
                      <div className="px-2">
                        <dt className="text-[10px] font-semibold tracking-[0.14em] text-ink-on-dark-muted/80 uppercase">
                          Rank
                        </dt>
                        <dd className="mt-1 tabular-nums font-mono text-2xl font-bold text-ink-on-dark">
                          #{selfEntry.rank}
                        </dd>
                      </div>
                      <div className="px-2">
                        <dt className="text-[10px] font-semibold tracking-[0.14em] text-ink-on-dark-muted/80 uppercase">
                          Score
                        </dt>
                        <dd className="mt-1 tabular-nums font-mono text-2xl font-bold text-lavender">
                          {selfEntry.score}
                        </dd>
                      </div>
                      <div className="px-2">
                        <dt className="text-[10px] font-semibold tracking-[0.14em] text-ink-on-dark-muted/80 uppercase">
                          Players
                        </dt>
                        <dd className="mt-1 tabular-nums font-mono text-2xl font-bold text-ink-on-dark">
                          {results.totalParticipants}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                {!selfEntry && (
                  <div className="mt-6 border-t border-lavender/15 pt-4">
                    <p className="text-xs font-medium text-ink-on-dark-muted">
                      <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                        {results.totalParticipants}
                      </span>{' '}
                      total players
                    </p>
                  </div>
                )}
              </section>

              <Button
                size="lg"
                variant="dark-secondary"
                fullWidth
                icon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate('/join')}
                className="animate-enter-up"
                style={{ animationDelay: '100ms' }}
              >
                Join another room
              </Button>
            </div>

            {/* Right column: Full final leaderboard */}
            <section
              className="results-panel-surface animate-enter-up flex flex-col rounded-2xl p-4 sm:p-5 lg:max-h-[calc(100dvh-132px)]"
              style={{ animationDelay: '80ms' }}
            >
              <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-deep-border/75 pb-3">
                <h2 className="text-sm font-bold tracking-wide text-ink-on-dark sm:text-base">
                  Final leaderboard
                </h2>
                <span className="text-xs font-medium text-ink-on-dark-muted/85">
                  <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                    {results.leaderboard.length}
                  </span>{' '}
                  ranked
                </span>
              </div>

              <div className="results-scroll min-h-0 flex-1 overflow-y-auto pr-1">
                <LeaderboardList
                  entries={results.leaderboard}
                  currentParticipantId={storedSession?.participantId}
                  variantById={variantById}
                  tone="dark"
                />
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
