import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, Clock, Trophy, Users } from 'lucide-react';
import { assignCharacterVariants } from '../../lib/characters';
import type { LeaderboardEntry, PublicParticipantView, RoomPhase } from '../../types/protocol';
import { CharacterAvatar } from '../participant/CharacterAvatar';
import { LeaderboardList } from '../participant/LeaderboardList';

interface HostParticipantMonitorProps {
  participants: PublicParticipantView[];
  leaderboard?: LeaderboardEntry[];
  phase: RoomPhase;
  maxParticipants: number;
}

type MonitorFilter = 'all' | 'submitted' | 'waiting' | 'disconnected';
type PanelMode = 'leaderboard' | 'participants';

export function HostParticipantMonitor({
  participants,
  leaderboard = [],
  phase,
  maxParticipants,
}: HostParticipantMonitorProps) {
  const [filter, setFilter] = useState<MonitorFilter>('all');
  const [panelModeOverride, setPanelModeOverride] = useState<PanelMode | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const variants = useMemo(() => assignCharacterVariants(participants), [participants]);

  // Reset manual toggle when leaving reveal so each new reveal defaults to Leaderboard.
  useEffect(() => {
    if (phase !== 'reveal') {
      setPanelModeOverride(null);
    }
  }, [phase]);

  // Default to Leaderboard during reveal while allowing manual toggle between both views.
  const activeMode: PanelMode =
    phase === 'reveal' ? (panelModeOverride ?? 'leaderboard') : 'participants';

  const counts = useMemo(() => {
    let connected = 0;
    let disconnected = 0;
    let submitted = 0;
    let waiting = 0;

    for (const p of participants) {
      if (p.connected) connected += 1;
      else disconnected += 1;

      if (p.answeredCurrentQuestion) submitted += 1;
      else waiting += 1;
    }

    return { connected, disconnected, submitted, waiting };
  }, [participants]);

  const showSubmissionState = phase === 'question' || phase === 'reveal';

  const filteredParticipants = useMemo(() => {
    const base = [...participants].sort((a, b) => {
      if (phase === 'reveal' || phase === 'finished') {
        if (b.score !== a.score) return b.score - a.score;
      }
      if (a.connected !== b.connected) return a.connected ? -1 : 1;
      if (showSubmissionState && a.answeredCurrentQuestion !== b.answeredCurrentQuestion) {
        return a.answeredCurrentQuestion ? -1 : 1;
      }
      return a.joinedAt - b.joinedAt;
    });

    switch (filter) {
      case 'submitted':
        return base.filter((p) => p.answeredCurrentQuestion);
      case 'waiting':
        return base.filter((p) => !p.answeredCurrentQuestion);
      case 'disconnected':
        return base.filter((p) => !p.connected);
      default:
        return base;
    }
  }, [participants, filter, phase, showSubmissionState]);

  const tabs: Array<{ id: MonitorFilter; label: string; count: number }> = showSubmissionState
    ? [
        { id: 'all', label: 'All', count: participants.length },
        { id: 'submitted', label: 'Submitted', count: counts.submitted },
        { id: 'waiting', label: 'Waiting', count: counts.waiting },
        { id: 'disconnected', label: 'Offline', count: counts.disconnected },
      ]
    : [
        { id: 'all', label: 'All', count: participants.length },
        { id: 'disconnected', label: 'Offline', count: counts.disconnected },
      ];

  return (
    <section
      aria-label={activeMode === 'leaderboard' ? 'Live leaderboard' : 'Participant monitoring'}
      className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-card lg:sticky lg:top-5 lg:max-h-[calc(100dvh-116px)]"
    >
      <div className="border-b border-border-subtle px-4 py-3.5 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {activeMode === 'leaderboard' ? (
              <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
            ) : (
              <Users className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
            <h2 className="text-sm font-bold text-ink">
              {activeMode === 'leaderboard' ? 'Leaderboard' : 'Participants'}
            </h2>
          </div>

          <span className="text-xs font-medium text-ink-secondary">
            <span className="tabular-nums font-mono font-semibold text-ink">
              {counts.connected}
            </span>
            /{maxParticipants} online
          </span>
        </div>

        {/* Toggle between Leaderboard and Participants monitor during reveal phase */}
        {phase === 'reveal' && (
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-border-subtle bg-canvas p-1">
            <button
              type="button"
              onClick={() => setPanelModeOverride('leaderboard')}
              className={`transition-press cursor-pointer rounded-md py-1.5 text-xs font-semibold ${
                activeMode === 'leaderboard'
                  ? 'bg-primary text-ink-on-dark'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={() => setPanelModeOverride('participants')}
              className={`transition-press cursor-pointer rounded-md py-1.5 text-xs font-semibold ${
                activeMode === 'participants'
                  ? 'bg-primary text-ink-on-dark'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Participants
            </button>
          </div>
        )}

        {activeMode === 'participants' && (
          <div
            role="tablist"
            aria-label="Filter participants"
            className="mt-3 flex flex-wrap gap-1.5"
          >
            {tabs.map((tab, idx) => {
              const active = filter === tab.id;
              const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                event.preventDefault();
                const delta = event.key === 'ArrowRight' ? 1 : -1;
                const nextIdx = (idx + delta + tabs.length) % tabs.length;
                const nextTab = tabs[nextIdx];
                if (nextTab) {
                  setFilter(nextTab.id);
                  tabRefs.current[nextIdx]?.focus();
                }
              };
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setFilter(tab.id)}
                  onKeyDown={handleKey}
                  className={`transition-press inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold ${
                    active
                      ? 'border-primary bg-primary text-ink-on-dark'
                      : 'border-border-subtle bg-canvas text-ink-secondary hover:border-border-strong hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums font-mono text-[11px] ${
                      active ? 'text-ink-on-dark/90' : 'text-ink-secondary'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
        {activeMode === 'leaderboard' ? (
          <LeaderboardList entries={leaderboard} compact variantById={variants} />
        ) : filteredParticipants.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border-subtle bg-canvas px-4 py-8 text-center text-sm text-ink-secondary">
            {participants.length === 0
              ? 'No participants have joined yet.'
              : 'No participants match this filter.'}
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Participant status list">
            {filteredParticipants.map((participant) => {
              const variantIndex = variants.get(participant.id) ?? 0;
              return (
                <li
                  key={participant.id}
                  className={`transition-rank flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
                    !participant.connected
                      ? 'border-border-subtle bg-surface-muted/60 opacity-70'
                      : showSubmissionState && participant.answeredCurrentQuestion
                        ? 'border-success-border/70 bg-success-soft/30'
                        : 'border-border-subtle bg-canvas'
                  }`}
                >
                  <CharacterAvatar
                    characterId={participant.characterId}
                    variantIndex={variantIndex}
                    size={36}
                  />

                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">
                      {participant.displayName}
                    </span>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-medium text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${
                            participant.connected ? 'bg-success' : 'bg-danger'
                          }`}
                        />
                        {participant.connected ? 'Connected' : 'Offline'}
                      </span>
                      {showSubmissionState && (
                        <span
                          className={`inline-flex items-center gap-1 ${
                            participant.answeredCurrentQuestion
                              ? 'font-semibold text-success'
                              : 'text-ink-secondary'
                          }`}
                        >
                          {participant.answeredCurrentQuestion ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Submitted
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              Waiting
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {phase !== 'lobby' && (
                    <div className="shrink-0 text-right">
                      <span className="tabular-nums font-mono text-sm font-bold text-primary">
                        {participant.score}
                      </span>
                      <span className="block text-[10px] font-medium text-ink-secondary">
                        <span className="tabular-nums font-mono">{participant.correctCount}</span> ok
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
