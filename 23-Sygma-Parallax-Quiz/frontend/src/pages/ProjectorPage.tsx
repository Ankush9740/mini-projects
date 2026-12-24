import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { MonitorOff } from 'lucide-react';
import { ProjectorLobbyView } from '../components/projector/ProjectorLobbyView';
import { ProjectorQuestionView } from '../components/projector/ProjectorQuestionView';
import { ProjectorResultsView } from '../components/projector/ProjectorResultsView';
import { ProjectorRevealView } from '../components/projector/ProjectorRevealView';
import { ProjectorShell } from '../components/projector/ProjectorShell';
import { PageErrorCard, PageLoadingCard } from '../components/ui/PageStateCard';
import { useProjectorSession } from '../hooks/useProjectorSession';

export function ProjectorPage() {
  const { roomCode } = useParams<{ roomCode: string }>();

  useEffect(() => {
    document.title = roomCode ? `Projector #${roomCode} — PARALLAX` : 'Projector — PARALLAX';
  }, [roomCode]);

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
        <PageLoadingCard tone="dark" message="Connecting to live stage session…" />
      )}

      {error && !loading && (
        <PageErrorCard
          tone="dark"
          title="Session unavailable"
          message={error}
          icon={<MonitorOff className="h-8 w-8" aria-hidden="true" />}
        />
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
          <PageLoadingCard tone="dark" message="Loading final results…" />
        )
      )}
    </ProjectorShell>
  );
}
