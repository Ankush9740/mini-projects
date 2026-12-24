import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, parallaxApi } from '../lib/api/client';
import { clearParticipantSession, getParticipantSession } from '../lib/storage';
import { ParticipantWsManager, type WsConnectionStatus } from '../lib/websocket/wsManager';
import type {
  AnswerRevealSummary,
  FinalResultsView,
  ParticipantQuestionResult,
  ServerWsEvent,
  SessionStateView,
  StoredParticipantSession,
} from '../types/protocol';

export interface ActiveSubmissionState {
  questionIndex: number;
  selectedOption: number;
  status: 'pending' | 'accepted';
  responseTimeMs?: number;
}

export interface UseParticipantSessionResult {
  storedSession: StoredParticipantSession | null;
  sessionState: SessionStateView | null;
  finalResults: FinalResultsView | null;
  revealInfo: (AnswerRevealSummary & { yourResult?: ParticipantQuestionResult }) | null;
  submission: ActiveSubmissionState | null;
  connectionStatus: WsConnectionStatus;
  serverOffsetMs: number;
  loading: boolean;
  error: string | null;
  actionError: string | null;
  missingSession: boolean;
  submitAnswer: (selectedOption: number) => Promise<void>;
  retryConnection: () => void;
  clearActionError: () => void;
}

