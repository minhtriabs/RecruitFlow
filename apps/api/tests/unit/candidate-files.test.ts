// Unit: file type check and name cleaning (T6-7), local storage keys and signed links (T6-5, T6-6). No database.
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { cleanFileName, detectFileType, DOCX_TYPE, PDF_TYPE } from '../../src/modules/recruitment/candidates/candidate-files.content.js';
import {
  createLocalFileStorage, isValidFileLink, newStorageKey, signFileLink,
} from '../../src/modules/recruitment/candidates/candidate-files.storage.js';
import { sampleDocx, samplePdf } from '../support/fixtures.js';

const ORG = '11111111-1111-4111-8111-111111111111';
const CANDIDATE = '22222222-2222-4222-8222-222222222222';
const FILE = '33333333-3333-4333-8333-333333333333';
const SECRET = 'unit-test-secret-0123456789abcdefghij';

test('T6-7 type check: real PDF and DOCX with a matching extension, case-insensitive', () => {
  assert.equal(detectFileType(samplePdf(), 'cv.pdf'), PDF_TYPE);
  assert.equal(detectFileType(samplePdf(), 'CV.PDF'), PDF_TYPE);
  assert.equal(detectFileType(sampleDocx(), 'cv.docx'), DOCX_TYPE);
});

test('T6-7 type check: wrong bytes, wrong or missing extension, a plain ZIP, an old .doc are refused', () => {
  assert.equal(detectFileType(Buffer.from('hello'), 'cv.pdf'), null, 'text named .pdf');
  assert.equal(detectFileType(samplePdf(), 'cv.docx'), null, 'PDF named .docx');
  assert.equal(detectFileType(sampleDocx(), 'cv.pdf'), null, 'DOCX named .pdf');
  assert.equal(detectFileType(samplePdf(), 'cv'), null, 'no extension');
  assert.equal(detectFileType(Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('xl/workbook.xml')]), 'cv.docx'), null, 'an Excel ZIP');
  assert.equal(detectFileType(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]), 'cv.doc'), null, 'old Word format');
  assert.equal(detectFileType(samplePdf(), 'cv.pdf.exe'), null);
});

test('T6-7 file name: folder parts and control characters removed, Vietnamese kept, at most 255 with the extension', () => {
  assert.equal(cleanFileName('C:\\Users\\a\\Nguyễn Văn A.pdf'), 'Nguyễn Văn A.pdf');
  assert.equal(cleanFileName('../../etc/passwd.pdf'), 'passwd.pdf');
  assert.equal(cleanFileName(' cv\u0000\u001f.pdf '), 'cv.pdf');
  const long = cleanFileName(`${'a'.repeat(300)}.docx`);
  assert.equal(long.length, 255);
  assert.ok(long.endsWith('.docx'));
});

test('T6-5 storage keys are UUID paths; the local driver writes, reads, never overwrites, removes, and refuses other keys', async () => {
  const key = newStorageKey(ORG, CANDIDATE);
  assert.match(key, new RegExp(`^${ORG}/${CANDIDATE}/[0-9a-f-]{36}$`));
  const dir = await mkdtemp(path.join(tmpdir(), 'rf-unit-files-'));
  try {
    const storage = createLocalFileStorage(dir);
    assert.equal(storage.provider, 'local');
    await storage.put(key, Buffer.from('bytes'));
    assert.equal((await storage.read(key)).toString(), 'bytes');
    await assert.rejects(storage.put(key, Buffer.from('other')), /EEXIST/);
    await storage.remove(key);
    await storage.remove(key);
    assert.deepEqual(await readdir(path.join(dir, ORG, CANDIDATE)), []);
    await assert.rejects(storage.read('../outside'), /Unexpected storage key/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('T6-6 links: valid until the expiry, bound to organization, file and expiry, and to the secret', () => {
  const now = 1_800_000_000_000;
  const expires = now + 5 * 60 * 1000;
  const signature = signFileLink(SECRET, ORG, FILE, expires);
  assert.equal(isValidFileLink(SECRET, ORG, FILE, expires, signature, now), true);
  assert.equal(isValidFileLink(SECRET, ORG, FILE, expires, signature, expires), false, 'expired');
  assert.equal(isValidFileLink(SECRET, ORG, FILE, expires + 1, signature, now), false, 'expiry changed');
  assert.equal(isValidFileLink(SECRET, ORG, CANDIDATE, expires, signature, now), false, 'other file');
  assert.equal(isValidFileLink(SECRET, CANDIDATE, FILE, expires, signature, now), false, 'other organization');
  assert.equal(isValidFileLink(`${SECRET}x`, ORG, FILE, expires, signature, now), false, 'other secret');
  assert.equal(isValidFileLink(SECRET, ORG, FILE, expires, 'short', now), false, 'malformed signature');
});
