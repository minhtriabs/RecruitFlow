// Checks of ARCHITECTURE.md §2 and §5 that can be decided from source text alone. Each returns its violations,
// so a test can show both that the real source passes and that a deliberate violation is caught.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export interface SourceFile {
  /** Path relative to src/, with forward slashes, for example modules/auth/index.ts. */
  path: string;
  text: string;
}

/** Modules from left to right: a module may use only those on its left (ARCHITECTURE §2). */
const MODULE_RANK: Record<string, number> = { auth: 0, audit: 0, organizations: 1, billing: 2, recruitment: 3, interviews: 4 };

/** Table owners, from contracts/08-data-ownership.md. */
const TABLE_OWNER: Record<string, string> = {
  users: 'auth', user_sessions: 'auth', user_tokens: 'auth',
  organizations: 'organizations', organization_memberships: 'organizations', invitations: 'organizations',
  billing_access_grants: 'organizations', organization_suspensions: 'organizations', organization_roles: 'organizations',
  permissions: 'organizations', role_permissions: 'organizations',
  jobs: 'recruitment', job_assignments: 'recruitment', candidates: 'recruitment', candidate_files: 'recruitment',
  pipeline_stages: 'recruitment', applications: 'recruitment', application_stage_history: 'recruitment',
  interviews: 'interviews', interview_participants: 'interviews', interview_feedback: 'interviews',
  plans: 'billing', plan_entitlements: 'billing', subscriptions: 'billing', subscription_entitlements: 'billing',
  subscription_changes: 'billing', overdue_extensions: 'billing', invoices: 'billing', invoice_items: 'billing',
  payment_attempts: 'billing', idempotency_records: 'billing', payment_provider_events: 'billing',
  audit_logs: 'audit',
};

/** READ-01..READ-03: the only reads of another module's tables (ARCHITECTURE §5). */
const ALLOWED_READS: Record<string, string[]> = {
  organizations: ['users'],
  interviews: ['jobs', 'job_assignments', 'applications', 'candidates'],
  recruitment: ['interviews', 'interview_participants'],
};

export async function loadSources(srcDir: string): Promise<SourceFile[]> {
  const entries = await readdir(srcDir, { recursive: true, withFileTypes: true });
  const files = entries.filter((e) => e.isFile() && e.name.endsWith('.ts'));
  return Promise.all(files.map(async (e) => {
    const full = path.join(e.parentPath, e.name);
    return { path: path.relative(srcDir, full).split(path.sep).join('/'), text: await readFile(full, 'utf8') };
  }));
}

function moduleOf(file: string): string | undefined {
  return /^modules\/([^/]+)\//.exec(file)?.[1];
}

function importsOf(file: SourceFile): string[] {
  const found: string[] = [];
  for (const match of file.text.matchAll(/(?:^|\n)\s*(?:import|export)[^'"]*?from\s+['"]([^'"]+)['"]|(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g)) {
    found.push((match[1] ?? match[2])!);
  }
  return found;
}

/** Resolves a relative import to a path relative to src/, without extension change (.js stays). */
function resolve(from: string, specifier: string): string | undefined {
  if (!specifier.startsWith('.')) return undefined;
  return path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier));
}

/** MOD-01: another module only through its index.ts. MOD-03: only modules on the left. SHR-01: shared imports no module. */
export function checkImports(files: SourceFile[]): string[] {
  const problems: string[] = [];
  for (const file of files) {
    const own = moduleOf(file.path);
    for (const specifier of importsOf(file)) {
      const target = resolve(file.path, specifier);
      if (!target) continue;
      const targetModule = moduleOf(target);
      if (file.path.startsWith('shared/') && target.startsWith('modules/')) {
        problems.push(`SHR-01 ${file.path} imports ${specifier}`);
      }
      if (!targetModule || targetModule === own) continue;
      if (target !== `modules/${targetModule}/index.js`) problems.push(`MOD-01 ${file.path} imports ${specifier} instead of the module index`);
      if (own && (MODULE_RANK[targetModule] ?? 99) >= (MODULE_RANK[own] ?? -1)) {
        problems.push(`MOD-03 ${file.path} (${own}) depends on ${targetModule}, which is not on its left`);
      }
    }
  }
  return problems;
}

function sqlOf(text: string): string {
  // SQL lives in template or plain strings of repositories, participants and queries.
  return [...text.matchAll(/`([^`]*)`|'([^'\n]*)'/g)].map((m) => m[1] ?? m[2] ?? '').join('\n');
}

/** MOD-02: only the owner writes a table. MOD-04: reads of other modules' tables only as READ-01..03. */
export function checkTables(files: SourceFile[]): string[] {
  const problems: string[] = [];
  for (const file of files) {
    const own = moduleOf(file.path);
    if (!own) continue;
    const sql = sqlOf(file.text);
    for (const match of sql.matchAll(/\b(INSERT\s+INTO|(?<!FOR\s)(?<!DO\s)UPDATE|DELETE\s+FROM|FROM|JOIN)\s+([a-z_]+)/gi)) {
      const table = match[2]!.toLowerCase();
      const owner = TABLE_OWNER[table];
      if (!owner || owner === own) continue;
      const verb = match[1]!.toUpperCase();
      if (verb === 'FROM' || verb === 'JOIN') {
        if (!(ALLOWED_READS[own] ?? []).includes(table)) problems.push(`MOD-04 ${file.path} reads ${table} of ${owner}`);
      } else {
        problems.push(`MOD-02 ${file.path} writes ${table} of ${owner}`);
      }
    }
  }
  return problems;
}

/** TX-02: only the transaction manager opens connections and runs BEGIN / COMMIT / ROLLBACK. */
export function checkTransactions(files: SourceFile[]): string[] {
  const problems: string[] = [];
  for (const file of files) {
    if (file.path === 'shared/database/database.ts') continue;
    if (/\.connect\(/.test(file.text)) problems.push(`TX-02 ${file.path} opens a connection`);
    if (/['"`]\s*(BEGIN|COMMIT|ROLLBACK)\b/i.test(file.text)) problems.push(`TX-02 ${file.path} controls a transaction`);
  }
  return problems;
}