export function useParticipantSession(roomCode: string | undefined): UseParticipantSessionResult {
  const validRoomCode = roomCode && /^\d{6}$/.test(roomCode) ? roomCode : null;

  const [storedSession, setStoredSession] = useState<StoredParticipantSession | null>(() =>
    validRoomCode ? getParticipantSession(validRoomCode) : null,
  );
  const [sessionState, setSessionState] = useState<SessionStateView | null>(null);
  const [finalResults, setFinalResults] = useState<FinalResultsView | null>(null);
  const [revealInfo, setRevealInfo] = useState<
    (AnswerRevealSummary & { yourResult?: ParticipantQuestionResult }) | null
  >(null);
  const [submission, setSubmission] = useState<ActiveSubmissionState | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<WsConnectionStatus>('idle');
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [missingSession, setMissingSession] = useState(false);

  const wsRef = useRef<ParticipantWsManager | null>(null);
  const submittingRef = useRef(false);
  const prevRoomCodeRef = useRef<string | null>(validRoomCode);
  const participantIdRef = useRef<string | null>(storedSession?.participantId ?? null);
  const resultsFetchAttemptedRef = useRef<string | null>(null);

  useEffect(() => {
    participantIdRef.current = storedSession?.participantId ?? null;
  }, [storedSession?.participantId]);

  // Sync storedSession only when the roomCode route parameter actually changes.
  useEffect(() => {
    if (prevRoomCodeRef.current === validRoomCode) {
      if (!validRoomCode) {
        setMissingSession(true);
        setLoading(false);
        setError('Invalid room code.');
      } else if (!storedSession) {
        setMissingSession(true);
        setLoading(false);
      }
      return;
    }

    prevRoomCodeRef.current = validRoomCode;
    resultsFetchAttemptedRef.current = null;

    if (!validRoomCode) {
      setStoredSession(null);
      setMissingSession(true);
      setLoading(false);
      setError('Invalid room code.');
      return;
    }

    const found = getParticipantSession(validRoomCode);
    setStoredSession(found);
    setMissingSession(!found);
    setSessionState(null);
    setFinalResults(null);
    setRevealInfo(null);
    setSubmission(null);
    setError(null);
    setActionError(null);
  }, [validRoomCode, storedSession]);

  const applyServerSnapshot = useCallback((snapshot: SessionStateView) => {
    setServerOffsetMs(snapshot.serverTime - Date.now());
    setSessionState(snapshot);

    if (snapshot.revealedAnswer) {
      setRevealInfo({
        ...snapshot.revealedAnswer,
        ...(snapshot.self?.revealedResult ? { yourResult: snapshot.self.revealedResult } : {}),
      });
    } else if (snapshot.phase === 'question' || snapshot.phase === 'lobby') {
      setRevealInfo(null);
    }

    if (snapshot.self?.currentSubmission) {
      setSubmission({
        questionIndex: snapshot.self.currentSubmission.questionIndex,
        selectedOption: snapshot.self.currentSubmission.selectedOption,
        status: 'accepted',
        responseTimeMs: snapshot.self.currentSubmission.responseTimeMs,
      });
    } else if (snapshot.phase === 'question') {
      setSubmission((prev) =>
        prev && prev.questionIndex === snapshot.currentQuestionIndex ? prev : null,
      );
    } else {
      setSubmission(null);
    }
  }, []);

  const handleWsEvent = useCallback(
    (event: ServerWsEvent) => {
      switch (event.type) {
        case 'room:state':
          applyServerSnapshot(event.payload);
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
            prev
              ? {
                  ...prev,
                  startedAt: event.payload.startedAt,
                }
              : prev,
          );
          return;
        case 'question:changed':
          setServerOffsetMs(event.payload.serverTime - Date.now());
          setRevealInfo(null);
          setSubmission(null);
          setActionError(null);
          submittingRef.current = false;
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
        case 'answer:ack':
          submittingRef.current = false;
          setActionError(null);
          setSubmission({
            questionIndex: event.payload.questionIndex,
            selectedOption: event.payload.selectedOption,
            status: 'accepted',
            responseTimeMs: event.payload.responseTimeMs,
          });
          return;
        case 'answer:reveal':
          submittingRef.current = false;
          setRevealInfo(event.payload);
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
            const currentId = participantIdRef.current;
            const selfEntry = currentId
              ? event.payload.entries.find((e) => e.participantId === currentId)
              : undefined;
            return {
              ...prev,
              leaderboard: event.payload.entries,
              self:
                prev.self && selfEntry
                  ? {
                      ...prev.self,
                      score: selfEntry.score,
                      correctCount: selfEntry.correctCount,
                    }
                  : prev.self,
            };
          });
          return;
        case 'quiz:finished':
          if (validRoomCode) {
            resultsFetchAttemptedRef.current = validRoomCode;
          }
          setFinalResults((prev) => (prev?.roomCode === event.payload.roomCode ? prev : event.payload.results));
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
          submittingRef.current = false;
          if (event.payload.code === 'INVALID_PARTICIPANT_TOKEN' && validRoomCode) {
            clearParticipantSession(validRoomCode);
            setMissingSession(true);
            setStoredSession(null);
            setError('Your session token is no longer valid. Please rejoin the room.');
            return;
          }
          if (event.payload.code === 'ALREADY_ANSWERED') {
            setSubmission((prev) => (prev ? { ...prev, status: 'accepted' } : prev));
            setActionError('Your answer has already been recorded.');
            return;
          }
          if (event.payload.code === 'TIME_EXPIRED') {
            setSubmission((prev) => (prev && prev.status === 'pending' ? null : prev));
            setActionError('Time ran out before your answer reached the server.');
            return;
          }
          setActionError(event.payload.message);
          return;
      }
    },
    [applyServerSnapshot, validRoomCode],
  );

  // Initial REST snapshot + WebSocket lifecycle
  useEffect(() => {
    if (!validRoomCode || !storedSession) {
      return;
    }

    const abortController = new AbortController();
    setLoading(true);
    setError(null);

    parallaxApi
      .getRoomState(validRoomCode, storedSession.participantToken, abortController.signal)
      .then((snapshot) => {
        applyServerSnapshot(snapshot);
        setLoading(false);
        if (snapshot.phase === 'finished' && resultsFetchAttemptedRef.current !== validRoomCode) {
          resultsFetchAttemptedRef.current = validRoomCode;
          return parallaxApi
            .getResults(validRoomCode, abortController.signal)
            .then((results) => setFinalResults(results))
            .catch(() => {});
        }
        return undefined;
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof ApiError && err.status === 403) {
          clearParticipantSession(validRoomCode);
          setStoredSession(null);
          setMissingSession(true);
          setError('Your session expired or the server restarted. Please rejoin the room.');
        } else if (err instanceof ApiError && err.status === 404) {
          setError('This room no longer exists. Check the code or ask the host for a new room.');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load room state.');
        }
        setLoading(false);
      });

    const manager = new ParticipantWsManager({
      roomCode: validRoomCode,
      participantToken: storedSession.participantToken,
      onEvent: handleWsEvent,
      onStatusChange: setConnectionStatus,
    });
    wsRef.current = manager;
    manager.connect();

    return () => {
      abortController.abort();
      manager.destroy();
      wsRef.current = null;
    };
  }, [validRoomCode, storedSession, applyServerSnapshot, handleWsEvent]);

  // Also ensure finalResults are loaded when entering finished phase without WS payload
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

  const submitAnswer = useCallback(
    async (selectedOption: number) => {
      if (!validRoomCode || !storedSession || !sessionState) return;
      if (sessionState.phase !== 'question') return;
      if (submittingRef.current) return;
      if (submission && submission.questionIndex === sessionState.currentQuestionIndex) return;

      const questionIndex = sessionState.currentQuestionIndex;
      submittingRef.current = true;
      setActionError(null);
      setSubmission({
        questionIndex,
        selectedOption,
        status: 'pending',
      });

      // Prefer live WebSocket, fall back cleanly to REST if socket is momentarily unavailable
      const sentViaWs = wsRef.current?.send({
        type: 'answer:submit',
        payload: { questionIndex, selectedOption },
      });

      if (sentViaWs) {
        return;
      }

      try {
        const ack = await parallaxApi.submitAnswer(validRoomCode, storedSession.participantToken, {
          questionIndex,
          selectedOption,
        });
        setSubmission({
          questionIndex: ack.questionIndex,
          selectedOption: ack.selectedOption,
          status: 'accepted',
          responseTimeMs: ack.responseTimeMs,
        });
      } catch (err: unknown) {
        if (err instanceof ApiError && err.code === 'ALREADY_ANSWERED') {
          setSubmission((prev) => (prev ? { ...prev, status: 'accepted' } : prev));
        } else {
          setSubmission(null);
          setActionError(
            err instanceof Error ? err.message : 'Could not submit your answer. Try again.',
          );
        }
      } finally {
        submittingRef.current = false;
      }
    },
    [validRoomCode, storedSession, sessionState, submission],
  );

  const retryConnection = useCallback(() => {
    wsRef.current?.retryNow();
  }, []);

  const clearActionError = useCallback(() => {
    setActionError(null);
  }, []);

  return {
    storedSession,
    sessionState,
    finalResults,
    revealInfo,
    submission,
    connectionStatus,
    serverOffsetMs,
    loading,
    error,
    actionError,
    missingSession,
    submitAnswer,
    retryConnection,
    clearActionError,
  };
}
