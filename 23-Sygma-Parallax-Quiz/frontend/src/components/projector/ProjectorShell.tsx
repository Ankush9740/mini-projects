import type { ReactNode } from 'react';
import { RefreshCw, Wifi } from 'lucide-react';
import { CharacterBackdrop } from '../participant/CharacterBackdrop';
import { TesseractMark } from '../participant/TesseractMark';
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
  const lockViewportHeight = phase === 'question';

  return (
    <div
      className={`relative isolate flex flex-col overflow-x-hidden bg-deep text-ink-on-dark ${
        lockViewportHeight ? 'min-h-dvh md:h-dvh md:overflow-hidden' : 'min-h-dvh'
      }`}
    >
      <CharacterBackdrop />

      {/* Minimal unobtrusive stage bar — zero host controls */}
      <header
        className={`relative z-10 w-full shrink-0 border-b border-deep-border/60 bg-deep/65 px-6 xl:px-10 ${
          lockViewportHeight ? 'py-2 xl:py-2.5' : 'py-3 xl:py-3.5'
        }`}
      >
        <div className="mx-auto flex w-full max-w-[1720px] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <BrandMark size="md" />
            {quizTitle && (
              <>
                <span
                  className="hidden h-5 w-px bg-lavender/20 md:inline-block"
                  aria-hidden="true"
                />
                <span className="hidden truncate text-sm font-medium text-[#CFC4EB] md:inline xl:text-base">
                  {quizTitle}
                </span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {phase && (
              <span className="hidden text-xs font-bold tracking-[0.16em] text-[#CDB7FF] uppercase sm:inline">
                {PHASE_LABELS[phase]}
              </span>
            )}

            {roomCode && !hideRoomCodeInHeader && (
              <span
                aria-label={`Room code ${roomCode}`}
                className="tabular-nums rounded-md border border-lavender/35 bg-deep-elevated/90 px-3 py-1 font-mono text-sm font-bold tracking-[0.1em] text-ink-on-dark xl:text-base"
              >
                #{roomCode}
              </span>
            )}

            {connectionStatus && connectionStatus !== 'idle' && (
              isReconnecting ? (
                <button
                  type="button"
                  onClick={onRetryConnection}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#FBBF24]/45 bg-[#3A2408]/80 px-2.5 py-1 text-xs font-semibold text-[#FDE68A]"
                >
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Reconnecting</span>
                </button>
              ) : (
                <span
                  aria-label="Live connection active"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#34D399]/30 bg-[#0E7A55]/20 px-2.5 py-1 text-xs font-semibold text-[#A7F3D0]"
                >
                  <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Live</span>
                </span>
              )
            )}

            {phase === 'lobby' && (
              <TesseractMark className="ml-1 h-12 w-12 xl:h-14 xl:w-14" />
            )}
          </div>
        </div>
      </header>

      <main
        className={`relative z-10 mx-auto flex w-full max-w-[1720px] flex-1 flex-col px-6 xl:px-10 ${
          lockViewportHeight ? 'min-h-0 py-3 xl:py-4' : 'py-4 xl:py-6'
        }`}
      >
        {children}
      </main>
    </div>
  );
}
