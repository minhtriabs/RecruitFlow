// fetch with the session cookie and Origin set explicitly; no cookie jar, so every request says what it sends.
import { SESSION_COOKIE } from '../../src/modules/auth/index.js';
import { context } from './context.js';
import { TEST_ORIGIN } from './test-server.js';

export interface CallOptions {
  token?: string;
  /** A JSON value, or a raw string sent as is (with `contentType`). */
  body?: unknown;
  rawBody?: string;
  /** A multipart body (CF-01); fetch sets the Content-Type with its boundary. */
  form?: FormData;
  contentType?: string;
  /** false: no Origin header; a string: that Origin. Default: the allowed web origin. */
  origin?: false | string;
  cookie?: string;
}

export interface CallResult {
  status: number;
  headers: Headers;
  // The parsed JSON body, typed loosely on purpose: tests assert on its shape.
  json: any;
  /** The raw body, for answers that are not JSON (CF-04). */
  bytes: Buffer;
}

export async function call(method: string, path: string, options: CallOptions = {}): Promise<CallResult> {
  const headers: Record<string, string> = {};
  if (options.origin !== false) headers.Origin = options.origin ?? TEST_ORIGIN;
  if (options.token !== undefined) headers.Cookie = `${SESSION_COOKIE}=${options.token}`;
  if (options.cookie !== undefined) headers.Cookie = options.cookie;
  let body: string | FormData | undefined;
  if (options.form !== undefined) {
    body = options.form;
  } else if (options.rawBody !== undefined) {
    body = options.rawBody;
    headers['Content-Type'] = options.contentType ?? 'text/plain';
  } else if (options.body !== undefined) {
    body = JSON.stringify(options.body);
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(`${context().baseUrl}${path}`, { method, headers, ...(body !== undefined && { body }) });
  const isJson = (response.headers.get('content-type') ?? '').includes('application/json');
  const bytes = Buffer.from(await response.arrayBuffer());
  const text = bytes.toString('utf8');
  return { status: response.status, headers: response.headers, json: isJson && text ? JSON.parse(text) : undefined, bytes };
}

/** The session token of a Set-Cookie answer, or undefined. */
export function sessionTokenOf(result: CallResult): string | undefined {
  const match = (result.headers.get('set-cookie') ?? '').match(new RegExp(`${SESSION_COOKIE}=([^;]*)`));
  return match?.[1] || undefined;
}
