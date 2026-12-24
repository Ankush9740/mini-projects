import type { WebSocket } from '@fastify/websocket';
import { AppError, isAppError } from '../services/errors.js';
import type { EngineEvent, QuizEngine } from '../services/quizEngine.js';
import { roomCodeSchema } from '../types/session.js';
import { clientWsMessageSchema, type ServerWsEvent } from '../types/websocket.js';

interface ConnectionContext {
  socket: WebSocket;
  roomCode: string | null;
  role: 'viewer' | 'participant' | 'host' | null;
  participantId: string | null;
  participantToken: string | null;
  hostToken: string | null;
}

export interface WsQueryParams {
  roomCode?: string;
  participantToken?: string;
  hostToken?: string;
}

export class WsGateway {
  private readonly engine: QuizEngine;
  private readonly roomConnections = new Map<string, Set<ConnectionContext>>();
  private readonly participantSockets = new Map<string, ConnectionContext>();
  private readonly hostSockets = new Map<string, ConnectionContext>();
  private readonly unsubscribeEngine: () => void;

  constructor(engine: QuizEngine) {
    this.engine = engine;
    this.unsubscribeEngine = this.engine.onEvent((event) => {
      this.handleEngineEvent(event);
    });
  }

  public destroy(): void {
    this.unsubscribeEngine();
    for (const sockets of this.roomConnections.values()) {
      for (const ctx of sockets) {
        if (ctx.socket.readyState === ctx.socket.OPEN) {
          ctx.socket.close(1001, 'Server shutting down');
        }
      }
    }
    this.roomConnections.clear();
    this.participantSockets.clear();
    this.hostSockets.clear();
  }

  public handleConnection(socket: WebSocket, query: WsQueryParams): void {
    const ctx: ConnectionContext = {
      socket,
      roomCode: null,
      role: null,
      participantId: null,
      participantToken: null,
      hostToken: null,
    };

    socket.on('message', (rawData: Buffer | ArrayBuffer | Buffer[]) => {
      this.handleIncomingMessage(ctx, rawData);
    });

    socket.on('close', () => {
      this.detachConnection(ctx);
    });

    socket.on('error', () => {
      this.detachConnection(ctx);
    });

    // Optional query-string join for simple clients.
    if (query.roomCode) {
      const codeResult = roomCodeSchema.safeParse(query.roomCode);
      if (!codeResult.success) {
        this.sendError(ctx.socket, 'INVALID_ROOM_CODE', 'Room code must be a 6-digit number');
        return;
      }
      this.joinSession(ctx, {
        roomCode: codeResult.data,
        participantToken: query.participantToken?.trim() || undefined,
        hostToken: query.hostToken?.trim() || undefined,
      });
    }
  }

  private handleIncomingMessage(
    ctx: ConnectionContext,
    rawData: Buffer | ArrayBuffer | Buffer[],
  ): void {
    let text: string;
    if (Buffer.isBuffer(rawData)) {
      text = rawData.toString('utf8');
    } else if (Array.isArray(rawData)) {
      text = Buffer.concat(rawData).toString('utf8');
    } else {
      text = Buffer.from(rawData).toString('utf8');
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(text);
    } catch {
      this.sendError(ctx.socket, 'INVALID_JSON', 'WebSocket message must be valid JSON');
      return;
    }

    const messageResult = clientWsMessageSchema.safeParse(parsedJson);
    if (!messageResult.success) {
      const message = messageResult.error.issues
        .map((issue) => `${issue.path.join('.') || 'message'}: ${issue.message}`)
        .join('; ');
      this.sendError(ctx.socket, 'INVALID_MESSAGE', message);
      return;
    }

    const message = messageResult.data;

    try {
      switch (message.type) {
        case 'ping': {
          this.send(ctx.socket, { type: 'pong', payload: { serverTime: Date.now() } });
          return;
        }
        case 'session:join': {
          this.joinSession(ctx, message.payload);
          return;
        }
        case 'host:start': {
          this.requireHostContext(ctx);
          this.engine.startQuiz(ctx.roomCode!, ctx.hostToken!);
          return;
        }
        case 'host:reveal': {
          this.requireHostContext(ctx);
          this.engine.revealCurrentQuestion(ctx.roomCode!, ctx.hostToken!);
          return;
        }
        case 'host:next': {
          this.requireHostContext(ctx);
          this.engine.nextQuestion(ctx.roomCode!, ctx.hostToken!);
          return;
        }
        case 'host:finish': {
          this.requireHostContext(ctx);
          this.engine.finishQuiz(ctx.roomCode!, ctx.hostToken!);
          return;
        }
        case 'answer:submit': {
          if (!ctx.roomCode || ctx.role !== 'participant' || !ctx.participantToken) {
            this.sendError(ctx.socket, 'UNAUTHORIZED', 'Join the room as a participant before submitting answers');
            return;
          }
          const ack = this.engine.submitAnswer(ctx.roomCode, ctx.participantToken, message.payload);
          this.send(ctx.socket, {
            type: 'answer:ack',
            payload: ack,
          });
          return;
        }
      }
    } catch (error) {
      if (isAppError(error)) {
        this.sendError(ctx.socket, error.code, error.message);
        return;
      }
      this.sendError(ctx.socket, 'INTERNAL_ERROR', 'Unexpected server error');
    }
  }

