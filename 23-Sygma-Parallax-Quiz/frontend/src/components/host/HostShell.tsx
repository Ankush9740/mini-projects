import type { ReactNode } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';
import { StatusBadge } from '../ui/StatusBadge';
import type { RoomPhase } from '../../types/protocol';
import type { WsConnectionStatus } from '../../lib/websocket/wsManager';

interface HostShellProps {
  children: ReactNode;
  roomCode?: string;
  phase?: RoomPhase;
  connectionStatus?: WsConnectionStatus;
  headerActions?: ReactNode;
}

const PHASE_META: Record<RoomPhase, { label: string; tone: 'neutral' | 'primary' | 'success' | 'warning' | 'dark' }> = {
  lobby: { label: 'Lobby Open', tone: 'dark' },
  question: { label: 'Question Live', tone: 'primary' },
  reveal: { label: 'Answer Revealed', tone: 'warning' },
  finished: { label: 'Finished', tone: 'success' },
};

export function HostShell({
  children,
  roomCode,
  phase,
  connectionStatus,
  headerActions,
}: HostShellProps) {
  const phaseMeta = phase ? PHASE_META[phase] : null;

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <a
        href="#host-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-on-dark"
      >
        Skip to main content
      </a>

      <header className="parallax-stage-pattern border-b border-deep-border text-ink-on-dark">
        <div className="mx-auto flex w-full max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandMark compact />
            <span className="hidden h-6 w-px bg-deep-border sm:inline-block" aria-hidden="true" />
            <span className="hidden text-xs font-semibold tracking-[0.14em] text-lavender uppercase sm:inline">
              Host Control
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {phaseMeta && <StatusBadge tone={phaseMeta.tone}>{phaseMeta.label}</StatusBadge>}

            {roomCode && (
              <span
                aria-label={`Room code ${roomCode}`}
                className="tabular-nums rounded-md border border-deep-border bg-deep-elevated px-2.5 py-1 font-mono text-xs font-bold tracking-[0.08em] text-ink-on-dark"
              >
                #{roomCode}
              </span>
            )}

            {connectionStatus && connectionStatus !== 'idle' && (
              <span
                aria-label={`WebSocket ${connectionStatus}`}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                  connectionStatus === 'connected'
                    ? 'border-success-border/40 bg-success/15 text-success-soft'
                    : 'border-warning-border/50 bg-warning/20 text-warning-soft'
                }`}
              >
                {connectionStatus === 'connected' ? (
                  <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {connectionStatus === 'connected'
                    ? 'Live'
                    : connectionStatus === 'reconnecting'
                      ? 'Reconnecting'
                      : 'Connecting'}
                </span>
              </span>
            )}

            {headerActions}
          </div>
        </div>
      </header>

      <main
        id="host-main"
        className="animate-screen-in mx-auto flex w-full max-w-[1480px] flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8 lg:py-6"
      >
        {children}
      </main>
    </div>
  );
}
