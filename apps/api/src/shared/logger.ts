// One JSON object per line. Never log request bodies, query strings, cookies, tokens or database error messages.

type Fields = Record<string, string | number | boolean | undefined>;

function write(stream: NodeJS.WriteStream, level: 'info' | 'error', event: string, fields: Fields): void {
  stream.write(`${JSON.stringify({ time: new Date().toISOString(), level, event, ...fields })}\n`);
}

export function logInfo(event: string, fields: Fields = {}): void {
  write(process.stdout, 'info', event, fields);
}

interface ErrorDetails {
  code?: unknown;
  severity?: unknown;
  constraint?: unknown;
  table?: unknown;
}

const asText = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

/** Only where the code failed, without the message. */
function stackFrames(error: Error): string | undefined {
  return error.stack?.split('\n').filter((line) => /^\s+at /.test(line)).join('\n');
}

export function logError(event: string, error: unknown, fields: Fields = {}): void {
  const known = error instanceof Error ? error : new Error('A value that is not an Error was thrown');
  const { code, severity, constraint, table } = known as ErrorDetails;
  // Only PostgreSQL errors have a severity. Their message and detail can repeat the value a user sent.
  const fromDatabase = typeof severity === 'string';
  write(process.stderr, 'error', event, {
    ...fields,
    code: asText(code),
    constraint: asText(constraint),
    table: asText(table),
    stack: fromDatabase ? stackFrames(known) : known.stack,
  });
}
