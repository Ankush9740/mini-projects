import type {
  AnswerRevealSummary,
  ApiErrorPayload,
  CreateRoomResponse,
  FinalResultsView,
  JoinRoomResponse,
  LeaderboardEntry,
  PublicQuizDetail,
  QuizSummary,
  SessionStateView,
  SubmitAnswerResponse,
} from '../../types/protocol';
import { API_BASE_URL } from './config';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
  signal?: AbortSignal,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the quiz server. Check your connection and try again.',
    );
  }

  let payload: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    const errBody = payload as ApiErrorPayload | null;
    const code = errBody?.error?.code ?? `HTTP_${response.status}`;
    const message = errBody?.error?.message ?? 'Something went wrong while contacting the server.';
    throw new ApiError(response.status, code, message, errBody?.error?.details);
  }

  return payload as T;
}

export const parallaxApi = {
  getQuizzes(signal?: AbortSignal) {
    return requestJson<{ quizzes: QuizSummary[]; invalidFiles: Array<{ file: string; reason: string }> }>(
      '/api/quizzes',
      { method: 'GET' },
      signal,
    );
  },

  getQuiz(quizId: string, signal?: AbortSignal) {
    return requestJson<PublicQuizDetail>(`/api/quizzes/${encodeURIComponent(quizId)}`, { method: 'GET' }, signal);
  },

  getRoomState(roomCode: string, participantToken?: string, signal?: AbortSignal) {
    const headers: Record<string, string> = {};
    if (participantToken) {
      headers['x-participant-token'] = participantToken;
    }
    return requestJson<SessionStateView>(
      `/api/rooms/${encodeURIComponent(roomCode)}`,
      { method: 'GET', headers },
      signal,
    );
  },

  joinRoom(
    roomCode: string,
    body: { displayName: string; characterId: string },
    signal?: AbortSignal,
  ) {
    return requestJson<JoinRoomResponse>(
      `/api/rooms/${encodeURIComponent(roomCode)}/join`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      signal,
    );
  },

  submitAnswer(
    roomCode: string,
    participantToken: string,
    body: { questionIndex: number; selectedOption: number },
    signal?: AbortSignal,
  ) {
    return requestJson<SubmitAnswerResponse>(
      `/api/rooms/${encodeURIComponent(roomCode)}/answers`,
      {
        method: 'POST',
        headers: {
          'x-participant-token': participantToken,
        },
        body: JSON.stringify(body),
      },
      signal,
    );
  },

  getLeaderboard(roomCode: string, signal?: AbortSignal) {
    return requestJson<{ roomCode: string; entries: LeaderboardEntry[] }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/leaderboard`,
      { method: 'GET' },
      signal,
    );
  },

  getResults(roomCode: string, signal?: AbortSignal) {
    return requestJson<FinalResultsView>(
      `/api/rooms/${encodeURIComponent(roomCode)}/results`,
      { method: 'GET' },
      signal,
    );
  },

  createRoom(quizId: string, signal?: AbortSignal) {
    return requestJson<CreateRoomResponse>(
      '/api/rooms',
      {
        method: 'POST',
        body: JSON.stringify({ quizId }),
      },
      signal,
    );
  },

  getHostRoomState(roomCode: string, hostToken: string, signal?: AbortSignal) {
    return requestJson<SessionStateView>(
      `/api/rooms/${encodeURIComponent(roomCode)}`,
      {
        method: 'GET',
        headers: { 'x-host-token': hostToken },
      },
      signal,
    );
  },

  startRoom(roomCode: string, hostToken: string, signal?: AbortSignal) {
    return requestJson<SessionStateView>(
      `/api/rooms/${encodeURIComponent(roomCode)}/start`,
      {
        method: 'POST',
        headers: { 'x-host-token': hostToken },
      },
      signal,
    );
  },

  revealRoom(roomCode: string, hostToken: string, signal?: AbortSignal) {
    return requestJson<AnswerRevealSummary>(
      `/api/rooms/${encodeURIComponent(roomCode)}/reveal`,
      {
        method: 'POST',
        headers: { 'x-host-token': hostToken },
      },
      signal,
    );
  },

  nextQuestion(roomCode: string, hostToken: string, signal?: AbortSignal) {
    return requestJson<SessionStateView>(
      `/api/rooms/${encodeURIComponent(roomCode)}/next`,
      {
        method: 'POST',
        headers: { 'x-host-token': hostToken },
      },
      signal,
    );
  },

  finishRoom(roomCode: string, hostToken: string, signal?: AbortSignal) {
    return requestJson<FinalResultsView>(
      `/api/rooms/${encodeURIComponent(roomCode)}/finish`,
      {
        method: 'POST',
        headers: { 'x-host-token': hostToken },
      },
      signal,
    );
  },
};
