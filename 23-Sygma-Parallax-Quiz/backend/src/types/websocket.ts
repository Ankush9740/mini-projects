import { z } from 'zod';
import { roomCodeSchema, selectedOptionSchema } from './session.js';
import type { PublicQuizQuestion } from './quiz.js';
import type {
  AnswerRevealSummary,
  FinalResultsView,
  LeaderboardEntry,
  ParticipantQuestionResult,
  PublicParticipantView,
  SessionStateView,
} from './session.js';

export const clientWsMessageSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('session:join'),
      payload: z
        .object({
          roomCode: roomCodeSchema,
          participantToken: z.string().trim().min(1).optional(),
          hostToken: z.string().trim().min(1).optional(),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('host:start'),
      payload: z.object({}).strict().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('host:reveal'),
      payload: z.object({}).strict().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('host:next'),
      payload: z.object({}).strict().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('host:finish'),
      payload: z.object({}).strict().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('answer:submit'),
      payload: z
        .object({
          questionIndex: z.number().int().min(0),
          selectedOption: selectedOptionSchema,
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      type: z.literal('ping'),
      payload: z.object({}).strict().optional(),
    })
    .strict(),
]);

export type ClientWsMessage = z.infer<typeof clientWsMessageSchema>;

export type ServerWsEvent =
  | {
      type: 'error';
      payload: {
        code: string;
        message: string;
      };
    }
  | {
      type: 'pong';
      payload: {
        serverTime: number;
      };
    }
  | {
      type: 'room:state';
      payload: SessionStateView;
    }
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
      payload: {
        roomCode: string;
        questionIndex: number;
        selectedOption: number;
        accepted: true;
        submittedAt: number;
        responseTimeMs: number;
      };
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
