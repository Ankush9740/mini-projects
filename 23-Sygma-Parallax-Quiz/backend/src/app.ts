import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { env } from './config/env.js';
import { createSessionRepository, type SessionRepository } from './database/sessionRepository.js';
import { healthRoutes } from './routes/health.js';
import { quizzesRoutes } from './routes/quizzes.js';
import { roomsRoutes } from './routes/rooms.js';
import { isAppError } from './services/errors.js';
import { QuizEngine } from './services/quizEngine.js';
import { QuizLoader } from './services/quizLoader.js';
import { registerWebSocket } from './websocket/index.js';

export interface BuildAppOptions {
  quizLoader?: QuizLoader;
  repository?: SessionRepository;
  maxParticipants?: number;
  timerSyncIntervalMs?: number;
  logger?: boolean;
  now?: () => number;
}

export interface BuiltApp {
  app: FastifyInstance;
  engine: QuizEngine;
  quizLoader: QuizLoader;
  repository: SessionRepository;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<BuiltApp> {
  const app = Fastify({
    logger: options.logger ?? env.NODE_ENV !== 'test',
  });

  const quizLoader = options.quizLoader ?? new QuizLoader();
  const repository = options.repository ?? createSessionRepository();

  const engine = new QuizEngine({
    quizLoader,
    repository,
    maxParticipants: options.maxParticipants,
    timerSyncIntervalMs: options.timerSyncIntervalMs,
    now: options.now,
    onPersistenceError: (error, operation) => {
      app.log.error({ err: error, operation }, 'Database persistence error');
    },
  });

  app.setErrorHandler((error, _request, reply) => {
    if (isAppError(error)) {
      return reply.code(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      });
    }

    const fastifyError = error as { statusCode?: number; code?: string; message?: string };
    if (fastifyError.statusCode && fastifyError.statusCode >= 400 && fastifyError.statusCode < 500) {
      return reply.code(fastifyError.statusCode).send({
        error: {
          code: fastifyError.code ?? 'BAD_REQUEST',
          message: fastifyError.message ?? 'Invalid request',
        },
      });
    }

    app.log.error({ err: error }, 'Unhandled request error');
    return reply.code(500).send({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      },
    });
  });

  app.addHook('onClose', async () => {
    engine.destroy();
  });

  await app.register(cors, {
    origin: env.corsOrigins.length > 0 ? env.corsOrigins : false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  await registerWebSocket(app, engine);
  await app.register(healthRoutes);
  await app.register(quizzesRoutes, { quizLoader });
  await app.register(roomsRoutes, { engine });

  return { app, engine, quizLoader, repository };
}
