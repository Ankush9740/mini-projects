import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, parallaxApi } from '../lib/api/client';
import { ParticipantWsManager, type WsConnectionStatus } from '../lib/websocket/wsManager';
import type {
  AnswerRevealSummary,
  FinalResultsView,
  LeaderboardEntry,
  ServerWsEvent,
  SessionStateView,
} from '../types/protocol';

export interface UseProjectorSessionResult {
  sessionState: SessionStateView | null;
  finalResults: FinalResultsView | null;
  revealInfo: AnswerRevealSummary | null;
  rankDeltas: Map<string, number>;
  connectionStatus: WsConnectionStatus;
  serverOffsetMs: number;
  loading: boolean;
  error: string | null;
  retryConnection: () => void;
}

function computeRankDeltas(
  previous: LeaderboardEntry[],
  next: LeaderboardEntry[],
): Map<string, number> {
  const prevRanks = new Map<string, number>();
  for (const entry of previous) {
    prevRanks.set(entry.participantId, entry.rank);
  }

  const deltas = new Map<string, number>();
  for (const entry of next) {
    const oldRank = prevRanks.get(entry.participantId);
    if (oldRank !== undefined) {
      // Positive delta means moved up (e.g., from #4 to #2 -> +2).
      deltas.set(entry.participantId, oldRank - entry.rank);
    }
  }
  return deltas;
}

/**
 * Read-only real-time session hook for Projector Mode.
 * Connects as an unauthenticated viewer: never stores, requests, or sends host or participant tokens.
 */
