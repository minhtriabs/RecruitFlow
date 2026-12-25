// The shared state of one integration run, set once by integration/run.test.ts.
import type pg from 'pg';

export interface TestContext {
  baseUrl: string;
  /** recruitflow_migrator on the disposable database. */
  db: pg.Pool;
  databaseName: string;
  /** Connection string of the restricted API role on the disposable database. */
  appUrl: string;
  /** Emails written by the development mailer of the test server. */
  mailDir: string;
  /** Files written by the local storage of the test server (T6-5). */
  fileDir: string;
}

let current: TestContext | undefined;

export function setContext(value: TestContext | undefined): void {
  current = value;
}

export function context(): TestContext {
  if (!current) throw new Error('The integration context is not ready; run the tests through integration/run.test.ts.');
  return current;
}

/** Slow cases wait in real time; they run only with RUN_SLOW_TESTS=1. */
export const slow = process.env.RUN_SLOW_TESTS === '1' ? false : 'slow case: set RUN_SLOW_TESTS=1 to run it';
