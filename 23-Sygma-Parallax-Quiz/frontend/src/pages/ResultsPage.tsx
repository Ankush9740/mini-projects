import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Loader2, Trophy } from 'lucide-react';
import { ParticipantShell } from '../app/ParticipantShell';
import { CharacterAvatar } from '../components/participant/CharacterAvatar';
import { LeaderboardList } from '../components/participant/LeaderboardList';
import { Button } from '../components/ui/Button';
import { ApiError, parallaxApi } from '../lib/api/client';
import { getParticipantSession } from '../lib/storage';
import type { FinalResultsView } from '../types/protocol';

interface ResultsLocationState {
  results?: FinalResultsView;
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

  // Reuse final results passed from quiz:finished when available to avoid an unnecessary loading flash.
  const navResults = (location.state as ResultsLocationState | null)?.results;
  const initialResults =
    navResults && validRoomCode && navResults.roomCode === validRoomCode ? navResults : null;

  const [results, setResults] = useState<FinalResultsView | null>(initialResults);
  const [loading, setLoading] = useState<boolean>(Boolean(validRoomCode) && !initialResults);
  const [error, setError] = useState<string | null>(null);

  const fetchedRoomRef = useRef<string | null>(initialResults ? validRoomCode : null);
  const hasRedirectedRef = useRef(false);
  const hasParticipantSession = Boolean(storedSession?.participantToken);

  useEffect(() => {
    if (!validRoomCode) {
      setResults(null);
      setError('Invalid room code.');
      setLoading(false);
      return;
    }

    // If results for this exact room are already loaded, retain them without resetting loading state.
    if (fetchedRoomRef.current === validRoomCode) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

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

  const selfEntry =
    results && storedSession
      ? results.leaderboard.find((entry) => entry.participantId === storedSession.participantId)
      : undefined;

  const tiedWithSelf =
    results && selfEntry
      ? results.leaderboard.filter((entry) => entry.rank === selfEntry.rank).length > 1
      : false;

  const accuracy =
    results && selfEntry && results.totalQuestions > 0
      ? Math.round((selfEntry.correctCount / results.totalQuestions) * 100)
      : 0;

  return (
    <ParticipantShell roomCode={validRoomCode ?? undefined} maxWidth="medium" compactHeader>
      <div className="space-y-6 pb-8">
        {loading && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border-subtle bg-card px-6 py-16 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-ink-secondary">Loading final results…</p>
          </div>
        )}

        {error && !loading && (
          <div role="alert" className="rounded-xl border border-danger-border bg-card p-6 text-center">
            <h1 className="text-lg font-bold text-ink">Results unavailable</h1>
            <p className="mt-1.5 text-sm text-ink-secondary">{error}</p>
            <Button className="mt-5" onClick={() => navigate('/join')}>
              Join another room
            </Button>
          </div>
        )}

        {results && !loading && (
          <>
            {/* Personal result hero */}
            <section className="parallax-stage-pattern rounded-xl border border-deep-border p-5 text-ink-on-dark sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-lavender uppercase">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  Final Results
                </span>
                <span className="text-xs text-ink-on-dark-muted">
                  <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                    {results.totalParticipants}
                  </span>{' '}
                  players
                </span>
              </div>

              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-on-dark">
                {results.quizTitle}
              </h1>

              {selfEntry ? (
                <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-deep-border bg-deep-elevated p-4">
                  <CharacterAvatar characterId={selfEntry.characterId} size={64} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold tracking-[0.1em] text-lavender uppercase">
                      {tiedWithSelf ? `Tied for rank #${selfEntry.rank}` : `Finished rank #${selfEntry.rank}`}
                    </p>
                    <p className="font-display truncate text-xl font-bold text-ink-on-dark">
                      {selfEntry.displayName}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-on-dark-muted">
                      <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                        {selfEntry.correctCount}
                      </span>{' '}
                      of{' '}
                      <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                        {results.totalQuestions}
                      </span>{' '}
                      correct (
                      <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                        {accuracy}%
                      </span>
                      )
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums font-mono text-3xl font-bold text-ink-on-dark">
                      {selfEntry.score}
                    </p>
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-lavender uppercase">
                      Points
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-ink-on-dark-muted">
                  Quiz complete. Final rankings are shown below.
                </p>
              )}

              {selfEntry && (
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-deep-border bg-deep-elevated/80 px-3 py-2.5 text-center">
                    <p className="tabular-nums font-mono text-lg font-bold text-ink-on-dark">
                      #{selfEntry.rank}
                    </p>
                    <p className="text-[11px] text-ink-on-dark-muted">Rank</p>
                  </div>
                  <div className="rounded-lg border border-deep-border bg-deep-elevated/80 px-3 py-2.5 text-center">
                    <p className="tabular-nums font-mono text-lg font-bold text-ink-on-dark">
                      {selfEntry.correctCount}/{results.totalQuestions}
                    </p>
                    <p className="text-[11px] text-ink-on-dark-muted">Correct</p>
                  </div>
                  <div className="rounded-lg border border-deep-border bg-deep-elevated/80 px-3 py-2.5 text-center">
                    <p className="tabular-nums font-mono text-lg font-bold text-ink-on-dark">
                      {accuracy}%
                    </p>
                    <p className="text-[11px] text-ink-on-dark-muted">Accuracy</p>
                  </div>
                </div>
              )}
            </section>

            {/* Complete final leaderboard */}
            <section className="rounded-xl border border-border-subtle bg-card p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">Final leaderboard</h2>
                <span className="text-xs text-ink-secondary">
                  <span className="tabular-nums font-mono font-semibold text-ink">
                    {results.leaderboard.length}
                  </span>{' '}
                  ranked
                </span>
              </div>
              <LeaderboardList
                entries={results.leaderboard}
                currentParticipantId={storedSession?.participantId}
              />
            </section>

            <div className="flex justify-center">
              <Button
                size="lg"
                variant="secondary"
                icon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate('/join')}
              >
                Join another room
              </Button>
            </div>
          </>
        )}
      </div>
    </ParticipantShell>
  );
}
