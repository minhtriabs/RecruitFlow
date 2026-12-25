import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Where candidate files live (T6-5, Q-11). The database keeps only the provider name and the key (`candidate_files`).
 * V1 has the local-disk driver for development and tests; production refuses to start until an S3 driver exists
 * (config.ts). These calls reach outside the database, so they never run inside a transaction (TX-05).
 */
export interface FileStorage {
  /** Stored in `candidate_files.storage_provider`. */
  readonly provider: string;
  put(key: string, bytes: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
  /** Removing a key that does not exist is not an error. */
  remove(key: string): Promise<void>;
}

/** A new key per file; only UUIDs, so the key can never leave the storage folder. */
export function newStorageKey(organizationId: string, candidateId: string): string {
  return `${organizationId}/${candidateId}/${randomUUID()}`;
}

const KEY_SHAPE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/;

export function createLocalFileStorage(directory: string): FileStorage {
  const fileOf = (key: string): string => {
    if (!KEY_SHAPE.test(key)) throw new Error('Unexpected storage key');
    return path.join(directory, ...key.split('/'));
  };
  return {
    provider: 'local',
    async put(key, bytes) {
      const file = fileOf(key);
      await mkdir(path.dirname(file), { recursive: true });
      // 'wx': never overwrite an existing file.
      await writeFile(file, bytes, { flag: 'wx' });
    },
    async read(key) {
      return readFile(fileOf(key));
    },
    async remove(key) {
      await rm(fileOf(key), { force: true });
    },
  };
}

/** Links of CF-02 are valid for 5 minutes (T6-6). */
export const LINK_LIFETIME_MS = 5 * 60 * 1000;

function signatureOf(secret: string, organizationId: string, fileId: string, expires: number): Buffer {
  return createHmac('sha256', secret).update(`${organizationId}:${fileId}:${expires}`).digest();
}

/** T6-6: the query of a CF-04 link. `expires` is a time in milliseconds since 1970. */
export function signFileLink(secret: string, organizationId: string, fileId: string, expires: number): string {
  return signatureOf(secret, organizationId, fileId, expires).toString('base64url');
}

/** True when the signature belongs to this organization, file and expiry, and the expiry is still ahead. */
export function isValidFileLink(secret: string, organizationId: string, fileId: string, expires: number, signature: string, now = Date.now()): boolean {
  if (!Number.isSafeInteger(expires) || expires <= now) return false;
  const expected = signatureOf(secret, organizationId, fileId, expires);
  const given = Buffer.from(signature, 'base64url');
  return given.length === expected.length && timingSafeEqual(given, expected);
}
