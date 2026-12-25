import { tmpdir } from 'node:os';
import path from 'node:path';
import { z } from 'zod';

const postgresUrl = z.url({ protocol: /^postgres(ql)?$/, error: 'must be a postgresql:// URL' });

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  // The restricted runtime role. DATABASE_URL belongs to the migration scripts and is never used here.
  API_DATABASE_URL: postgresUrl,
  // One or more browser origins, separated by commas.
  WEB_ORIGIN: z.string().transform((value) => value.split(',').map((origin) => origin.trim())).pipe(
    z.array(z.url({ protocol: /^https?$/ }).refine((value) => new URL(value).origin === value, 'must be an origin without a path')).min(1),
  ),
  // RecruitFlow's own support address, shown to the Owner of a suspended organization (OR-06, T3-1).
  SUPPORT_CONTACT: z.string().trim().min(1, 'must not be empty').max(200),
  // Development mailer (T4-1): each email is written as a file here. No email provider exists yet (Q-02).
  DEV_MAIL_DIR: z.string().trim().min(1).optional(),
  // Local file storage (T6-5): candidate files are written under this folder. No S3 driver exists yet (Q-11).
  FILE_STORAGE_DIR: z.string().trim().min(1).optional(),
  // Signs the short download links of the local storage (T6-6). A long random value, never shared.
  FILE_URL_SECRET: z.string().min(32, 'must be at least 32 characters'),
});

export interface Config {
  environment: 'development' | 'test' | 'production';
  port: number;
  databaseUrl: string;
  webOrigins: readonly string[];
  supportContact: string;
  /** Where the development mailer writes emails; production has no mailer yet and refuses to start (T4-1). */
  devMailDir: string;
  /** Folder of the local file storage (T6-5); production has no S3 driver yet and refuses to start. */
  fileStorageDir: string;
  /** HMAC key of the local download links (T6-6). */
  fileUrlSecret: string;
}

export function loadConfig(environment: NodeJS.ProcessEnv): Config {
  const result = environmentSchema.safeParse(environment);
  if (!result.success) {
    // Names and reasons only: a value may contain a password.
    const problems = result.error.issues.map((issue) => `${issue.path[0]?.toString() ?? 'environment'}: ${issue.message}`);
    throw new Error(`Invalid configuration. ${problems.join('; ')}`);
  }
  const { NODE_ENV, API_PORT, API_DATABASE_URL, WEB_ORIGIN, SUPPORT_CONTACT, DEV_MAIL_DIR, FILE_STORAGE_DIR, FILE_URL_SECRET } = result.data;
  if (NODE_ENV === 'production') {
    // Development-only providers must not serve production: invitations need an email provider (Q-02, T4-1),
    // candidate files need private S3-compatible storage (Q-11, T6-5).
    throw new Error(
      'Invalid configuration. Email: no email provider is configured for production (Q-02); '
      + 'File storage: no S3 storage is configured for production (Q-11).',
    );
  }
  return {
    environment: NODE_ENV, port: API_PORT, databaseUrl: API_DATABASE_URL, webOrigins: WEB_ORIGIN, supportContact: SUPPORT_CONTACT,
    devMailDir: DEV_MAIL_DIR ?? path.join(tmpdir(), 'recruitflow-mail'),
    fileStorageDir: FILE_STORAGE_DIR ?? path.join(tmpdir(), 'recruitflow-files'),
    fileUrlSecret: FILE_URL_SECRET,
  };
}
