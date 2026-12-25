import type { Transaction } from '../../../shared/database/database.js';
import { insertUser, setEmailVerified } from './users.repository.js';
import type { UserProfile } from './users.types.js';

export interface NewUserAccount {
  /** Trimmed and in lower case. */
  email: string;
  displayName: string;
  /** From hashPassword, never the password itself. */
  passwordHash: string;
}

/**
 * Creates an account inside the caller's transaction (OR-01; IV-05 later).
 * An existing email fails with PostgreSQL 23505 on uq_users_email; the calling use case names the field.
 */
export function createUserAccount(transaction: Transaction, account: NewUserAccount): Promise<UserProfile> {
  return insertUser(transaction, account);
}

/** Accepting an emailed invitation proves the address (T4-17); an earlier verification time is kept. */
export function markEmailVerified(transaction: Transaction, userId: string): Promise<void> {
  return setEmailVerified(transaction, userId);
}
