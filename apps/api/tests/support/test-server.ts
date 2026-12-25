// The real application (createApp) on a random local port, connected as the restricted API role.
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../../src/app.js';
import type { Config } from '../../src/config.js';
import { createPool } from '../../src/shared/database/database.js';

export const TEST_ORIGIN = 'http://localhost:5173';
export const TEST_SUPPORT_CONTACT = 'support@recruitflow.test';
export const TEST_FILE_URL_SECRET = 'integration-test-secret-0123456789abcdef';

export interface TestServer {
  baseUrl: string;
  /** Where the development mailer writes this server's emails (T4-1). */
  mailDir: string;
  /** Folder of the local file storage of this server (T6-5). */
  fileDir: string;
  close(): Promise<void>;
}

export async function startTestServer(appDatabaseUrl: string): Promise<TestServer> {
  const pool = createPool(appDatabaseUrl);
  const mailDir = await mkdtemp(path.join(tmpdir(), 'rf-test-mail-'));
  const fileDir = await mkdtemp(path.join(tmpdir(), 'rf-test-files-'));
  const config: Config = {
    environment: 'test',
    port: 0,
    databaseUrl: appDatabaseUrl,
    webOrigins: [TEST_ORIGIN],
    supportContact: TEST_SUPPORT_CONTACT,
    devMailDir: mailDir,
    fileStorageDir: fileDir,
    fileUrlSecret: TEST_FILE_URL_SECRET,
  };
  const server: Server = createApp({ pool, config }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    mailDir,
    fileDir,
    close: async () => {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await pool.end();
      await rm(mailDir, { recursive: true, force: true });
      await rm(fileDir, { recursive: true, force: true });
    },
  };
}
