import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';
import { acquireDatabaseLock, getDatabaseUrl, releaseDatabaseLock } from './database-config.js';

const { Client } = pg;
const migrationsDirectory = fileURLToPath(new URL('../migrations/', import.meta.url));
const { connectionString, databaseName } = getDatabaseUrl();
const client = new Client({ connectionString, application_name: 'recruitflow-db-migrate' });
let connected = false;
let lockHeld = false;

try {
  await client.connect();
  connected = true;
  await acquireDatabaseLock(client);
  lockHeld = true;

  await client.query('CREATE SCHEMA IF NOT EXISTS recruitflow_meta');
  await client.query(`
    CREATE TABLE IF NOT EXISTS recruitflow_meta.schema_migrations (
      name TEXT PRIMARY KEY,
      sha256 CHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const names = (await readdir(migrationsDirectory))
    .filter((name) => /^\d{3}_[a-z0-9_]+\.sql$/i.test(name))
    .sort((left, right) => left.localeCompare(right, 'en'));

  if (names.length === 0) {
    throw new Error(`No numbered SQL migrations found in ${migrationsDirectory}`);
  }

  for (const name of names) {
    const migrationPath = path.join(migrationsDirectory, name);
    const sql = await readFile(migrationPath, 'utf8');
    const sha256 = createHash('sha256').update(sql).digest('hex');
    const existing = await client.query(
      'SELECT sha256 FROM recruitflow_meta.schema_migrations WHERE name = $1',
      [name],
    );

    if (existing.rowCount > 0) {
      if (existing.rows[0].sha256.trim() !== sha256) {
        throw new Error(`Applied migration checksum changed: ${name}. Add a new forward migration instead.`);
      }
      console.log(`SKIP ${name} (already applied)`);
      continue;
    }

    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query(
        'INSERT INTO recruitflow_meta.schema_migrations (name, sha256) VALUES ($1, $2)',
        [name, sha256],
      );
      await client.query('COMMIT');
      console.log(`APPLIED ${name}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw new Error(`Migration failed and was rolled back: ${name}`, { cause: error });
    }
  }

  console.log(`Migration sequence complete for local database ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  if (error.cause) console.error(error.cause.message);
  process.exitCode = 1;
} finally {
  if (lockHeld) {
    try {
      await releaseDatabaseLock(client);
    } catch (error) {
      console.error(`Could not release migration lock: ${error.message}`);
      process.exitCode = 1;
    }
  }
  if (connected) await client.end();
}
