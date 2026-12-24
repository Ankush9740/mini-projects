import type { ReactNode } from 'react';
import { RefreshCw, Wifi } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';
import type { RoomPhase } from '../../types/protocol';
import type { WsConnectionStatus } from '../../lib/websocket/wsManager';

interface ProjectorShellProps {
  children: ReactNode;
  roomCode?: string;
  quizTitle?: string;
  phase?: RoomPhase;
  connectionStatus?: WsConnectionStatus;
  hideRoomCodeInHeader?: boolean;
  onRetryConnection?: () => void;
}

const PHASE_LABELS: Record<RoomPhase, string> = {
  lobby: 'Waiting Lobby',
  question: 'Live Question',
  reveal: 'Answer Reveal',
  finished: 'Final Results',
};

export function ProjectorShell({
  children,
  roomCode,
  quizTitle,
  phase,
  connectionStatus,
  hideRoomCodeInHeader = false,
  onRetryConnection,
}: ProjectorShellProps) {
  const isReconnecting =
    connectionStatus === 'reconnecting' || connectionStatus === 'disconnected';

  return (
    <div className="parallax-stage-pattern flex min-h-dvh flex-col text-ink-on-dark">
      {/* Minimal unobtrusive stage bar — zero host controls */}
      <header className="w-full border-b border-deep-border/80 bg-deep/90 px-6 py-3.5 backdrop-blur-sm xl:px-10 xl:py-4">
        <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <BrandMark size="md" />
            {quizTitle && (
              <>
                <span className="hidden h-6 w-px bg-deep-border md:inline-block" aria-hidden="true" />
                <span className="hidden truncate text-sm font-semibold text-ink-on-dark-muted md:inline xl:text-base">
                  {quizTitle}
                </span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {phase && (
              <span className="hidden rounded-md border border-deep-border bg-deep-elevated px-3 py-1 text-xs font-semibold tracking-[0.08em] text-lavender uppercase sm:inline-flex">
                {PHASE_LABELS[phase]}
              </span>
            )}

            {roomCode && !hideRoomCodeInHeader && (
              <span
                aria-label={`Room code ${roomCode}`}
                className="tabular-nums rounded-md border border-lavender/40 bg-deep-elevated px-3 py-1 font-mono text-sm font-bold tracking-[0.1em] text-ink-on-dark xl:text-base"
              >
                {roomCode}
              </span>
            )}

            {connectionStatus && connectionStatus !== 'idle' && (
              isReconnecting ? (
                <button
                  type="button"
                  onClick={onRetryConnection}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-warning-border/50 bg-warning/20 px-2.5 py-1 text-xs font-semibold text-warning-soft"
                >
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Reconnecting</span>
                </button>
              ) : (
                <span
                  aria-label="Live connection active"
                  className="inline-flex items-center gap-1.5 rounded-md border border-success-border/35 bg-success/15 px-2.5 py-1 text-xs font-semibold text-success-soft"
                >
                  <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Live</span>
                </span>
              )
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col px-6 py-6 xl:px-10 xl:py-8">
        {children}
      </main>
    </div>
  );
}
