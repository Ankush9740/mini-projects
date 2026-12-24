import { RefreshCw, WifiOff } from 'lucide-react';
import type { WsConnectionStatus } from '../../lib/websocket/wsManager';

interface ConnectionBannerProps {
  status: WsConnectionStatus;
  onRetry?: () => void;
}

export function ConnectionBanner({ status, onRetry }: ConnectionBannerProps) {
  if (status === 'connected' || status === 'idle' || status === 'connecting') {
    return null;
  }

  const isReconnecting = status === 'reconnecting';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
        isReconnecting
          ? 'border-warning-border bg-warning-soft text-warning'
          : 'border-danger-border bg-danger-soft text-danger'
      }`}
    >
      <div className="flex items-center gap-2.5 font-medium">
        {isReconnecting ? (
          <RefreshCw className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>
          {isReconnecting
            ? 'Connection interrupted — reconnecting to the live session…'
            : 'Disconnected from the live session (opened in another tab or lost connection).'}
        </span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="cursor-pointer rounded-md border border-current/25 bg-card/70 px-3 py-1 text-xs font-semibold hover:bg-card"
        >
          Retry now
        </button>
      )}
    </div>
  );
}
