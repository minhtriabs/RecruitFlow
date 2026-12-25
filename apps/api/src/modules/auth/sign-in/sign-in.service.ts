import { verify } from 'argon2';
import type { Database } from '../../../shared/database/database.js';
import { AppError } from '../../../shared/errors.js';
import { createSession } from '../session/session.service.js';
import { findUserCredentialsByEmail } from '../users/users.repository.js';
import type { UserProfile } from '../users/users.types.js';

// The Argon2id hash of a random password nobody knows. Checked when no account has the email, so that
// both answers take about as long and the response time does not reveal which emails have an account (T2-2).
const DUMMY_HASH = '$argon2id$v=19$m=65536,t=3,p=4$TwtBL4lKNHOBb6MHj6X0YA$DATqvE+ymOKaemICbCmPq03WdY24ZIdGKmA4qVBvnhc';

export interface SignInResult {
  token: string;
  user: UserProfile;
}

/** ID-01. Wrong email, wrong password and a suspended account give the same answer. */
export async function signIn(db: Database, email: string, password: string): Promise<SignInResult> {
  const account = await findUserCredentialsByEmail(db, email);
  // The password is checked before the status, so that a suspended account answers as slowly as any other.
  const matches = await verify(account?.passwordHash ?? DUMMY_HASH, password);
  if (!account || !matches || account.status !== 'active') throw new AppError('INVALID_CREDENTIALS');

  const token = await createSession(db, account.id);
  const { id, email: accountEmail, emailVerified, displayName } = account;
  return { token, user: { id, email: accountEmail, emailVerified, displayName } };
}
