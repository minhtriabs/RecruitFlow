import { createHash } from 'node:crypto';

const MIGRATION_NAME = /^(\d{3})_[a-z0-9_]+\.sql$/i;

const hash = (text) => createHash('sha256').update(text).digest('hex');
const toLf = (text) => text.replaceAll('\r\n', '\n');

/** The checksum stored for new migrations. It is the same for LF and CRLF copies of a file. */
export function checksum(content) {
  return hash(toLf(content));
}

// Ledger rows written before checksums were normalized may hold the hash of the raw file.
function acceptedChecksums(content) {
  const lf = toLf(content);
  return new Set([hash(lf), hash(lf.replaceAll('\n', '\r\n')), hash(content)]);
}

/**
 * Compares the migration files with the ledger. No I/O and no database access.
 *
 * @param {{ name: string, content: string }[]} files every .sql file in the migrations folder
 * @param {{ name: string, sha256: string }[]} ledger rows of recruitflow_meta.schema_migrations
 * @returns {{ applied: string[], pending: { name: string, sql: string, sha256: string }[],
 *   errors: { name: string, message: string }[] }} Nothing may be applied when errors is not empty.
 */
export function planMigrations(files, ledger) {
  const applied = [];
  const pending = [];
  const errors = [];
  const addError = (name, message) => errors.push({ name, message });

  const recorded = new Map(ledger.map((row) => [row.name, row.sha256.trim()]));
  const fileNames = new Set(files.map((file) => file.name));
  const missing = new Set([...recorded.keys()].filter((name) => !fileNames.has(name)));
  const lastApplied = [...recorded.keys()].sort().at(-1);
  const nameByNumber = new Map();

  for (const file of [...files].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const { name, content } = file;
    const number = MIGRATION_NAME.exec(name)?.[1];
    if (!number) {
      addError(name, 'file name must look like 006_short_name.sql');
      continue;
    }

    if (nameByNumber.has(number)) {
      addError(name, `number ${number} is already used by ${nameByNumber.get(number)}`);
    } else {
      nameByNumber.set(number, name);
    }

    const accepted = acceptedChecksums(content);
    if (recorded.has(name)) {
      if (accepted.has(recorded.get(name))) applied.push(name);
      else addError(name, 'content changed after it was applied; restore the file and add a new migration');
      continue;
    }

    const sameContent = [...recorded].filter(([, sha256]) => accepted.has(sha256)).map(([key]) => key);
    const renamedFrom = sameContent.find((key) => missing.has(key));
    if (renamedFrom) {
      missing.delete(renamedFrom);
      addError(name, `looks like ${renamedFrom} renamed after it was applied; restore the old name`);
    } else if (sameContent.length > 0) {
      addError(name, `has the same content as ${sameContent[0]}, which is already applied`);
    } else if (lastApplied && number < lastApplied.slice(0, 3)) {
      addError(name, `is new but comes before ${lastApplied}, which is already applied; use a higher number`);
    } else {
      pending.push({ name, sql: toLf(content), sha256: checksum(content) });
    }
  }

  for (const name of missing) addError(name, 'was applied but the file is missing; restore it');

  return { applied, pending, errors };
}
