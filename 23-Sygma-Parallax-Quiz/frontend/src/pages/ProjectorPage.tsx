import { useParams } from 'react-router-dom';
import { Loader2, MonitorOff } from 'lucide-react';
import { ProjectorLobbyView } from '../components/projector/ProjectorLobbyView';
import { ProjectorQuestionView } from '../components/projector/ProjectorQuestionView';
import { ProjectorResultsView } from '../components/projector/ProjectorResultsView';
import { ProjectorRevealView } from '../components/projector/ProjectorRevealView';
import { ProjectorShell } from '../components/projector/ProjectorShell';
import { useProjectorSession } from '../hooks/useProjectorSession';

export function ProjectorPage() {
  const { roomCode } = useParams<{ roomCode: string }>();

  const {
    sessionState,
    finalResults,
    revealInfo,
    rankDeltas,
    connectionStatus,
    serverOffsetMs,
    loading,
    error,
    retryConnection,
  } = useProjectorSession(roomCode);

  const phase = sessionState?.phase;

  return (
    <ProjectorShell
      roomCode={sessionState?.roomCode ?? roomCode}
      quizTitle={sessionState?.quiz.title}
      phase={phase}
      connectionStatus={connectionStatus}
      hideRoomCodeInHeader={phase === 'lobby'}
      onRetryConnection={retryConnection}
    >
      {loading && !sessionState && (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <Loader2 className="h-10 w-10 animate-spin text-lavender" aria-hidden="true" />
          <p className="mt-4 text-lg font-medium text-ink-on-dark-muted">
            Connecting to live stage session…
          </p>
        </div>
      )}

      {error && !loading && (
        <div
          role="alert"
          className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center text-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-danger-border/40 bg-danger/15 text-danger-soft">
            <MonitorOff className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-ink-on-dark">Session unavailable</h1>
          <p className="mt-2 text-base text-ink-on-dark-muted">{error}</p>
        </div>
      )}

      {sessionState && phase === 'lobby' && (
        <ProjectorLobbyView sessionState={sessionState} />
      )}

      {sessionState && phase === 'question' && (
        <ProjectorQuestionView
          sessionState={sessionState}
          serverOffsetMs={serverOffsetMs}
        />
      )}

      {sessionState && phase === 'reveal' && revealInfo && (
        <ProjectorRevealView
          sessionState={sessionState}
          revealInfo={revealInfo}
          rankDeltas={rankDeltas}
        />
      )}

      {sessionState && phase === 'finished' && (
        finalResults ? (
          <ProjectorResultsView
            results={finalResults}
            participants={sessionState.participants}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <Loader2 className="h-10 w-10 animate-spin text-lavender" aria-hidden="true" />
            <p className="mt-4 text-lg font-medium text-ink-on-dark-muted">
              Loading final results…
            </p>
          </div>
        )
      )}
    </ProjectorShell>
  );
}
