// ⑤ Architecture rules (ARCHITECTURE.md §2, §5): each rule first catches a deliberate violation, then passes on src/.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { checkImports, checkTables, checkTransactions, loadSources, type SourceFile } from './rules.js';

const srcDir = fileURLToPath(new URL('../../src/', import.meta.url));
const file = (path: string, text: string): SourceFile => ({ path, text });

test('MOD-01 a file inside another module is refused; its index is accepted', () => {
  const bad = file('modules/organizations/x/x.service.ts', `import { signIn } from '../../auth/sign-in/sign-in.service.js';`);
  const good = file('modules/organizations/x/x.service.ts', `import { createSession } from '../../auth/index.js';`);
  assert.match(checkImports([bad]).join('\n'), /MOD-01/);
  assert.deepEqual(checkImports([good]), []);
});

test('MOD-03 a module on the right cannot be used (organizations -> recruitment)', () => {
  const bad = file('modules/organizations/x/x.service.ts', `import { provisionDefaultStages } from '../../recruitment/index.js';`);
  assert.match(checkImports([bad]).join('\n'), /MOD-03/);
});

test('SHR-01 shared/ imports no module', () => {
  const bad = file('shared/http/x.ts', `import { getSession } from '../../modules/auth/index.js';`);
  assert.match(checkImports([bad]).join('\n'), /SHR-01/);
});

test('MOD-02 / MOD-04 writing or reading another module\'s table is caught; allowed reads pass', () => {
  const write = file('modules/organizations/x/x.repository.ts', 'await db.query(`INSERT INTO pipeline_stages (a) VALUES ($1)`);');
  const read = file('modules/billing/x/x.repository.ts', 'await db.query(`SELECT * FROM users`);');
  const allowed = file('modules/organizations/x/x.repository.ts', 'await db.query(`SELECT u.email FROM organization_memberships m JOIN users u ON u.id = m.user_id`);');
  const lock = file('modules/organizations/x/x.repository.ts', 'await t.query(`SELECT 1 FROM organizations WHERE id = $1 FOR UPDATE`);');
  assert.match(checkTables([write]).join('\n'), /MOD-02 .* pipeline_stages/);
  assert.match(checkTables([read]).join('\n'), /MOD-04 .* users/);
  assert.deepEqual(checkTables([allowed, lock]), []);
});

test('TX-02 only the transaction manager opens connections or transactions', () => {
  const bad = file('modules/billing/x/x.service.ts', `const c = await pool.connect(); await c.query('BEGIN');`);
  assert.equal(checkTransactions([bad]).length, 2);
});

test('src/ follows MOD-01, MOD-02, MOD-03, MOD-04, SHR-01 and TX-02', async () => {
  const sources = await loadSources(srcDir);
  assert.ok(sources.length > 30, 'the source tree was read');
  assert.deepEqual([...checkImports(sources), ...checkTables(sources), ...checkTransactions(sources)], []);
});
