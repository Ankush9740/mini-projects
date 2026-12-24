export type RoomPhase = 'lobby' | 'question' | 'reveal' | 'finished';

export interface QuizSummary {
  id: string;
  version: 1;
  title: string;
  description: string;
  pointsPerCorrectAnswer: number;
  questionCount: number;
  totalTimeSeconds: number;
}

export interface PublicQuizQuestion {
  index: number;
  question: string;
  options: [string, string, string, string];
  timeLimit: number;
}

export interface PublicQuizDetail extends QuizSummary {
  questions: PublicQuizQuestion[];
}

export interface PublicParticipantView {
  id: string;
  displayName: string;
  characterId: string;
  connected: boolean;
  score: number;
  correctCount: number;
  answeredCurrentQuestion: boolean;
  joinedAt: number;
}

export interface LeaderboardEntry {
  rank: number;
  participantId: string;
  displayName: string;
  characterId: string;
  score: number;
  correctCount: number;
  totalCorrectResponseTimeMs: number;
  connected: boolean;
}

export interface AnswerRevealSummary {
  questionIndex: number;
  correctAnswer: number;
  answerCounts: [number, number, number, number];
  totalAnswered: number;
  totalParticipants: number;
  correctSubmissions: number;
  pointsPerCorrectAnswer: number;
}

export interface ParticipantQuestionResult {
  questionIndex: number;
  selectedOption: number | null;
  isCorrect: boolean;
  pointsAwarded: number;
  responseTimeMs: number | null;
}

export interface QuizQuestionResultBreakdown {
  index: number;
  question: string;
  options: [string, string, string, string];
  correctAnswer: number;
  timeLimit: number;
  answerCounts: [number, number, number, number];
  totalAnswered: number;
  correctSubmissions: number;
}

export interface FinalResultsView {
  roomCode: string;
  quizTitle: string;
  pointsPerCorrectAnswer: number;
  totalQuestions: number;
  totalParticipants: number;
  startedAt: number | null;
  finishedAt: number;
  leaderboard: LeaderboardEntry[];
  questions: QuizQuestionResultBreakdown[];
}

export interface ParticipantSelfView {
  id: string;
  displayName: string;
  characterId: string;
  score: number;
  correctCount: number;
  answeredCurrentQuestion: boolean;
  currentSubmission: {
    questionIndex: number;
    selectedOption: number;
    submittedAt: number;
    responseTimeMs: number;
  } | null;
  revealedResult: ParticipantQuestionResult | null;
}

export interface SessionStateView {
  roomCode: string;
  sessionId: string;
  phase: RoomPhase;
  quiz: {
    id: string;
    version: 1;
    title: string;
    description: string;
    pointsPerCorrectAnswer: number;
    totalQuestions: number;
  };
  currentQuestionIndex: number;
  serverTime: number;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  startedAt: number | null;
  finishedAt: number | null;
  hostConnected: boolean;
  maxParticipants: number;
  participantCount: number;
  answeredCount: number;
  participants: PublicParticipantView[];
  activeQuestion: PublicQuizQuestion | null;
  revealedAnswer: AnswerRevealSummary | null;
  leaderboard: LeaderboardEntry[];
  role: 'viewer' | 'participant' | 'host';
  self?: ParticipantSelfView;
}

export interface JoinRoomResponse {
  roomCode: string;
  participantId: string;
  participantToken: string;
  participant: PublicParticipantView;
  state: SessionStateView;
}

export interface SubmitAnswerResponse {
  roomCode: string;
  questionIndex: number;
  selectedOption: number;
  accepted: true;
  submittedAt: number;
  responseTimeMs: number;
}

export interface CreateRoomResponse {
  roomCode: string;
  sessionId: string;
  hostToken: string;
  state: SessionStateView;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export type ClientWsMessage =
  | {
      type: 'session:join';
      payload:
        | {
            roomCode: string;
          }
        | {
            roomCode: string;
            participantToken: string;
          }
        | {
            roomCode: string;
            hostToken: string;
          };
    }
  | {
      type: 'host:start';
    }
  | {
      type: 'host:reveal';
    }
  | {
      type: 'host:next';
    }
  | {
      type: 'host:finish';
    }
  | {
      type: 'answer:submit';
      payload: {
        questionIndex: number;
        selectedOption: number;
      };
    }
  | {
      type: 'ping';
    };

export type ServerWsEvent =
  | { type: 'error'; payload: { code: string; message: string } }
  | { type: 'pong'; payload: { serverTime: number } }
  | { type: 'room:state'; payload: SessionStateView }
  | {
      type: 'participant:joined';
      payload: {
        roomCode: string;
        participant: PublicParticipantView;
        participantCount: number;
      };
    }
  | {
      type: 'participant:connected';
      payload: {
        roomCode: string;
        participantId: string;
        connected: true;
        participants: PublicParticipantView[];
      };
    }
  | {
      type: 'participant:disconnected';
      payload: {
        roomCode: string;
        participantId: string;
        connected: false;
        participants: PublicParticipantView[];
      };
    }
  | {
      type: 'quiz:started';
      payload: {
        roomCode: string;
        startedAt: number;
        totalQuestions: number;
      };
    }
  | {
      type: 'question:changed';
      payload: {
        roomCode: string;
        questionIndex: number;
        totalQuestions: number;
        question: PublicQuizQuestion;
        serverTime: number;
        startedAt: number;
        endsAt: number;
        timeLimit: number;
      };
    }
  | {
      type: 'timer:sync';
      payload: {
        roomCode: string;
        questionIndex: number;
        serverTime: number;
        endsAt: number;
        remainingMs: number;
      };
    }
  | {
      type: 'answer:ack';
      payload: SubmitAnswerResponse;
    }
  | {
      type: 'answer:progress';
      payload: {
        roomCode: string;
        questionIndex: number;
        participantId: string;
        answeredCount: number;
        totalParticipants: number;
      };
    }
  | {
      type: 'answer:reveal';
      payload: AnswerRevealSummary & {
        roomCode: string;
        yourResult?: ParticipantQuestionResult;
      };
    }
  | {
      type: 'leaderboard:update';
      payload: {
        roomCode: string;
        questionIndex: number;
        entries: LeaderboardEntry[];
      };
    }
  | {
      type: 'quiz:finished';
      payload: {
        roomCode: string;
        finishedAt: number;
        leaderboard: LeaderboardEntry[];
        results: FinalResultsView;
      };
    };

export interface StoredParticipantSession {
  roomCode: string;
  participantId: string;
  participantToken: string;
  displayName: string;
  characterId: string;
}

export interface StoredHostSession {
  roomCode: string;
  sessionId: string;
  hostToken: string;
  quizId: string;
}
