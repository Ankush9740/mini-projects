import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { LeaderboardEntry } from '../../types/protocol';
import { CharacterAvatar } from './CharacterAvatar';

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  currentParticipantId?: string;
  compact?: boolean;
  variantById?: Map<string, number>;
}

function getRankStyle(rank: number): string {
  if (rank === 1) return 'border-warning-border bg-warning-soft text-warning';
  if (rank === 2) return 'border-border-strong bg-surface-muted text-ink';
  if (rank === 3) return 'border-lavender bg-lavender-soft text-primary';
  return 'border-border-subtle bg-card text-ink-secondary';
}

export function LeaderboardList({
  entries,
  currentParticipantId,
  compact = false,
  variantById,
}: LeaderboardListProps) {
  const prevRanksRef = useRef<Map<string, number>>(new Map());

  // Compute rank deltas relative to the previous snapshot rendered by this list.
  const rankDeltas = new Map<string, number>();
  for (const entry of entries) {
    const previousRank = prevRanksRef.current.get(entry.participantId);
    if (previousRank !== undefined && previousRank !== entry.rank) {
      rankDeltas.set(entry.participantId, previousRank - entry.rank);
    }
  }

  useEffect(() => {
    const nextRanks = new Map<string, number>();
    for (const entry of entries) {
      nextRanks.set(entry.participantId, entry.rank);
    }
    prevRanksRef.current = nextRanks;
  }, [entries]);

  if (entries.length === 0) {
    return (
      <p className="rounded-lg border border-border-subtle bg-surface-muted px-4 py-6 text-center text-sm text-ink-secondary">
        No rankings yet.
      </p>
    );
  }

  return (
    <ol className="space-y-2" aria-label="Leaderboard rankings">
      {entries.map((entry, index) => {
        const isSelf = entry.participantId === currentParticipantId;
        const delta = rankDeltas.get(entry.participantId) ?? 0;
        const avgSeconds =
          entry.correctCount > 0
            ? (entry.totalCorrectResponseTimeMs / 1000).toFixed(1)
            : null;

        return (
          <li
            key={entry.participantId}
            style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
            className={`animate-row-in transition-rank flex items-center gap-3 rounded-xl border px-3 py-2.5 sm:px-4 ${
              isSelf
                ? 'border-violet bg-lavender-soft ring-2 ring-violet/25'
                : delta > 0
                  ? 'border-success-border/70 bg-success-soft/25'
                  : 'border-border-subtle bg-card'
            }`}
          >
            <span
              className={`tabular-nums flex h-8 w-8 shrink-0 items-center justify-center rounded-md border font-mono text-sm font-bold ${getRankStyle(
                entry.rank,
              )}`}
            >
              {entry.rank}
            </span>

            <CharacterAvatar
              characterId={entry.characterId}
              variantIndex={variantById?.get(entry.participantId) ?? 0}
              size={compact ? 36 : 42}
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold text-ink">
                  {entry.displayName}
                </span>
                {isSelf && (
                  <span className="shrink-0 rounded bg-primary px-1.5 py-0.5 font-sans text-[10px] font-bold text-ink-on-dark uppercase">
                    You
                  </span>
                )}
                {delta !== 0 && (
                  <span
                    aria-label={delta > 0 ? `Moved up ${delta}` : `Moved down ${Math.abs(delta)}`}
                    className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                      delta > 0
                        ? 'bg-success-soft text-success'
                        : 'bg-danger-soft text-danger'
                    }`}
                  >
                    {delta > 0 ? (
                      <>
                        <ArrowUp className="h-2.5 w-2.5" aria-hidden="true" />
                        {delta}
                      </>
                    ) : (
                      <>
                        <ArrowDown className="h-2.5 w-2.5" aria-hidden="true" />
                        {Math.abs(delta)}
                      </>
                    )}
                  </span>
                )}
              </div>
              <p className="tabular-nums text-xs text-ink-secondary">
                {entry.correctCount} correct
                {avgSeconds ? ` · ${avgSeconds}s total` : ''}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <span className="tabular-nums font-mono text-base font-bold text-primary">
                {entry.score}
              </span>
              <span className="block font-sans text-[10px] font-semibold text-ink-secondary uppercase">
                pts
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
