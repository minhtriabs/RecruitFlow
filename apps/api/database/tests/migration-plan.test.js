import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { checksum, planMigrations } from '../scripts/migration-plan.js';

const A = { name: '001_a.sql', content: 'CREATE TABLE a (\n id INT\n);\n' };
const B = { name: '002_b.sql', content: 'CREATE TABLE b (\n id INT\n);\n' };
const C = { name: '003_c.sql', content: 'CREATE TABLE c (\n id INT\n);\n' };
const row = (file) => ({ name: file.name, sha256: checksum(file.content) });
const rawHash = (text) => createHash('sha256').update(text).digest('hex');
const crlf = (file) => ({ ...file, content: file.content.replaceAll('\n', '\r\n') });
const pendingNames = (plan) => plan.pending.map((item) => item.name);

function assertOnlyError(plan, name, pattern) {
  assert.deepEqual(plan.errors.map((error) => error.name), [name]);
  assert.match(plan.errors[0].message, pattern);
}

test('an empty ledger makes every file pending, in number order', () => {
  const plan = planMigrations([C, A, B], []);
  assert.deepEqual(pendingNames(plan), ['001_a.sql', '002_b.sql', '003_c.sql']);
  assert.deepEqual(plan.errors, []);
});

test('applied files are skipped and only new files are pending', () => {
  const plan = planMigrations([A, B, C], [row(B), row(A)]);
  assert.deepEqual(plan.applied, ['001_a.sql', '002_b.sql']);
  assert.deepEqual(pendingNames(plan), ['003_c.sql']);
  assert.deepEqual(plan.errors, []);
});

test('LF and CRLF copies match in both directions', () => {
  assert.deepEqual(planMigrations([crlf(A)], [row(A)]).applied, ['001_a.sql']);
  const oldLedger = [{ name: A.name, sha256: rawHash(crlf(A).content) }];
  assert.deepEqual(planMigrations([A], oldLedger).applied, ['001_a.sql']);
  assert.deepEqual(planMigrations([crlf(A)], oldLedger).applied, ['001_a.sql']);
});

test('a new CRLF file is run and recorded as LF', () => {
  const [item] = planMigrations([crlf(A)], []).pending;
  assert.equal(item.sql, A.content);
  assert.equal(item.sha256, rawHash(A.content));
});

test('a changed applied file is rejected, also when only a space changed', () => {
  const changed = { ...A, content: A.content.replace('id INT', 'id  INT') };
  assertOnlyError(planMigrations([changed, B], [row(A)]), '001_a.sql', /content changed/);
});

test('a missing applied file is rejected', () => {
  assertOnlyError(planMigrations([B], [row(A), row(B)]), '001_a.sql', /file is missing/);
});

test('a renamed applied file is reported once, with its old name', () => {
  const renamed = { ...A, name: '001_x.sql' };
  assertOnlyError(planMigrations([renamed, B], [row(A), row(B)]), '001_x.sql', /001_a\.sql renamed/);
  const renumbered = crlf({ ...A, name: '009_a.sql' });
  assertOnlyError(planMigrations([renumbered, B], [row(A), row(B)]), '009_a.sql', /001_a\.sql renamed/);
});

test('a file renamed and changed is still caught', () => {
  const other = { name: '009_x.sql', content: 'SELECT 1;\n' };
  assertOnlyError(planMigrations([other, B], [row(A), row(B)]), '001_a.sql', /file is missing/);
});

test('a copy of an applied file is rejected', () => {
  const copy = { ...A, name: '003_a_copy.sql' };
  assertOnlyError(planMigrations([A, B, copy], [row(A), row(B)]), '003_a_copy.sql', /same content as 001_a\.sql/);
});

test('a new file numbered before the last applied one is rejected', () => {
  assertOnlyError(planMigrations([A, B, C], [row(A), row(C)]), '002_b.sql', /comes before 003_c\.sql/);
});

test('two files with the same number are rejected', () => {
  const twin = { name: '002_z.sql', content: 'SELECT 2;\n' };
  assertOnlyError(planMigrations([A, B, twin], []), '002_z.sql', /002 is already used by 002_b\.sql/);
});

test('SQL files with an invalid name are rejected', () => {
  for (const name of ['006-x.sql', '006_x.draft.sql', '6_x.sql', 'notes.sql']) {
    assertOnlyError(planMigrations([A, { name, content: 'SELECT 3;\n' }], [row(A)]), name, /file name/);
  }
});

test('all problems are reported together', () => {
  const changed = { ...A, content: 'SELECT 4;\n' };
  const badName = { name: 'x.sql', content: 'SELECT 5;\n' };
  const plan = planMigrations([changed, badName], [row(A), row(B)]);
  assert.deepEqual(plan.errors.map((error) => error.name).sort(), ['001_a.sql', '002_b.sql', 'x.sql']);
});

test('the migrations in this repository form a valid sequence', async () => {
  const folder = new URL('../migrations/', import.meta.url);
  const names = (await readdir(folder)).filter((name) => /\.sql$/i.test(name));
  const files = await Promise.all(names.map(async (name) => ({
    name,
    content: await readFile(new URL(name, folder), 'utf8'),
  })));
  const plan = planMigrations(files, []);
  assert.deepEqual(plan.errors, []);
  assert.equal(plan.pending.length, files.length);
});
