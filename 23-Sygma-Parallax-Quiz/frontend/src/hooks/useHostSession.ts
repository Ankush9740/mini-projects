import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, parallaxApi } from '../lib/api/client';
import { clearHostSession, getHostSession } from '../lib/storage';
import { ParticipantWsManager, type WsConnectionStatus } from '../lib/websocket/wsManager';
import type {
  AnswerRevealSummary,
  FinalResultsView,
  ServerWsEvent,
  SessionStateView,
  StoredHostSession,
} from '../types/protocol';

export type HostActionType = 'start' | 'reveal' | 'next' | 'finish';

export interface UseHostSessionResult {
  hostSession: StoredHostSession | null;
  sessionState: SessionStateView | null;
  finalResults: FinalResultsView | null;
  revealInfo: AnswerRevealSummary | null;
  connectionStatus: WsConnectionStatus;
  serverOffsetMs: number;
  loading: boolean;
  error: string | null;
  actionError: string | null;
  actionSuccess: string | null;
  pendingAction: HostActionType | null;
  missingSession: boolean;
  startQuiz: () => Promise<void>;
  revealAnswer: () => Promise<void>;
  nextQuestion: () => Promise<void>;
  finishQuiz: () => Promise<void>;
  retryConnection: () => void;
  clearFeedback: () => void;
}

