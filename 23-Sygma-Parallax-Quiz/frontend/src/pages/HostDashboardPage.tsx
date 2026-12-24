import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { HostLiveView } from '../components/host/HostLiveView';
import { HostLobbyView } from '../components/host/HostLobbyView';
import { HostResultsView } from '../components/host/HostResultsView';
import { HostShell } from '../components/host/HostShell';
import { Button } from '../components/ui/Button';
import { ConnectionBanner } from '../components/ui/ConnectionBanner';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
import { useHostSession } from '../hooks/useHostSession';

export function HostDashboardPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();

  const {
    sessionState,
    finalResults,
    revealInfo,
    connectionStatus,
    serverOffsetMs,
    loading,
    error,
    actionError,
    actionSuccess,
    pendingAction,
    missingSession,
    startQuiz,
    revealAnswer,
    nextQuestion,
    finishQuiz,
    retryConnection,
    clearFeedback,
  } = useHostSession(roomCode);

  useEffect(() => {
    document.title = roomCode ? `Host #${roomCode} — PARALLAX` : 'Host Control — PARALLAX';
  }, [roomCode]);

  const openProjector = () => {
    if (!roomCode) return;
    window.open(`/projector/${roomCode}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <HostShell
      roomCode={sessionState?.roomCode ?? roomCode}
      phase={sessionState?.phase}
      connectionStatus={connectionStatus}
    >
      <div className="space-y-5 pb-8">
        <ConnectionBanner status={connectionStatus} onRetry={retryConnection} />

        {actionError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={clearFeedback}
              aria-label="Dismiss error"
              className="cursor-pointer rounded p-1 hover:bg-danger/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {actionSuccess && !actionError && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-lg border border-success-border bg-success-soft px-4 py-2.5 text-sm font-medium text-success"
          >
            <span>{actionSuccess}</span>
            <button
              type="button"
              onClick={clearFeedback}
              aria-label="Dismiss notice"
              className="cursor-pointer rounded p-1 hover:bg-success/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {loading && !sessionState && <PageLoadingCard message="Loading host session…" />}

        {(error || missingSession) && !loading && (
          <PageErrorCard
            title="Host session unavailable"
            message={error ?? 'No active host control session found for this room in this browser tab.'}
            action={<Button onClick={() => navigate('/host')}>Back to quiz setup</Button>}
          />
        )}

        {sessionState && sessionState.phase === 'lobby' && (
          <HostLobbyView
            sessionState={sessionState}
            pendingAction={pendingAction}
            onStartQuiz={() => void startQuiz()}
            onOpenProjector={openProjector}
          />
        )}

        {sessionState &&
          (sessionState.phase === 'question' || sessionState.phase === 'reveal') && (
            <HostLiveView
              sessionState={sessionState}
              revealInfo={revealInfo}
              serverOffsetMs={serverOffsetMs}
              pendingAction={pendingAction}
              onReveal={() => void revealAnswer()}
              onNext={() => void nextQuestion()}
              onFinish={() => void finishQuiz()}
              onOpenProjector={openProjector}
            />
          )}

        {sessionState && sessionState.phase === 'finished' && (
          finalResults ? (
            <HostResultsView
              results={finalResults}
              onCreateNewRoom={() => navigate('/host')}
              onOpenProjector={openProjector}
            />
          ) : (
            <PageLoadingCard message="Loading final session results…" />
          )
        )}
      </div>
    </HostShell>
  );
}