  private joinSession(
    ctx: ConnectionContext,
    payload: { roomCode: string; participantToken?: string; hostToken?: string },
  ): void {
    try {
      // Authenticate against engine before detaching any existing context.
      if (payload.hostToken && payload.participantToken) {
        this.sendError(ctx.socket, 'INVALID_AUTH', 'Provide either hostToken or participantToken, not both');
        return;
      }

      let role: 'viewer' | 'participant' | 'host' = 'viewer';
      let participantId: string | null = null;

      if (payload.hostToken) {
        this.engine.verifyHostToken(payload.roomCode, payload.hostToken);
        role = 'host';
      } else if (payload.participantToken) {
        const verified = this.engine.verifyParticipantToken(payload.roomCode, payload.participantToken);
        role = 'participant';
        participantId = verified.participant.id;
      }

      // Detach previous attachment if switching rooms or re-authenticating on same socket.
      this.detachConnection(ctx);

      ctx.roomCode = payload.roomCode;
      ctx.role = role;
      ctx.participantId = participantId;
      ctx.participantToken = role === 'participant' ? (payload.participantToken ?? null) : null;
      ctx.hostToken = role === 'host' ? (payload.hostToken ?? null) : null;

      let roomSet = this.roomConnections.get(payload.roomCode);
      if (!roomSet) {
        roomSet = new Set();
        this.roomConnections.set(payload.roomCode, roomSet);
      }

      if (role === 'participant' && participantId) {
        const key = `${payload.roomCode}:${participantId}`;
        const existing = this.participantSockets.get(key);
        if (existing && existing !== ctx) {
          roomSet.delete(existing);
          existing.roomCode = null;
          existing.role = null;
          existing.participantId = null;
          existing.participantToken = null;
          if (existing.socket.readyState === existing.socket.OPEN) {
            existing.socket.close(4000, 'Replaced by new connection');
          }
        }
        this.participantSockets.set(key, ctx);
        roomSet.add(ctx);
        this.engine.setParticipantConnected(payload.roomCode, participantId, true);
      } else if (role === 'host') {
        const existingHost = this.hostSockets.get(payload.roomCode);
        if (existingHost && existingHost !== ctx) {
          roomSet.delete(existingHost);
          existingHost.roomCode = null;
          existingHost.role = null;
          existingHost.hostToken = null;
          if (existingHost.socket.readyState === existingHost.socket.OPEN) {
            existingHost.socket.close(4000, 'Replaced by new host connection');
          }
        }
        this.hostSockets.set(payload.roomCode, ctx);
        roomSet.add(ctx);
        this.engine.setHostConnected(payload.roomCode, true);
      } else {
        roomSet.add(ctx);
      }

      const state = this.engine.getSessionState(payload.roomCode, {
        hostToken: ctx.hostToken ?? undefined,
        participantToken: ctx.participantToken ?? undefined,
      });
      this.send(ctx.socket, { type: 'room:state', payload: state });
    } catch (error) {
      if (isAppError(error)) {
        this.sendError(ctx.socket, error.code, error.message);
        return;
      }
      this.sendError(ctx.socket, 'INTERNAL_ERROR', 'Unable to join room');
    }
  }

  private detachConnection(ctx: ConnectionContext): void {
    const roomCode = ctx.roomCode;
    if (!roomCode) {
      return;
    }

    const roomSet = this.roomConnections.get(roomCode);
    if (roomSet) {
      roomSet.delete(ctx);
      if (roomSet.size === 0) {
        this.roomConnections.delete(roomCode);
      }
    }

    if (ctx.role === 'participant' && ctx.participantId) {
      const key = `${roomCode}:${ctx.participantId}`;
      if (this.participantSockets.get(key) === ctx) {
        this.participantSockets.delete(key);
        this.engine.setParticipantConnected(roomCode, ctx.participantId, false);
      }
    } else if (ctx.role === 'host') {
      if (this.hostSockets.get(roomCode) === ctx) {
        this.hostSockets.delete(roomCode);
        this.engine.setHostConnected(roomCode, false);
      }
    }

    ctx.roomCode = null;
    ctx.role = null;
    ctx.participantId = null;
    ctx.participantToken = null;
    ctx.hostToken = null;
  }