export function useHostSession(roomCode: string | undefined): UseHostSessionResult {
  const validRoomCode = roomCode && /^\d{6}$/.test(roomCode) ? roomCode : null;

  const [hostSession, setHostSession] = useState<StoredHostSession | null>(() =>
    validRoomCode ? getHostSession(validRoomCode) : null,
  );
  const [sessionState, setSessionState] = useState<SessionStateView | null>(null);
  const [finalResults, setFinalResults] = useState<FinalResultsView | null>(null);
  const [revealInfo, setRevealInfo] = useState<AnswerRevealSummary | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<WsConnectionStatus>('idle');
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<HostActionType | null>(null);
  const [missingSession, setMissingSession] = useState(false);

  const wsRef = useRef<ParticipantWsManager | null>(null);
  const prevRoomCodeRef = useRef<string | null>(validRoomCode);
  const actionInFlightRef = useRef(false);
  const resultsFetchAttemptedRef = useRef<string | null>(null);

  // Sync hostSession only when route param actually changes.
  useEffect(() => {
    if (prevRoomCodeRef.current === validRoomCode) {
      if (!validRoomCode) {
        setMissingSession(true);
        setLoading(false);
        setError('Invalid room code.');
      } else if (!hostSession) {
        setMissingSession(true);
        setLoading(false);
      }
      return;
    }

    prevRoomCodeRef.current = validRoomCode;
    resultsFetchAttemptedRef.current = null;
    actionInFlightRef.current = false;

    if (!validRoomCode) {
      setHostSession(null);
      setMissingSession(true);
      setLoading(false);
      setError('Invalid room code.');
      return;
    }

    const found = getHostSession(validRoomCode);
    setHostSession(found);
    setMissingSession(!found);
    setSessionState(null);
    setFinalResults(null);
    setRevealInfo(null);
    setError(null);
    setActionError(null);
    setActionSuccess(null);
    setPendingAction(null);
  }, [validRoomCode, hostSession]);

  const applySnapshot = useCallback((snapshot: SessionStateView) => {
    setServerOffsetMs(snapshot.serverTime - Date.now());
    setSessionState(snapshot);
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
          setActionError(null);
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
          setSessionState((prev) => {
            if (!prev || prev.currentQuestionIndex !== event.payload.questionIndex) {
              return prev;
            }
            return {
              ...prev,
              answeredCount: event.payload.answeredCount,
              participantCount: event.payload.totalParticipants,
              participants: prev.participants.map((p) =>
                p.id === event.payload.participantId
                  ? { ...p, answeredCurrentQuestion: true }
                  : p,
              ),
            };
          });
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
        case 'leaderboard:update':
          setSessionState((prev) => {
            if (!prev) return prev;
            const entryById = new Map(event.payload.entries.map((e) => [e.participantId, e]));
            return {
              ...prev,
              leaderboard: event.payload.entries,
              participants: prev.participants.map((p) => {
                const updated = entryById.get(p.id);
                return updated
                  ? { ...p, score: updated.score, correctCount: updated.correctCount }
                  : p;
              }),
            };
          });
          return;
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
          if (event.payload.code === 'INVALID_HOST_TOKEN' && validRoomCode) {
            clearHostSession(validRoomCode);
            setHostSession(null);
            setMissingSession(true);
            setError('Your host control session expired. Create a new room from Quiz Setup.');
            return;
          }
          setActionError(event.payload.message);
          return;
      }
    },
    [applySnapshot, validRoomCode],
  );

  // Initial REST snapshot + WebSocket lifecycle
  useEffect(() => {
    if (!validRoomCode || !hostSession) return;

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    parallaxApi
      .getHostRoomState(validRoomCode, hostSession.hostToken, controller.signal)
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
        if (err instanceof ApiError && err.status === 403) {
          clearHostSession(validRoomCode);
          setHostSession(null);
          setMissingSession(true);
          setError('Host access denied or session expired. Start a new session from Quiz Setup.');
        } else if (err instanceof ApiError && err.status === 404) {
          clearHostSession(validRoomCode);
          setHostSession(null);
          setMissingSession(true);
          setError('This room no longer exists (the server may have restarted).');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load host session.');
        }
        setLoading(false);
      });

    const manager = new ParticipantWsManager({
      roomCode: validRoomCode,
      hostToken: hostSession.hostToken,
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
  }, [validRoomCode, hostSession, applySnapshot, handleWsEvent]);

  // Ensure finalResults loaded when entering finished phase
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

  const runHostAction = useCallback(
    async (
      action: HostActionType,
      successMessage: string,
      execute: (roomCode: string, hostToken: string) => Promise<void>,
    ) => {
      if (!validRoomCode || !hostSession || actionInFlightRef.current) return;
      actionInFlightRef.current = true;
      setPendingAction(action);
      setActionError(null);
      setActionSuccess(null);

      try {
        await execute(validRoomCode, hostSession.hostToken);
        setActionSuccess(successMessage);
      } catch (err: unknown) {
        setActionError(
          err instanceof Error ? err.message : 'Action failed. Check connection and try again.',
        );
      } finally {
        actionInFlightRef.current = false;
        setPendingAction(null);
      }
    },
    [validRoomCode, hostSession],
  );

  const startQuiz = useCallback(
    () =>
      runHostAction('start', 'Quiz started.', async (code, token) => {
        const snapshot = await parallaxApi.startRoom(code, token);
        applySnapshot(snapshot);
      }),
    [runHostAction, applySnapshot],
  );

  const revealAnswer = useCallback(
    () =>
      runHostAction('reveal', 'Answer revealed to participants.', async (code, token) => {
        const summary = await parallaxApi.revealRoom(code, token);
        setRevealInfo(summary);
        setSessionState((prev) =>
          prev ? { ...prev, phase: 'reveal', revealedAnswer: summary } : prev,
        );
      }),
    [runHostAction],
  );

  const nextQuestion = useCallback(
    () =>
      runHostAction('next', 'Moved forward.', async (code, token) => {
        const snapshot = await parallaxApi.nextQuestion(code, token);
        applySnapshot(snapshot);
      }),
    [runHostAction, applySnapshot],
  );

  const finishQuiz = useCallback(
    () =>
      runHostAction('finish', 'Quiz finished and rankings finalized.', async (code, token) => {
        const results = await parallaxApi.finishRoom(code, token);
        resultsFetchAttemptedRef.current = code;
        setFinalResults(results);
        setSessionState((prev) =>
          prev
            ? {
                ...prev,
                phase: 'finished',
                finishedAt: results.finishedAt,
                leaderboard: results.leaderboard,
              }
            : prev,
        );
      }),
    [runHostAction],
  );

  const retryConnection = useCallback(() => {
    wsRef.current?.retryNow();
  }, []);

  const clearFeedback = useCallback(() => {
    setActionError(null);
    setActionSuccess(null);
  }, []);

  return {
    hostSession,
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
  };
}
