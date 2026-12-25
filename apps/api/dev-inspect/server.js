// Zone D: a separate, read-only process for looking at development data from Postman.
// Not part of src/, not built into dist/, never deployed. Started only with `pnpm dev:inspect`.
// VI: Vùng D: tiến trình riêng, chỉ đọc, để xem dữ liệu phát triển từ Postman. Không thuộc src/, không có trong
//     dist/, không bao giờ triển khai. Chỉ chạy bằng `pnpm dev:inspect`.
import express from 'express';
import pg from 'pg';
import { getDatabaseUrl } from '../database/scripts/database-config.js';
import { queries } from './queries.js';

// Same guards as the migration scripts: local host only, refuses production mode and production-named databases.
const { connectionString, databaseName } = getDatabaseUrl();
const port = Number(process.env.DEV_INSPECT_PORT ?? 3002);
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;

// The owner role can read every table (the API role cannot read audit_logs), so every transaction is forced read-only.
const pool = new pg.Pool({
  connectionString,
  application_name: 'recruitflow-dev-inspect',
  max: 2,
  options: '-c default_transaction_read_only=on -c statement_timeout=5000',
});

/** Turns $name placeholders into $1, $2 ... and the matching values; a missing filter is null. */
function bind(sql, values) {
  const names = [];
  const text = sql.replace(/\$([a-z]+)/g, (_match, name) => {
    if (!names.includes(name)) names.push(name);
    return `$${names.indexOf(name) + 1}`;
  });
  return { text, params: names.map((name) => values[name] ?? null) };
}

function readFilters(req, query) {
  const values = {};
  for (const name of query.filters) {
    const value = req.query[name];
    // * is the wildcard in the URL, because a bare % breaks URL decoding; LIKE needs %.
    if (typeof value === 'string' && value.trim() !== '') values[name] = value.trim().replaceAll('*', '%');
  }
  return values;
}

function readLimit(req) {
  const limit = Number(req.query.limit ?? DEFAULT_LIMIT);
  return Number.isInteger(limit) && limit > 0 ? Math.min(limit, MAX_LIMIT) : DEFAULT_LIMIT;
}

const app = express();
app.disable('x-powered-by');

app.get('/dev', (_req, res) => {
  res.json({
    database: databaseName,
    endpoints: Object.entries(queries).map(([name, query]) => ({
      path: `/dev/${name}`, description: query.description, filters: [...query.filters, 'limit'],
    })),
  });
});

app.get('/dev/:name', async (req, res) => {
  const query = Object.hasOwn(queries, req.params.name) ? queries[req.params.name] : undefined;
  if (!query) {
    res.status(404).json({ error: `Unknown endpoint. See GET /dev for the list.` });
    return;
  }
  const limit = readLimit(req);
  const { text, params } = bind(`${query.sql}\nORDER BY ${query.order}\nLIMIT ${limit}`, readFilters(req, query));
  try {
    const result = await pool.query(text, params);
    res.json({ count: result.rowCount, limit, data: result.rows });
  } catch (error) {
    // Local tool: the database message helps the developer and never leaves this machine.
    res.status(500).json({ error: error.message });
  }
});

app.use((_req, res) => res.status(404).json({ error: 'Unknown path. See GET /dev.' }));

// 127.0.0.1 only: not reachable from other machines on the network.
const server = app.listen(port, '127.0.0.1', () => {
  console.log(`Dev inspect (read-only) on http://127.0.0.1:${port}/dev, database ${databaseName}. Never deploy this.`);
});

function stop() {
  server.close(() => pool.end().finally(() => process.exit(0)));
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
