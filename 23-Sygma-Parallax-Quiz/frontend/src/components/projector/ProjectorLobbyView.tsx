import { useMemo } from 'react';
import { Users } from 'lucide-react';
import { buildParticipantJoinUrl } from '../../lib/api/config';
import { assignCharacterVariants } from '../../lib/characters';
import type { SessionStateView } from '../../types/protocol';
import { QrJoinCode } from '../host/QrJoinCode';
import { CharacterAvatar } from '../participant/CharacterAvatar';

interface ProjectorLobbyViewProps {
  sessionState: SessionStateView;
}

export function ProjectorLobbyView({ sessionState }: ProjectorLobbyViewProps) {
  const joinUrl = useMemo(
    () => buildParticipantJoinUrl(sessionState.roomCode),
    [sessionState.roomCode],
  );

  const variants = useMemo(
    () => assignCharacterVariants(sessionState.participants),
    [sessionState.participants],
  );

  const connectedCount = useMemo(
    () => sessionState.participants.filter((p) => p.connected).length,
    [sessionState.participants],
  );

  return (
    <div className="animate-screen-in flex flex-1 flex-col gap-5 xl:gap-6">
      {/* Stage Join Hero: colossal room code + scannable QR code */}
      <section className="quiz-question-surface relative overflow-hidden rounded-2xl p-6 xl:p-9">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 left-3.5 h-3 w-3 border-t border-l border-lavender/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 right-3.5 h-3 w-3 border-t border-r border-lavender/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3.5 left-3.5 h-3 w-3 border-b border-l border-lavender/25"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 bottom-3.5 h-3 w-3 border-r border-b border-lavender/25"
        />

        <div className="relative grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_auto] xl:gap-12">
          <div className="space-y-3 xl:space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                <span className="lobby-beacon-ping absolute inline-flex h-full w-full rounded-full bg-lavender" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-violet" />
              </span>
              <span className="text-xs font-bold tracking-[0.2em] text-[#CDB7FF] uppercase xl:text-sm">
                Join Now · Enter Room Code
              </span>
            </div>

            <p
              aria-label={`Room code ${sessionState.roomCode}`}
              className="tabular-nums font-mono text-6xl font-bold leading-none tracking-[0.12em] text-ink-on-dark sm:text-7xl xl:text-[116px] 2xl:text-[132px]"
            >
              {sessionState.roomCode}
            </p>
          </div>

          <div className="flex flex-col items-center gap-2.5 justify-self-center md:justify-self-end">
            <QrJoinCode url={joinUrl} size={196} />
            <span className="text-xs font-bold tracking-[0.18em] text-[#CDB7FF] uppercase xl:text-sm">
              SCAN TO JOIN
            </span>
          </div>
        </div>
      </section>

      {/* Roster status line */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-1">
        <div className="flex items-center gap-3">
          <Users className="h-5 w-5 text-lavender" aria-hidden="true" />
          <p className="text-lg font-bold text-ink-on-dark xl:text-2xl">
            <span
              key={sessionState.participantCount}
              className="animate-count-bump tabular-nums font-mono text-2xl text-lavender xl:text-3xl"
            >
              {sessionState.participantCount}
            </span>{' '}
            <span className="font-medium text-ink-on-dark-muted">
              / {sessionState.maxParticipants}
            </span>{' '}
            players
            <span className="mx-3 text-lavender/35" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums font-mono text-base font-semibold text-ink-on-dark xl:text-lg">
              {connectedCount}
            </span>{' '}
            <span className="text-sm font-medium text-ink-on-dark-muted xl:text-base">
              connected
            </span>
          </p>
        </div>

        <div className="flex flex-col items-end gap-1 text-right">
          <div className="inline-flex items-center gap-2">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="lobby-beacon-ping absolute inline-flex h-full w-full rounded-full bg-lavender" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-violet" />
            </span>
            <span className="text-xs font-bold tracking-[0.18em] text-[#CDB7FF] uppercase xl:text-sm">
              Waiting Lobby Live
            </span>
          </div>
          <p className="text-xs font-medium text-ink-on-dark-muted xl:text-sm">
            Waiting for host to start…
          </p>
        </div>
      </div>

      {/* Live participant portraits grid */}
      <section className="results-panel-surface flex-1 overflow-y-auto rounded-2xl p-5 xl:p-7">
        {sessionState.participants.length === 0 ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center">
            <p className="font-display text-2xl font-bold text-ink-on-dark xl:text-3xl">
              Ready for players
            </p>
            <p className="mt-2 max-w-lg text-base text-[#CFC4EB] xl:text-lg">
              Players appear live as soon as they choose an avatar and join.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Joined participants"
            className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7"
          >
            {sessionState.participants.map((participant) => {
              const variantIndex = variants.get(participant.id) ?? 0;
              return (
                <li
                  key={participant.id}
                  className={`animate-pop-in flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-opacity ${
                    participant.connected
                      ? 'border-lavender/20 bg-deep/65'
                      : 'border-deep-border/50 bg-deep/35 opacity-50'
                  }`}
                >
                  <CharacterAvatar
                    characterId={participant.characterId}
                    variantIndex={variantIndex}
                    size={50}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-ink-on-dark xl:text-lg">
                      {participant.displayName}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-on-dark-muted">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${
                          participant.connected ? 'bg-[#34D399]' : 'bg-stage-ink-dim'
                        }`}
                      />
                      {participant.connected ? 'Ready' : 'Away'}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
