import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';
import { acquireDatabaseLock, getDatabaseUrl, releaseDatabaseLock } from './database-config.js';
import { planMigrations } from './migration-plan.js';

const { Client } = pg;
const RUNNER_LOCK_TIMEOUT = '60s';
const TABLE_LOCK_TIMEOUT = '10s';
const LOCK_NOT_AVAILABLE = '55P03';
const migrationsDirectory = fileURLToPath(new URL('../migrations/', import.meta.url));

// "npm run db:migrate --check" (without the extra "--") reaches the script only as an environment variable.
const args = process.argv.slice(2).filter((arg) => arg !== '--');
const checkOnly = args.includes('--check') || process.env.npm_config_check === 'true';
const unknownArgs = args.filter((arg) => arg !== '--check');
if (unknownArgs.length > 0) {
  console.error(`Unknown option: ${unknownArgs.join(' ')}. The only option is --check. Nothing was run.`);
  process.exit(1);
}

async function readMigrationFiles() {
  const names = (await readdir(migrationsDirectory)).filter((name) => /\.sql$/i.test(name));
  if (names.length === 0) throw new Error(`No SQL migrations found in ${migrationsDirectory}`);
  return Promise.all(names.map(async (name) => ({
    name,
    content: await readFile(path.join(migrationsDirectory, name), 'utf8'),
  })));
}

async function readLedger(client) {
  const table = await client.query("SELECT to_regclass('recruitflow_meta.schema_migrations') AS ledger");
  if (table.rows[0].ledger === null) return [];
  return (await client.query('SELECT name, sha256 FROM recruitflow_meta.schema_migrations')).rows;
}

async function lockRunner(client) {
  await client.query(`SET lock_timeout = '${RUNNER_LOCK_TIMEOUT}'`);
  try {
    await acquireDatabaseLock(client);
  } catch (error) {
    if (error.code !== LOCK_NOT_AVAILABLE) throw error;
    throw new Error(`Another migration or seed is still running after ${RUNNER_LOCK_TIMEOUT}. Nothing was run.`);
  }
  await client.query(`SET lock_timeout = '${TABLE_LOCK_TIMEOUT}'`);
}

async function applyMigration(client, { name, sql, sha256 }) {
  await client.query('BEGIN');
  try {
    await client.query(sql);
    await client.query(
      'INSERT INTO recruitflow_meta.schema_migrations (name, sha256) VALUES ($1, $2)',
      [name, sha256],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    const hint = error.code === LOCK_NOT_AVAILABLE
      ? ` A table stayed locked by another session for ${TABLE_LOCK_TIMEOUT}; close it and run again.`
      : '';
    throw new Error(`Migration failed and was rolled back: ${name}.${hint}`, { cause: error });
  }
}

const { connectionString, databaseName } = getDatabaseUrl();
const client = new Client({
  connectionString,
  application_name: 'recruitflow-db-migrate',
  ...(checkOnly && { options: '-c default_transaction_read_only=on' }),
});
let connected = false;
let lockHeld = false;

try {
  await client.connect();
  connected = true;
  if (checkOnly) {
    console.log(`Check only: database ${databaseName} will not be changed.`);
  } else {
    await lockRunner(client);
    lockHeld = true;
  }

  const plan = planMigrations(await readMigrationFiles(), await readLedger(client));
  for (const name of plan.applied) console.log(`SKIP ${name} (already applied)`);

  if (plan.errors.length > 0) {
    for (const { name, message } of plan.errors) console.error(`ERROR ${name}: ${message}`);
    throw new Error(`${plan.errors.length} problem(s) found in database ${databaseName}. Nothing was run.`);
  }

  if (checkOnly) {
    for (const { name } of plan.pending) console.log(`PENDING ${name}`);
    console.log(`Check passed: ${plan.applied.length} applied, ${plan.pending.length} pending.`);
  } else {
    if (plan.pending.length > 0) {
      await client.query('CREATE SCHEMA IF NOT EXISTS recruitflow_meta');
      await client.query(`
        CREATE TABLE IF NOT EXISTS recruitflow_meta.schema_migrations (
          name TEXT PRIMARY KEY,
          sha256 CHAR(64) NOT NULL,
          applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);
    }
    for (const migration of plan.pending) {
      await applyMigration(client, migration);
      console.log(`APPLIED ${migration.name}`);
    }
    console.log(`Migration sequence complete for local database ${databaseName}.`);
  }
} catch (error) {
  console.error(error.message || error.code);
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
