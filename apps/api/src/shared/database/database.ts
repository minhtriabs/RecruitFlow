import pg from 'pg';
import { logError } from '../logger.js';

/** Enough to run one statement: the pool, or an open transaction. For reads and single statements. */
export type Database = Pick<pg.ClientBase, 'query'>;

declare const openTransaction: unique symbol;

/**
 * An open transaction. Only withTransaction creates one, so TypeScript rejects the pool where a
 * transaction is required. Participants take it as their first parameter and never open their own.
 */
export interface Transaction extends Database {
  readonly [openTransaction]: true;
}

const BIGINT_OID = 20;

// PostgreSQL BIGINT (money, counts) arrives as text. Refuse values a JavaScript number cannot hold exactly.
function parseBigint(value: string): number {
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new RangeError('BIGINT value is outside the safe integer range');
  return number;
}

function getTypeParser(oid: number, format?: 'text' | 'binary') {
  if (oid === BIGINT_OID && format !== 'binary') return parseBigint;
  return pg.types.getTypeParser(oid, format as 'text');
}

export function createPool(connectionString: string): pg.Pool {
  const pool = new pg.Pool({
    connectionString,
    application_name: 'recruitflow-api',
    max: 10,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    idle_in_transaction_session_timeout: 10_000,
    types: { getTypeParser } as pg.CustomTypesConfig,
  });
  // Without a listener, losing an idle connection would stop the whole process.
  pool.on('error', (error) => logError('database_connection_lost', error));
  return pool;
}

/**
 * The transaction manager: gets a connection, then BEGIN, COMMIT or ROLLBACK. A use case calls it to set its boundary.
 * It commits when the work returns and rolls back when the work throws, so an error that makes the use case
 * fail must reach this function. An error caught inside the work is invisible here.
 */
export async function withTransaction<T>(pool: pg.Pool, work: (transaction: Transaction) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let broken: Error | undefined;
  let finished = false;
  const onConnectionError = (error: Error): void => { broken = error; };
  // The pool watches only idle connections; without this listener a lost connection would stop the process.
  client.on('error', onConnectionError);

  const query = (...args: unknown[]): unknown => {
    if (finished) throw new Error('The transaction has already ended');
    return (client.query as (...values: unknown[]) => unknown).apply(client, args);
  };

  try {
    await client.query('BEGIN');
    const result = await work({ query } as Transaction);
    finished = true;
    // After a failed statement PostgreSQL answers COMMIT with ROLLBACK and raises no error.
    const { command } = await client.query('COMMIT');
    if (command !== 'COMMIT') throw new Error('The transaction was rolled back because an earlier error was ignored');
    return result;
  } catch (error) {
    finished = true;
    // A failed rollback must not hide the first error; the connection is then discarded.
    await client.query('ROLLBACK').catch((rollbackError: Error) => { broken ??= rollbackError; });
    throw error;
  } finally {
    client.off('error', onConnectionError);
    client.release(broken);
  }
}
