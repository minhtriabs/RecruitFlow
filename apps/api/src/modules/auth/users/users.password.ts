import { argon2id, hash } from 'argon2';

/**
 * Argon2id with the library defaults, the same as the hashes checked at sign-in.
 * Takes noticeable CPU time, so callers run it before they open a transaction.
 */
export function hashPassword(password: string): Promise<string> {
  return hash(password, { type: argon2id });
}
