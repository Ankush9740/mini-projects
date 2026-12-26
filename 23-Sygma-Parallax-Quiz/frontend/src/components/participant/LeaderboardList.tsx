import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { LeaderboardEntry } from '../../types/protocol';
import { CharacterAvatar } from './CharacterAvatar';

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  currentParticipantId?: string;
  compact?: boolean;
  variantById?: Map<string, number>;
  tone?: 'light' | 'dark';
}

function getRankStyle(rank: number, isDark: boolean): string {
  if (isDark) {
    if (rank === 1) return 'border-[#FBBF24]/50 bg-[#3A2408]/80 text-[#FDE68A]';
    if (rank === 2) return 'border-lavender/35 bg-deep-elevated text-ink-on-dark';
    if (rank === 3) return 'border-violet/45 bg-primary/35 text-[#E4D7FF]';
    return 'border-deep-border bg-deep/75 text-ink-on-dark-muted';
  }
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
  tone = 'light',
}: LeaderboardListProps) {
  const prevRanksRef = useRef<Map<string, number>>(new Map());
  const isDark = tone === 'dark';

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
      <p
        className={`rounded-lg border px-4 py-6 text-center text-sm ${
          isDark
            ? 'border-deep-border bg-deep/60 text-ink-on-dark-muted'
            : 'border-border-subtle bg-surface-muted text-ink-secondary'
        }`}
      >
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

        const rowTone = isDark
          ? isSelf
            ? 'border-lavender/65 bg-primary/35 ring-1 ring-violet/40'
            : delta > 0
              ? 'border-[#34D399]/40 bg-[#0E7A55]/15'
              : 'border-deep-border/80 bg-deep/55'
          : isSelf
            ? 'border-violet bg-lavender-soft ring-2 ring-violet/25'
            : delta > 0
              ? 'border-success-border/70 bg-success-soft/25'
              : 'border-border-subtle bg-card';

        return (
          <li
            key={entry.participantId}
            style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
            className={`animate-row-in transition-rank flex items-center gap-3 rounded-xl border px-3 py-2.5 sm:px-4 ${rowTone}`}
          >
            <span
              className={`tabular-nums flex h-8 w-8 shrink-0 items-center justify-center rounded-md border font-mono text-sm font-bold ${getRankStyle(
                entry.rank,
                isDark,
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
                <span
                  className={`truncate text-sm font-bold ${
                    isDark ? 'text-ink-on-dark' : 'text-ink'
                  }`}
                >
                  {entry.displayName}
                </span>
                {isSelf && (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-sans text-[10px] font-bold uppercase ${
                      isDark ? 'bg-violet text-ink-on-dark' : 'bg-primary text-ink-on-dark'
                    }`}
                  >
                    You
                  </span>
                )}
                {delta !== 0 && (
                  <span
                    aria-label={delta > 0 ? `Moved up ${delta}` : `Moved down ${Math.abs(delta)}`}
                    className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                      isDark
                        ? delta > 0
                          ? 'bg-[#0E7A55]/35 text-[#6EE7B7]'
                          : 'bg-[#B42318]/35 text-[#FCA5A5]'
                        : delta > 0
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
              <p
                className={`tabular-nums text-xs ${
                  isDark ? 'text-ink-on-dark-muted/85' : 'text-ink-secondary'
                }`}
              >
                {entry.correctCount} correct
                {avgSeconds ? ` · ${avgSeconds}s total` : ''}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <span
                className={`tabular-nums font-mono text-base font-bold ${
                  isDark ? 'text-lavender' : 'text-primary'
                }`}
              >
                {entry.score}
              </span>
              <span
                className={`block font-sans text-[10px] font-semibold uppercase ${
                  isDark ? 'text-ink-on-dark-muted/75' : 'text-ink-secondary'
                }`}
              >
                pts
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
