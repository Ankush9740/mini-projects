import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { QuizEngine } from '../services/quizEngine.js';
import { AppError } from '../services/errors.js';
import {
  createRoomBodySchema,
  joinRoomBodySchema,
  roomCodeSchema,
  submitAnswerBodySchema,
} from '../types/session.js';

export interface RoomsRouteOptions {
  engine: QuizEngine;
}

function parseRoomCode(rawRoomCode: string): string {
  const result = roomCodeSchema.safeParse(rawRoomCode);
  if (!result.success) {
    throw new AppError(400, 'INVALID_ROOM_CODE', 'Room code must be a 6-digit number');
  }
  return result.data;
}

function getHeaderToken(request: FastifyRequest, headerName: string): string | undefined {
  const value = request.headers[headerName];
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function parseBody<T>(schema: { safeParse: (data: unknown) => { success: true; data: T } | { success: false; error: { issues: Array<{ path: PropertyKey[]; message: string }> } } }, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      path: issue.path.map(String).join('.'),
      message: issue.message,
    }));
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid request body', details);
  }
  return result.data;
}

export const roomsRoutes: FastifyPluginAsync<RoomsRouteOptions> = async (app, options) => {
  const { engine } = options;

  app.post('/api/rooms', async (request, reply) => {
    const body = parseBody(createRoomBodySchema, request.body);
    const created = await engine.createRoom(body.quizId);
    return reply.code(201).send(created);
  });

  app.post<{ Params: { roomCode: string } }>('/api/rooms/:roomCode/join', async (request, reply) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    const body = parseBody(joinRoomBodySchema, request.body);
    const joined = engine.joinRoom(roomCode, body);
    return reply.code(201).send(joined);
  });

  app.get<{ Params: { roomCode: string } }>('/api/rooms/:roomCode', async (request) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    const hostToken = getHeaderToken(request, 'x-host-token');
    const participantToken = getHeaderToken(request, 'x-participant-token');
    return engine.getSessionState(roomCode, { hostToken, participantToken });
  });

  app.post<{ Params: { roomCode: string } }>('/api/rooms/:roomCode/start', async (request) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    const hostToken = getHeaderToken(request, 'x-host-token');
    return engine.startQuiz(roomCode, hostToken);
  });

  app.post<{ Params: { roomCode: string } }>('/api/rooms/:roomCode/reveal', async (request) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    const hostToken = getHeaderToken(request, 'x-host-token');
    return engine.revealCurrentQuestion(roomCode, hostToken);
  });

  app.post<{ Params: { roomCode: string } }>('/api/rooms/:roomCode/next', async (request) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    const hostToken = getHeaderToken(request, 'x-host-token');
    return engine.nextQuestion(roomCode, hostToken);
  });

  app.post<{ Params: { roomCode: string } }>('/api/rooms/:roomCode/finish', async (request) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    const hostToken = getHeaderToken(request, 'x-host-token');
    return engine.finishQuiz(roomCode, hostToken);
  });

  app.post<{ Params: { roomCode: string } }>('/api/rooms/:roomCode/answers', async (request, reply) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    const participantToken = getHeaderToken(request, 'x-participant-token');
    const body = parseBody(submitAnswerBodySchema, request.body);
    const acknowledgement = engine.submitAnswer(roomCode, participantToken, body);
    return reply.code(201).send(acknowledgement);
  });

  app.get<{ Params: { roomCode: string } }>('/api/rooms/:roomCode/leaderboard', async (request) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    return {
      roomCode,
      entries: engine.getLeaderboard(roomCode),
    };
  });

  app.get<{ Params: { roomCode: string } }>('/api/rooms/:roomCode/results', async (request) => {
    const roomCode = parseRoomCode(request.params.roomCode);
    return engine.getFinalResults(roomCode);
  });
};
