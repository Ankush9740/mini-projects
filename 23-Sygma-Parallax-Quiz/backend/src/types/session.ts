import { z } from 'zod';
import type { PublicQuizQuestion, QuizDefinition } from './quiz.js';

export type RoomPhase = 'lobby' | 'question' | 'reveal' | 'finished';

export const roomCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Room code must be a 6-digit number');

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Display name is required')
  .max(40, 'Display name must be at most 40 characters');

export const characterIdSchema = z
  .string()
  .trim()
  .min(1, 'Character identifier is required')
  .max(40, 'Character identifier must be at most 40 characters')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Character identifier must contain only letters, numbers, hyphens, and underscores');

export const selectedOptionSchema = z
  .number()
  .int('selectedOption must be an integer')
  .min(0, 'selectedOption must be between 0 and 3')
  .max(3, 'selectedOption must be between 0 and 3');

export const createRoomBodySchema = z
  .object({
    quizId: z.string().trim().min(1, 'quizId is required'),
  })
  .strict();

export const joinRoomBodySchema = z
  .object({
    displayName: displayNameSchema,
    characterId: characterIdSchema,
  })
  .strict();

export const submitAnswerBodySchema = z
  .object({
    questionIndex: z.number().int().min(0),
    selectedOption: selectedOptionSchema,
  })
  .strict();

export interface SubmittedAnswerRecord {
  questionIndex: number;
  selectedOption: number;
  isCorrect: boolean;
  pointsAwarded: number;
  responseTimeMs: number;
  submittedAt: number;
}

export interface ParticipantRecord {
  id: string;
  tokenHash: string;
  displayName: string;
  characterId: string;
  connected: boolean;
  score: number;
  correctCount: number;
  totalCorrectResponseTimeMs: number;
  joinedAt: number;
  lastSeenAt: number;
  answers: Map<number, SubmittedAnswerRecord>;
}

export interface SessionRecord {
  id: string;
  roomCode: string;
  quizId: string;
  quizSnapshotId: string;
  quiz: QuizDefinition;
  hostTokenHash: string;
  hostConnected: boolean;
  phase: RoomPhase;
  currentQuestionIndex: number;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  startedAt: number | null;
  finishedAt: number | null;
  maxParticipants: number;
  createdAt: number;
  updatedAt: number;
  revealedQuestions: Set<number>;
  participants: Map<string, ParticipantRecord>;
  participantsByTokenHash: Map<string, string>;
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
  self?: {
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
  };
}
