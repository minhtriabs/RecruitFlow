import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { acquireDatabaseLock, getDatabaseUrl, releaseDatabaseLock } from './database-config.js';

const { Client } = pg;
// Global seeds, in order. 002 is a per-organization template used by the API, so it is not run here.
const seedPaths = ['001_permissions_and_role_permissions.sql', '003_plans.sql'].map((name) =>
  fileURLToPath(new URL(`../seeds/${name}`, import.meta.url)),
);
const { connectionString, databaseName } = getDatabaseUrl();
const client = new Client({ connectionString, application_name: 'recruitflow-db-seed' });
let connected = false;
let lockHeld = false;

try {
  await client.connect();
  connected = true;
  await acquireDatabaseLock(client);
  lockHeld = true;

  const migrations = await client.query(
    'SELECT count(*)::int AS count FROM recruitflow_meta.schema_migrations WHERE name ~ $1',
    ['^00[0-7]_'],
  );
  if (migrations.rows[0].count !== 8) {
    throw new Error('Apply migrations 000-007 before running the global seed.');
  }

  const sqls = await Promise.all(seedPaths.map((path) => readFile(path, 'utf8')));
  await client.query('BEGIN');
  try {
    for (const sql of sqls) await client.query(sql);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw new Error('Global seed failed and was rolled back.', { cause: error });
  }

  console.log(`Applied repeatable global seeds (permissions, plans) to local database ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  if (error.cause) console.error(error.cause.message);
  process.exitCode = 1;
} finally {
  if (lockHeld) {
    try {
      await releaseDatabaseLock(client);
    } catch (error) {
      console.error(`Could not release database lock: ${error.message}`);
      process.exitCode = 1;
    }
  }
  if (connected) await client.end();
}
