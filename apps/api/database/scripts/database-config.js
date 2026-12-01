import 'dotenv/config';

export function getDatabaseUrl() {
  const value = process.env.DATABASE_URL;
  if (!value) {
    throw new Error('DATABASE_URL is required.');
  }

  const url = new URL(value);
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ''));
  const isLoopback = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname.toLowerCase());

  if (!isLoopback) {
    throw new Error('RF-DB-001 database commands are restricted to a local PostgreSQL host.');
  }
  if (process.env.NODE_ENV === 'production' || /(^|[_-])(prod|production)([_-]|$)/i.test(databaseName)) {
    throw new Error('RF-DB-001 database commands refuse production mode or production-named databases.');
  }

  return { connectionString: value, databaseName };
}

export async function acquireDatabaseLock(client) {
  await client.query('SELECT pg_advisory_lock(1869970796, 1)');
}

export async function releaseDatabaseLock(client) {
  await client.query('SELECT pg_advisory_unlock(1869970796, 1)');
}
