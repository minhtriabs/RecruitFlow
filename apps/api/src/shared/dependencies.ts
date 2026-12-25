import type pg from 'pg';
import type { Config } from '../config.js';

/** What the application receives at start-up and hands to every router. */
export interface Dependencies {
  pool: pg.Pool;
  config: Config;
}
