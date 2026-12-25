// Read-only cleanup check (SPECIFICATION §6 of .claude/codex-handoff): counts the disposable test databases left on
// the server of TEST_ADMIN_DATABASE_URL. Prints one line with a number; never prints the URL.
// Run from apps/api: node --import tsx tests/support/check-disposable-databases.ts
import './env.js';
import pg from 'pg';

const url = process.env.TEST_ADMIN_DATABASE_URL;
if (!url) {
  console.log('TEST_ADMIN_DATABASE_URL is not set (apps/api/.env.test).');
  process.exit(2);
}
const client = new pg.Client({ connectionString: url, application_name: 'recruitflow-cleanup-check' });
await client.connect();
try {
  const result = await client.query<{ n: number }>(
    String.raw`SELECT count(*)::int AS n FROM pg_database WHERE datname LIKE 'rf\_api\_%\_test'`,
  );
  console.log(`rf_api_*_test databases left: ${result.rows[0]!.n}`);
} finally {
  await client.end();
}
