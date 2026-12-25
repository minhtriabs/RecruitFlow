// Unit: the error handler mapping (ARCHITECTURE §7) and start-up configuration (S5-2, T3-1). No database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { loadConfig } from '../../src/config.js';
import { AppError } from '../../src/shared/errors.js';
import { errorHandler } from '../../src/shared/http/error-handler.js';

function respond(error: unknown): { status: number; body: any } {
  const out = { status: 0, body: undefined as any };
  const res = {
    locals: { requestId: 'req-1' },
    headersSent: false,
    status(code: number) { out.status = code; return this; },
    json(body: unknown) { out.body = body; return this; },
  } as unknown as Response;
  errorHandler(error, {} as Request, res, (() => undefined) as NextFunction);
  return out;
}

test('error handler: AppError keeps its code and fields', () => {
  const result = respond(new AppError('VALIDATION_FAILED', { fields: { name: 'REQUIRED' } }));
  assert.equal(result.status, 422);
  assert.deepEqual(result.body.error.fields, { name: 'REQUIRED' });
  assert.equal(result.body.error.requestId, 'req-1');
});

test('error handler: 23505 -> 409 DUPLICATE, 55000 -> 409 INVALID_STATE, 413 and 400 from the parser', () => {
  assert.deepEqual([respond({ code: '23505' }).status, respond({ code: '23505' }).body.error.code], [409, 'DUPLICATE']);
  assert.equal(respond({ code: '55000' }).body.error.code, 'INVALID_STATE');
  assert.equal(respond({ status: 413 }).body.error.code, 'PAYLOAD_TOO_LARGE');
  assert.equal(respond({ status: 400 }).body.error.code, 'MALFORMED_REQUEST');
});

test('error handler: anything else -> 500 without details', () => {
  const result = respond(Object.assign(new Error('secret detail from the database'), { code: '23514' }));
  assert.equal(result.status, 500);
  assert.equal(result.body.error.code, 'INTERNAL_ERROR');
  assert.ok(!JSON.stringify(result.body).includes('secret detail'));
});

const validEnvironment = {
  API_DATABASE_URL: 'postgresql://app:pw@localhost:5432/db',
  WEB_ORIGIN: 'http://localhost:5173',
  SUPPORT_CONTACT: ' support@example.com ',
  FILE_URL_SECRET: 'a-test-secret-of-at-least-32-characters',
};

test('config: valid values are read; SUPPORT_CONTACT is trimmed', () => {
  const config = loadConfig(validEnvironment);
  assert.equal(config.supportContact, 'support@example.com');
  assert.equal(config.port, 3001);
});

test('config: a missing or blank SUPPORT_CONTACT stops the start and names only the variable', () => {
  for (const value of [undefined, '   ']) {
    const environment: Record<string, string | undefined> = { ...validEnvironment, SUPPORT_CONTACT: value };
    assert.throws(() => loadConfig(environment), (error: Error) => {
      assert.match(error.message, /SUPPORT_CONTACT/);
      assert.ok(!error.message.includes('pw'), 'no secret in the message');
      return true;
    });
  }
});

test('config: production refuses to start while no email provider and no S3 storage exist (T4-1, Q-02; T6-5, Q-11)', () => {
  assert.throws(() => loadConfig({ ...validEnvironment, NODE_ENV: 'production' }), /Email: no email provider.*File storage: no S3 storage/);
});

test('config: the development mailer writes to DEV_MAIL_DIR, or a temporary folder by default', () => {
  assert.equal(loadConfig({ ...validEnvironment, DEV_MAIL_DIR: 'C:/mail' }).devMailDir, 'C:/mail');
  assert.match(loadConfig(validEnvironment).devMailDir, /recruitflow-mail$/);
});

test('config: local file storage in FILE_STORAGE_DIR or a temporary folder; FILE_URL_SECRET required, 32+ characters (T6-5, T6-6)', () => {
  assert.equal(loadConfig({ ...validEnvironment, FILE_STORAGE_DIR: 'C:/files' }).fileStorageDir, 'C:/files');
  assert.match(loadConfig(validEnvironment).fileStorageDir, /recruitflow-files$/);
  assert.equal(loadConfig(validEnvironment).fileUrlSecret, validEnvironment.FILE_URL_SECRET);
  const { FILE_URL_SECRET: _omitted, ...withoutSecret } = validEnvironment;
  assert.throws(() => loadConfig(withoutSecret), /FILE_URL_SECRET/);
  assert.throws(() => loadConfig({ ...validEnvironment, FILE_URL_SECRET: 'short' }), (error: Error) => {
    assert.match(error.message, /FILE_URL_SECRET: must be at least 32 characters/);
    assert.ok(!error.message.includes('short'), 'the value itself is never shown');
    return true;
  });
});
