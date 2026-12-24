import type { FastifyPluginAsync } from 'fastify';
import { isDatabaseConfigured } from '../database/client.js';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', async () => {
    return {
      status: 'ok',
      service: 'parallax-backend',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      database: isDatabaseConfigured() ? 'configured' : 'unconfigured',
    };
  });
};
