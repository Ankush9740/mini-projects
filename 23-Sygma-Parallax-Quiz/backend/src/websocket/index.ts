import type { FastifyInstance } from 'fastify';
import websocket from '@fastify/websocket';
import type { QuizEngine } from '../services/quizEngine.js';
import { WsGateway, type WsQueryParams } from './wsGateway.js';

export async function registerWebSocket(
  app: FastifyInstance,
  engine?: QuizEngine,
): Promise<WsGateway | null> {
  await app.register(websocket, {
    options: {
      maxPayload: 64 * 1024,
    },
  });

  if (!engine) {
    return null;
  }

  const gateway = new WsGateway(engine);

  app.get<{ Querystring: WsQueryParams }>('/ws', { websocket: true }, (socket, request) => {
    gateway.handleConnection(socket, request.query);
  });

  app.addHook('onClose', async () => {
    gateway.destroy();
  });

  return gateway;
}
