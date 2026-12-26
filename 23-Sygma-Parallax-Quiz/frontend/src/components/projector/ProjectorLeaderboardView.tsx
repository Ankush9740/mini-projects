import { ArrowDown, ArrowUp, Minus, Trophy } from 'lucide-react';
import type { LeaderboardEntry } from '../../types/protocol';
import { CharacterAvatar } from '../participant/CharacterAvatar';

interface ProjectorLeaderboardViewProps {
  entries: LeaderboardEntry[];
  rankDeltas?: Map<string, number>;
  variantById?: Map<string, number>;
  title?: string;
  limit?: number;
}

function getRankBadgeClasses(rank: number): string {
  if (rank === 1) return 'border-[#FBBF24]/55 bg-[#3A2408]/80 text-[#FDE68A]';
  if (rank === 2) return 'border-lavender/40 bg-deep-elevated text-ink-on-dark';
  if (rank === 3) return 'border-violet/50 bg-primary/40 text-[#E4D7FF]';
  return 'border-deep-border bg-deep/75 text-ink-on-dark-muted';
}

export function ProjectorLeaderboardView({
  entries,
  rankDeltas,
  variantById,
  title = 'Live Standings',
  limit = 8,
}: ProjectorLeaderboardViewProps) {
  const visible = entries.slice(0, limit);

  return (
    <section
      aria-label={title}
      className="results-panel-surface flex flex-col rounded-2xl p-5 xl:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-deep-border/75 pb-3">
        <div className="flex items-center gap-2.5">
          <Trophy className="h-5 w-5 text-lavender" aria-hidden="true" />
          <h2 className="text-lg font-bold tracking-tight text-ink-on-dark xl:text-xl">{title}</h2>
        </div>
        <span className="text-xs font-medium text-ink-on-dark-muted">
          Top{' '}
          <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
            {Math.min(limit, entries.length)}
          </span>
        </span>
      </div>

      {visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink-on-dark-muted">
          Scores appear after the first question is revealed.
        </p>
      ) : (
        <ol className="space-y-2.5">
          {visible.map((entry) => {
            const delta = rankDeltas?.get(entry.participantId) ?? 0;
            const variantIndex = variantById?.get(entry.participantId) ?? 0;
            const isTopThree = entry.rank <= 3;

            return (
              <li
                key={entry.participantId}
                className={`transition-rank flex items-center gap-3 rounded-xl border px-3 py-2.5 xl:px-3.5 ${
                  isTopThree
                    ? 'border-lavender/35 bg-primary/22'
                    : 'border-deep-border/75 bg-deep/55'
                }`}
              >
                <span
                  className={`tabular-nums flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-base font-bold ${getRankBadgeClasses(
                    entry.rank,
                  )}`}
                >
                  {entry.rank}
                </span>

                <CharacterAvatar
                  characterId={entry.characterId}
                  variantIndex={variantIndex}
                  size={44}
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold text-ink-on-dark xl:text-lg">
                    {entry.displayName}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-ink-on-dark-muted">
                    <span>
                      <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                        {entry.correctCount}
                      </span>{' '}
                      correct
                    </span>
                    {rankDeltas && rankDeltas.has(entry.participantId) && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-bold ${
                          delta > 0
                            ? 'text-[#6EE7B7]'
                            : delta < 0
                              ? 'text-[#FCA5A5]'
                              : 'text-ink-on-dark-muted'
                        }`}
                        aria-label={
                          delta > 0
                            ? `Up ${delta}`
                            : delta < 0
                              ? `Down ${Math.abs(delta)}`
                              : 'Unchanged'
                        }
                      >
                        {delta > 0 ? (
                          <>
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            {delta}
                          </>
                        ) : delta < 0 ? (
                          <>
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                            {Math.abs(delta)}
                          </>
                        ) : (
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="tabular-nums font-mono text-xl font-bold text-lavender xl:text-2xl">
                    {entry.score}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