  private requireHostContext(ctx: ConnectionContext): void {
    if (!ctx.roomCode || ctx.role !== 'host' || !ctx.hostToken) {
      throw new AppError(403, 'UNAUTHORIZED', 'Host control token is required');
    }
  }

  private handleEngineEvent(event: EngineEvent): void {
    const roomSet = this.roomConnections.get(event.roomCode);
    if (!roomSet || roomSet.size === 0) {
      return;
    }

    switch (event.type) {
      case 'participant:joined':
        this.broadcast(roomSet, {
          type: 'participant:joined',
          payload: {
            roomCode: event.roomCode,
            participant: event.participant,
            participantCount: event.participantCount,
          },
        });
        return;
      case 'participant:connected':
        this.broadcast(roomSet, {
          type: 'participant:connected',
          payload: {
            roomCode: event.roomCode,
            participantId: event.participantId,
            connected: true,
            participants: event.participants,
          },
        });
        return;
      case 'participant:disconnected':
        this.broadcast(roomSet, {
          type: 'participant:disconnected',
          payload: {
            roomCode: event.roomCode,
            participantId: event.participantId,
            connected: false,
            participants: event.participants,
          },
        });
        return;
      case 'quiz:started':
        this.broadcast(roomSet, {
          type: 'quiz:started',
          payload: {
            roomCode: event.roomCode,
            startedAt: event.startedAt,
            totalQuestions: event.totalQuestions,
          },
        });
        return;
      case 'question:changed':
        this.broadcast(roomSet, {
          type: 'question:changed',
          payload: {
            roomCode: event.roomCode,
            questionIndex: event.questionIndex,
            totalQuestions: event.totalQuestions,
            question: event.question,
            serverTime: event.serverTime,
            startedAt: event.startedAt,
            endsAt: event.endsAt,
            timeLimit: event.timeLimit,
          },
        });
        return;
      case 'timer:sync':
        this.broadcast(roomSet, {
          type: 'timer:sync',
          payload: {
            roomCode: event.roomCode,
            questionIndex: event.questionIndex,
            serverTime: event.serverTime,
            endsAt: event.endsAt,
            remainingMs: event.remainingMs,
          },
        });
        return;
      case 'answer:progress':
        this.broadcast(roomSet, {
          type: 'answer:progress',
          payload: {
            roomCode: event.roomCode,
            questionIndex: event.questionIndex,
            participantId: event.participantId,
            answeredCount: event.answeredCount,
            totalParticipants: event.totalParticipants,
          },
        });
        return;
      case 'answer:reveal':
        for (const ctx of roomSet) {
          const yourResult =
            ctx.role === 'participant' && ctx.participantId
              ? event.participantResults.get(ctx.participantId)
              : undefined;
          this.send(ctx.socket, {
            type: 'answer:reveal',
            payload: {
              roomCode: event.roomCode,
              ...event.summary,
              ...(yourResult ? { yourResult } : {}),
            },
          });
        }
        return;
      case 'leaderboard:update':
        this.broadcast(roomSet, {
          type: 'leaderboard:update',
          payload: {
            roomCode: event.roomCode,
            questionIndex: event.questionIndex,
            entries: event.entries,
          },
        });
        return;
      case 'quiz:finished':
        this.broadcast(roomSet, {
          type: 'quiz:finished',
          payload: {
            roomCode: event.roomCode,
            finishedAt: event.finishedAt,
            leaderboard: event.leaderboard,
            results: event.results,
          },
        });
        return;
    }
  }

  private broadcast(roomSet: Set<ConnectionContext>, event: ServerWsEvent): void {
    const serialized = JSON.stringify(event);
    for (const ctx of roomSet) {
      if (ctx.socket.readyState === ctx.socket.OPEN) {
        ctx.socket.send(serialized);
      }
    }
  }

  private send(socket: WebSocket, event: ServerWsEvent): void {
    if (socket.readyState === socket.OPEN) {
      socket.send(JSON.stringify(event));
    }
  }

  private sendError(socket: WebSocket, code: string, message: string): void {
    this.send(socket, {
      type: 'error',
      payload: { code, message },
    });
  }
}
