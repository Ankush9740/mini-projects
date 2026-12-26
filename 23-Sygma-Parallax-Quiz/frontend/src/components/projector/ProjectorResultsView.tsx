import { useMemo } from 'react';
import { Award, Crown } from 'lucide-react';
import { assignCharacterVariants } from '../../lib/characters';
import type { FinalResultsView, LeaderboardEntry, PublicParticipantView } from '../../types/protocol';
import { CharacterAvatar } from '../participant/CharacterAvatar';

interface ProjectorResultsViewProps {
  results: FinalResultsView;
  participants: PublicParticipantView[];
}

export function ProjectorResultsView({
  results,
  participants,
}: ProjectorResultsViewProps) {
  const variantById = useMemo(() => assignCharacterVariants(participants), [participants]);

  const topThree = results.leaderboard.slice(0, 3);
  const rest = results.leaderboard.slice(3, 12);
  const hiddenCount = Math.max(0, results.leaderboard.length - 12);

  // Detect ties for 1st place so winner announcements remain strictly accurate.
  const firstPlaceEntries = results.leaderboard.filter((entry) => entry.rank === 1);
  const first = topThree[0] ?? null;
  const second = topThree[1] ?? null;
  const third = topThree[2] ?? null;

  const winnerHeadline =
    firstPlaceEntries.length > 1
      ? `Tie for 1st — ${firstPlaceEntries.map((e) => e.displayName).join(' & ')}`
      : first
        ? `${first.displayName} wins`
        : results.quizTitle;

  const renderPodiumColumn = (entry: LeaderboardEntry, position: 1 | 2 | 3) => {
    const heightClass =
      position === 1
        ? 'min-h-[168px] xl:min-h-[224px] border-[#FDE68A]/45 bg-gradient-to-b from-primary/45 to-[#1E1240]/90'
        : position === 2
          ? 'min-h-[132px] xl:min-h-[178px] border-lavender/35 bg-[#1E133D]/90'
          : 'min-h-[108px] xl:min-h-[144px] border-deep-border bg-[#191035]/85';

    const animationClass =
      position === 1
        ? 'animate-podium-1'
        : position === 2
          ? 'animate-podium-2'
          : 'animate-podium-3';

    const badgeClasses =
      position === 1
        ? 'border-[#FBBF24]/55 bg-[#3A2408]/85 text-[#FDE68A]'
        : position === 2
          ? 'border-lavender/40 bg-deep-elevated text-ink-on-dark'
          : 'border-violet/50 bg-primary/40 text-[#E4D7FF]';

    const avatarSize = position === 1 ? 102 : 80;
    const variantIndex = variantById.get(entry.participantId) ?? 0;

    return (
      <div
        key={entry.participantId}
        className={`${animationClass} flex flex-col items-center justify-end`}
      >
        <div className="relative mb-3">
          {position === 1 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 rounded-full opacity-55 blur-xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(145, 77, 255, 0.5) 0%, rgba(251, 191, 36, 0.18) 52%, transparent 76%)',
              }}
            />
          )}
          <div
            className={`relative rounded-2xl border p-1.5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.75)] ${
              position === 1
                ? 'border-[#FDE68A]/50 bg-deep'
                : 'border-lavender/25 bg-deep'
            }`}
          >
            <CharacterAvatar
              characterId={entry.characterId}
              variantIndex={variantIndex}
              size={avatarSize}
              priority
              className="rounded-xl"
            />
          </div>
        </div>

        <p className="font-display max-w-[240px] truncate text-center text-xl font-bold text-ink-on-dark xl:text-2xl">
          {entry.displayName}
        </p>

        <div
          className={`relative mt-3 flex w-full flex-col items-center justify-center rounded-t-2xl border border-b-0 px-4 py-5 text-center ${heightClass}`}
        >
          {position === 1 && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-[#FDE68A]/40"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-[#FDE68A]/40"
              />
            </>
          )}

          <span
            className={`tabular-nums flex h-11 w-11 items-center justify-center rounded-lg border font-mono text-xl font-bold xl:h-12 xl:w-12 ${badgeClasses}`}
          >
            {entry.rank}
          </span>
          <p
            className={`tabular-nums mt-3 font-mono text-3xl font-bold xl:text-4xl ${
              position === 1 ? 'text-[#FDE68A]' : 'text-ink-on-dark'
            }`}
          >
            {entry.score}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-on-dark-muted">
            <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
              {entry.correctCount}/{results.totalQuestions}
            </span>{' '}
            correct
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-screen-in flex flex-1 flex-col justify-between gap-5 xl:gap-6">
      {/* Winner header */}
      <section className="text-center">
        <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#CDB7FF] uppercase xl:text-sm">
          <Crown className="h-4 w-4 text-[#FDE68A]" aria-hidden="true" />
          Final Results
        </p>
        <h1 className="mt-2 text-balance text-3xl font-bold tracking-[-0.025em] text-ink-on-dark sm:text-4xl xl:text-5xl">
          {winnerHeadline}
        </h1>
        <p className="mt-1.5 text-sm text-[#CFC4EB] xl:text-base">
          {results.quizTitle} ·{' '}
          <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
            {results.totalParticipants}
          </span>{' '}
          participants ·{' '}
          <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
            {results.totalQuestions}
          </span>{' '}
          questions
        </p>
      </section>

      {/* Top-three podium */}
      {topThree.length > 0 ? (
        <section
          aria-label="Top three podium"
          className="mx-auto grid w-full max-w-4xl items-end gap-4 border-b border-lavender/20 sm:grid-cols-3 sm:gap-6"
        >
          {second ? renderPodiumColumn(second, 2) : <div className="hidden sm:block" />}
          {first && renderPodiumColumn(first, 1)}
          {third ? renderPodiumColumn(third, 3) : <div className="hidden sm:block" />}
        </section>
      ) : (
        <section className="results-panel-surface rounded-2xl p-12 text-center">
          <Award className="mx-auto h-10 w-10 text-lavender" aria-hidden="true" />
          <p className="mt-3 text-xl font-bold text-ink-on-dark">Session complete</p>
          <p className="mt-1 text-sm text-ink-on-dark-muted">No participants recorded scores.</p>
        </section>
      )}

      {/* Remaining standings */}
      {rest.length > 0 && (
        <section aria-label="Additional rankings" className="mx-auto w-full max-w-5xl space-y-2.5">
          <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((entry) => (
              <li
                key={entry.participantId}
                className="flex items-center gap-3 rounded-xl border border-deep-border/80 bg-deep/65 px-3.5 py-2.5"
              >
                <span className="tabular-nums flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-deep-border bg-deep-elevated font-mono text-sm font-bold text-ink-on-dark-muted">
                  {entry.rank}
                </span>
                <CharacterAvatar
                  characterId={entry.characterId}
                  variantIndex={variantById.get(entry.participantId) ?? 0}
                  size={38}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink-on-dark">
                    {entry.displayName}
                  </p>
                  <p className="text-[11px] text-ink-on-dark-muted">
                    <span className="tabular-nums font-mono">{entry.correctCount}</span> correct
                  </p>
                </div>
                <span className="tabular-nums font-mono text-base font-bold text-lavender">
                  {entry.score}
                </span>
              </li>
            ))}
          </ol>
          {hiddenCount > 0 && (
            <p className="text-center text-xs font-medium text-ink-on-dark-muted">
              +
              <span className="tabular-nums font-mono font-semibold text-ink-on-dark">
                {hiddenCount}
              </span>{' '}
              more participant{hiddenCount === 1 ? '' : 's'} ranked
            </p>
          )}
        </section>
      )}

      {/* Closing stage identity */}
      <footer className="flex items-center justify-center gap-3 pt-1 text-xs font-semibold tracking-[0.2em] text-ink-on-dark-muted/75 uppercase">
        <span className="font-display text-ink-on-dark">PARALLAX</span>
        <span aria-hidden="true">·</span>
        <span>SYGMA 2027</span>
      </footer>
    </div>
  );
}
