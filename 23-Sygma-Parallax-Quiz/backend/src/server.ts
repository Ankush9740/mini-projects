import { buildApp } from './app.js';
import { env } from './config/env.js';
import { closeDatabasePool } from './database/client.js';

async function start() {
  const { app, engine, repository } = await buildApp();

  if (repository.enabled) {
    try {
      const recovered = await engine.recoverActiveSessions();
      app.log.info({ recovered }, 'Recovered active sessions from PostgreSQL');
    } catch (error) {
      app.log.error(
        { err: error },
        'Failed to recover active sessions from PostgreSQL; continuing without recovery',
      );
    }
  }

  const shutdown = async (signal: NodeJS.Signals) => {
    app.log.info({ signal }, 'Shutting down server');
    try {
      await app.close();
      await closeDatabasePool();
      process.exit(0);
    } catch (error) {
      app.log.error({ err: error }, 'Error during shutdown');
      process.exit(1);
    }
  };

  process.once('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.once('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  try {
    await app.listen({ host: env.HOST, port: env.PORT });
  } catch (error) {
    app.log.error({ err: error }, 'Failed to start server');
    process.exit(1);
  }
}

void start();
