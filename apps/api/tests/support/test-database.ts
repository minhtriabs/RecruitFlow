// A disposable database for one test run (WF-07): created, migrated, seeded and granted here, dropped at the end.
// Never the Owner's databases. Credentials come from the environment and are never printed.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { TEST_ENV_FILE } from './env.js';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const PROTECTED_DATABASES = new Set(['recruitment_saas', 'recruitment_saas_test']);
const NAME_PATTERN = /^rf_api_[0-9a-f]{8}_test$/;

const scriptsDir = new URL('../../database/scripts/', import.meta.url);
const grantsFile = new URL('../../database/grants/runtime_role.sql', import.meta.url);

export interface TestDatabase {
  name: string;
  /** recruitflow_migrator on the test database: fixtures and direct writes (WF-08). */
  migrator: pg.Pool;
  /** Connection string of the restricted API role on the test database. */
  appUrl: string;
  drop(): Promise<void>;
}

function localUrl(variable: string): URL {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is required for the API tests (see apps/api/tests/README.md).`);
  const url = new URL(value);
  if (!LOCAL_HOSTS.has(url.hostname.toLowerCase())) throw new Error(`${variable} must point to a local PostgreSQL host.`);
  return url;
}

function onDatabase(url: URL, database: string): string {
  const copy = new URL(url);
  copy.pathname = `/${database}`;
  return copy.toString();
}

function assertDisposable(name: string): void {
  if (!NAME_PATTERN.test(name) || PROTECTED_DATABASES.has(name)) throw new Error(`Refusing to use database ${name}.`);
}

/**
 * F-02: the three URLs must reach one PostgreSQL server, so that the database migrated and used by the tests is the
 * one the cleanup drops. Port and server start time identify the server; both are readable by any role.
 */
async function assertSameServer(...urls: string[]): Promise<void> {
  const identities = await Promise.all(urls.map(async (url) => {
    const client = new pg.Client({ connectionString: url, application_name: 'recruitflow-api-tests' });
    await client.connect();
    try {
      const result = await client.query<{ id: string }>(
        `SELECT inet_server_port()::text || '@' || pg_postmaster_start_time()::text AS id`,
      );
      return result.rows[0]!.id;
    } finally {
      await client.end();
    }
  }));
  if (new Set(identities).size !== 1) {
    throw new Error('TEST_ADMIN_DATABASE_URL, DATABASE_URL and API_DATABASE_URL must point to the same PostgreSQL server.');
  }
}

function runScript(script: string, databaseUrl: string): void {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(script, scriptsDir))], {
    // DOTENV_CONFIG_PATH keeps the scripts away from apps/api/.env as well (F-01).
    env: { ...process.env, DATABASE_URL: databaseUrl, DOTENV_CONFIG_PATH: TEST_ENV_FILE },
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(`${script} failed: ${result.stderr || result.stdout}`);
}

export async function createTestDatabase(): Promise<TestDatabase> {
  if (process.env.NODE_ENV === 'production') throw new Error('API tests never run with NODE_ENV=production.');
  const adminUrl = localUrl('TEST_ADMIN_DATABASE_URL');
  const migratorUrl = localUrl('DATABASE_URL');
  const runtimeUrl = localUrl('API_DATABASE_URL');
  const name = `rf_api_${randomBytes(4).toString('hex')}_test`;
  assertDisposable(name);

  const admin = new pg.Client({ connectionString: adminUrl.toString(), application_name: 'recruitflow-api-tests' });
  await admin.connect();
  try {
    const owner = admin.escapeIdentifier(decodeURIComponent(migratorUrl.username));
    await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(name)} OWNER ${owner}`);
  } finally {
    await admin.end();
  }

  const migratorOnTest = onDatabase(migratorUrl, name);
  const drop = async (): Promise<void> => {
    assertDisposable(name);
    const client = new pg.Client({ connectionString: adminUrl.toString(), application_name: 'recruitflow-api-tests' });
    await client.connect();
    try {
      await client.query(`DROP DATABASE IF EXISTS ${client.escapeIdentifier(name)} WITH (FORCE)`);
    } finally {
      await client.end();
    }
  };

  let migrator: pg.Pool | undefined;
  try {
    // Before any migration: a URL to another server must not receive the schema (F-02).
    // Compared on the admin's maintenance database, which exists on every server, so a wrong URL gets a clear message.
    const maintenance = decodeURIComponent(adminUrl.pathname.replace(/^\//, '')) || 'postgres';
    await assertSameServer(adminUrl.toString(), onDatabase(migratorUrl, maintenance), onDatabase(runtimeUrl, maintenance));
    runScript('migrate.js', migratorOnTest);
    runScript('seed.js', migratorOnTest);
    migrator = new pg.Pool({ connectionString: migratorOnTest, max: 4, application_name: 'recruitflow-api-tests' });
    const check = await migrator.query<{ db: string }>('SELECT current_database() AS db');
    if (check.rows[0]?.db !== name) throw new Error('Connected to an unexpected database.');
    await migrator.query(await readFile(grantsFile, 'utf8'));
  } catch (error) {
    await migrator?.end();
    await drop();
    throw error;
  }

  const pool = migrator;
  return {
    name,
    migrator: pool,
    appUrl: onDatabase(runtimeUrl, name),
    drop: async () => {
      await pool.end();
      await drop();
    },
  };
}
