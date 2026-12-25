import 'dotenv/config';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createPool } from './shared/database/database.js';
import { logError, logInfo } from './shared/logger.js';

const SHUTDOWN_LIMIT_MS = 10_000;

async function start(): Promise<void> {
  const config = loadConfig(process.env);
  const pool = createPool(config.databaseUrl);
  // A wrong address or password should stop the start, not appear later as failed requests.
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    logError('database_unreachable', error);
    await pool.end();
    throw new Error('Cannot connect to the database with API_DATABASE_URL.');
  }
  const server = createApp({ pool, config }).listen(config.port, (error?: Error) => {
    if (error) {
      logError('server_start_failed', error, { port: config.port });
      process.exit(1);
    }
    logInfo('server_started', { port: config.port, environment: config.environment });
  });

  let stopping = false;
  const stop = (signal: string): void => {
    if (stopping) return;
    stopping = true;
    logInfo('server_stopping', { signal });
    setTimeout(() => process.exit(1), SHUTDOWN_LIMIT_MS).unref();
    // Finish running requests first, then close the database connections.
    server.close(() => void pool.end().then(() => logInfo('server_stopped')));
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

start().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