export function useProjectorSession(roomCode: string | undefined): UseProjectorSessionResult {
  const validRoomCode = roomCode && /^\d{6}$/.test(roomCode) ? roomCode : null;

  const [sessionState, setSessionState] = useState<SessionStateView | null>(null);
  const [finalResults, setFinalResults] = useState<FinalResultsView | null>(null);
  const [revealInfo, setRevealInfo] = useState<AnswerRevealSummary | null>(null);
  const [rankDeltas, setRankDeltas] = useState<Map<string, number>>(() => new Map());
  const [connectionStatus, setConnectionStatus] = useState<WsConnectionStatus>('idle');
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loading, setLoading] = useState(Boolean(validRoomCode));
  const [error, setError] = useState<string | null>(validRoomCode ? null : 'Invalid room code.');

  const wsRef = useRef<ParticipantWsManager | null>(null);
  const prevLeaderboardRef = useRef<LeaderboardEntry[]>([]);
  const resultsFetchAttemptedRef = useRef<string | null>(null);

  const applySnapshot = useCallback((snapshot: SessionStateView) => {
    setServerOffsetMs(snapshot.serverTime - Date.now());
    setSessionState(snapshot);
    prevLeaderboardRef.current = snapshot.leaderboard;

    if (snapshot.revealedAnswer) {
      setRevealInfo(snapshot.revealedAnswer);
    } else if (snapshot.phase === 'lobby' || snapshot.phase === 'question') {
      setRevealInfo(null);
    }
  }, []);

  const handleWsEvent = useCallback(
    (event: ServerWsEvent) => {
      switch (event.type) {
        case 'room:state':
          applySnapshot(event.payload);
          setLoading(false);
          setError(null);
          return;
        case 'pong':
          setServerOffsetMs(event.payload.serverTime - Date.now());
          return;
        case 'participant:joined':
          setSessionState((prev) => {
            if (!prev) return prev;
            const exists = prev.participants.some((p) => p.id === event.payload.participant.id);
            return {
              ...prev,
              participantCount: event.payload.participantCount,
              participants: exists
                ? prev.participants
                : [...prev.participants, event.payload.participant],
            };
          });
          return;
        case 'participant:connected':
        case 'participant:disconnected':
          setSessionState((prev) =>
            prev
              ? {
                  ...prev,
                  participantCount: event.payload.participants.length,
                  participants: event.payload.participants,
                }
              : prev,
          );
          return;
        case 'quiz:started':
          setSessionState((prev) =>
            prev ? { ...prev, startedAt: event.payload.startedAt } : prev,
          );
          return;
        case 'question:changed':
          setServerOffsetMs(event.payload.serverTime - Date.now());
          setRevealInfo(null);
          setSessionState((prev) =>
            prev
              ? {
                  ...prev,
                  phase: 'question',
                  currentQuestionIndex: event.payload.questionIndex,
                  activeQuestion: event.payload.question,
                  revealedAnswer: null,
                  questionStartedAt: event.payload.startedAt,
                  questionEndsAt: event.payload.endsAt,
                  answeredCount: 0,
                  participants: prev.participants.map((p) => ({
                    ...p,
                    answeredCurrentQuestion: false,
                  })),
                }
              : prev,
          );
          return;
        case 'timer:sync':
          setServerOffsetMs(event.payload.serverTime - Date.now());
          setSessionState((prev) =>
            prev && prev.currentQuestionIndex === event.payload.questionIndex
              ? { ...prev, questionEndsAt: event.payload.endsAt }
              : prev,
          );
          return;
        case 'answer:progress':
          setSessionState((prev) =>
            prev && prev.currentQuestionIndex === event.payload.questionIndex
              ? {
                  ...prev,
                  answeredCount: event.payload.answeredCount,
                  participantCount: event.payload.totalParticipants,
                }
              : prev,
          );
          return;
        case 'answer:reveal':
          setRevealInfo({
            questionIndex: event.payload.questionIndex,
            correctAnswer: event.payload.correctAnswer,
            answerCounts: event.payload.answerCounts,
            totalAnswered: event.payload.totalAnswered,
            totalParticipants: event.payload.totalParticipants,
            correctSubmissions: event.payload.correctSubmissions,
            pointsPerCorrectAnswer: event.payload.pointsPerCorrectAnswer,
          });
          setSessionState((prev) =>
            prev
              ? {
                  ...prev,
                  phase: 'reveal',
                  revealedAnswer: {
                    questionIndex: event.payload.questionIndex,
                    correctAnswer: event.payload.correctAnswer,
                    answerCounts: event.payload.answerCounts,
                    totalAnswered: event.payload.totalAnswered,
                    totalParticipants: event.payload.totalParticipants,
                    correctSubmissions: event.payload.correctSubmissions,
                    pointsPerCorrectAnswer: event.payload.pointsPerCorrectAnswer,
                  },
                }
              : prev,
          );
          return;
        case 'leaderboard:update': {
          const previous = prevLeaderboardRef.current;
          const next = event.payload.entries;
          if (previous.length > 0) {
            setRankDeltas(computeRankDeltas(previous, next));
          }
          prevLeaderboardRef.current = next;
          setSessionState((prev) => (prev ? { ...prev, leaderboard: next } : prev));
          return;
        }
        case 'quiz:finished':
          if (validRoomCode) {
            resultsFetchAttemptedRef.current = validRoomCode;
          }
          setFinalResults((prev) =>
            prev?.roomCode === event.payload.roomCode ? prev : event.payload.results,
          );
          setSessionState((prev) => {
            if (!prev) return prev;
            if (prev.phase === 'finished' && prev.finishedAt === event.payload.finishedAt) {
              return prev;
            }
            return {
              ...prev,
              phase: 'finished',
              finishedAt: event.payload.finishedAt,
              leaderboard: event.payload.leaderboard,
            };
          });
          return;
        case 'error':
          if (event.payload.code === 'ROOM_NOT_FOUND') {
            setError('This room no longer exists or has ended.');
          }
          return;
      }
    },
    [applySnapshot, validRoomCode],
  );

  useEffect(() => {
    if (!validRoomCode) {
      setSessionState(null);
      setFinalResults(null);
      setRevealInfo(null);
      setLoading(false);
      setError('Invalid room code.');
      return;
    }

    resultsFetchAttemptedRef.current = null;
    prevLeaderboardRef.current = [];
    setRankDeltas(new Map());
    setLoading(true);
    setError(null);

    const controller = new AbortController();

    parallaxApi
      .getRoomState(validRoomCode, undefined, controller.signal)
      .then((snapshot) => {
        applySnapshot(snapshot);
        setLoading(false);
        if (snapshot.phase === 'finished' && resultsFetchAttemptedRef.current !== validRoomCode) {
          resultsFetchAttemptedRef.current = validRoomCode;
          return parallaxApi
            .getResults(validRoomCode, controller.signal)
            .then((results) => setFinalResults(results))
            .catch(() => {});
        }
        return undefined;
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof ApiError && err.status === 404) {
          setError('No active session was found for this room code.');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to connect to the live session.');
        }
        setLoading(false);
      });

    // Read-only viewer socket — no tokens passed.
    const manager = new ParticipantWsManager({
      roomCode: validRoomCode,
      onEvent: handleWsEvent,
      onStatusChange: setConnectionStatus,
    });
    wsRef.current = manager;
    manager.connect();

    return () => {
      controller.abort();
      manager.destroy();
      wsRef.current = null;
    };
  }, [validRoomCode, applySnapshot, handleWsEvent]);

  // Ensure final results are fetched once when entering finished phase without WS payload.
  useEffect(() => {
    if (
      !validRoomCode ||
      sessionState?.phase !== 'finished' ||
      finalResults ||
      resultsFetchAttemptedRef.current === validRoomCode
    ) {
      return;
    }
    resultsFetchAttemptedRef.current = validRoomCode;
    const controller = new AbortController();
    parallaxApi
      .getResults(validRoomCode, controller.signal)
      .then((results) => setFinalResults(results))
      .catch(() => {});
    return () => controller.abort();
  }, [validRoomCode, sessionState?.phase, finalResults]);

  const retryConnection = useCallback(() => {
    wsRef.current?.retryNow();
  }, []);

  return {
    sessionState,
    finalResults,
    revealInfo,
    rankDeltas,
    connectionStatus,
    serverOffsetMs,
    loading,
    error,
    retryConnection,
  };
}
