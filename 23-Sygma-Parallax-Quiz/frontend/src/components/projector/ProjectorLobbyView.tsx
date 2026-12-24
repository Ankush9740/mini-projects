import { useMemo } from 'react';
import { Radio, Users } from 'lucide-react';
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
      {/* Stage Join Hero: Room Code + QR Code — proportioned for 1366x768 through 1920x1080 */}
      <section className="grid items-center gap-6 rounded-xl border border-deep-border bg-deep-elevated p-5 md:grid-cols-[minmax(0,1fr)_auto] xl:gap-10 xl:p-8">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-md border border-lavender/35 bg-primary/25 px-3 py-1 text-xs font-semibold tracking-[0.12em] text-lavender uppercase xl:text-sm">
              <Radio className="h-4 w-4 animate-pulse-dot" aria-hidden="true" />
              Join Now
            </span>
            <span className="text-sm font-medium text-ink-on-dark-muted xl:text-base">
              {sessionState.quiz.title}
            </span>
          </div>

          <div>
            <p className="text-sm font-semibold tracking-[0.14em] text-lavender uppercase xl:text-base">
              Enter room code
            </p>
            <p className="tabular-nums mt-1 font-mono text-6xl font-bold leading-none tracking-[0.12em] text-ink-on-dark sm:text-7xl xl:text-[108px]">
              {sessionState.roomCode}
            </p>
          </div>

          <p className="max-w-2xl break-all text-base text-ink-on-dark-muted xl:text-xl">
            Go to <span className="font-bold text-ink-on-dark">{joinUrl}</span> or scan the QR code
          </p>
        </div>

        <div className="flex flex-col items-center gap-2 justify-self-center md:justify-self-end">
          <QrJoinCode url={joinUrl} size={184} />
          <span className="text-xs font-semibold tracking-[0.08em] text-ink-on-dark-muted uppercase">
            Scan with phone camera
          </span>
        </div>
      </section>

      {/* Roster header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-deep-border bg-deep-elevated text-lavender">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xl font-bold text-ink-on-dark xl:text-2xl">
              <span
                key={sessionState.participantCount}
                className="animate-count-bump tabular-nums font-mono text-2xl text-lavender xl:text-3xl"
              >
                {sessionState.participantCount}
              </span>{' '}
              <span className="text-ink-on-dark-muted">/ {sessionState.maxParticipants}</span>{' '}
              participants
            </p>
            <p className="text-xs font-medium text-ink-on-dark-muted xl:text-sm">
              <span className="tabular-nums font-mono text-ink-on-dark">{connectedCount}</span>{' '}
              connected right now
            </p>
          </div>
        </div>

        <p className="text-sm font-semibold tracking-[0.08em] text-lavender uppercase xl:text-base">
          Waiting for the host to start…
        </p>
      </div>

      {/* Live participant portraits grid */}
      <section className="flex-1 rounded-xl border border-deep-border bg-deep-elevated/55 p-4 xl:p-6">
        {sessionState.participants.length === 0 ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
            <p className="font-display text-2xl font-bold text-ink-on-dark xl:text-3xl">
              Ready for players
            </p>
            <p className="mt-2 max-w-lg text-base text-ink-on-dark-muted xl:text-lg">
              Participants appear here live as soon as they choose their character and enter the room.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Joined participants"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7"
          >
            {sessionState.participants.map((participant) => {
              const variantIndex = variants.get(participant.id) ?? 0;
              return (
                <li
                  key={participant.id}
                  className={`animate-pop-in flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-opacity ${
                    participant.connected
                      ? 'border-deep-border bg-deep-elevated'
                      : 'border-deep-border/60 bg-deep/60 opacity-55'
                  }`}
                >
                  <CharacterAvatar
                    characterId={participant.characterId}
                    variantIndex={variantIndex}
                    size={48}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-ink-on-dark xl:text-lg">
                      {participant.displayName}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-on-dark-muted">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${
                          participant.connected ? 'bg-success-border' : 'bg-ink-secondary'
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
