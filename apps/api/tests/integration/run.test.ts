// The only entry of the integration tests (pnpm test:api): one disposable database and one server for the run,
// then the suites in the order of WF-06. Always drops the database, also when a test fails.
import '../support/env.js';
import { after, before } from 'node:test';
import { setContext } from '../support/context.js';
import { createTestDatabase, type TestDatabase } from '../support/test-database.js';
import { startTestServer, type TestServer } from '../support/test-server.js';
import { registerOrganizationConcurrencyTests } from './organization-concurrency.suite.js';
import { registerOrganizationTests } from './organizations.suite.js';
import { registerPermissionTests } from './permissions.suite.js';
import { registerFrameTests } from './frame.suite.js';
import { registerApplicationTests } from './applications.suite.js';
import { registerCandidateFileTests } from './candidate-files.suite.js';
import { registerCandidateTests } from './candidates.suite.js';
import { registerDashboardTests } from './dashboard.suite.js';
import { registerInvitationTests } from './invitations.suite.js';
import { registerJobTests } from './jobs.suite.js';
import { registerMemberTests } from './members.suite.js';
import { registerPipelineStageTests } from './pipeline-stages.suite.js';
import { registerSessionTests } from './sessions.suite.js';
import { registerZoneCTests } from './zone-c.suite.js';

let database: TestDatabase | undefined;
let server: TestServer | undefined;

before(async () => {
  database = await createTestDatabase();
  server = await startTestServer(database.appUrl);
  setContext({ baseUrl: server.baseUrl, db: database.migrator, databaseName: database.name, appUrl: database.appUrl, mailDir: server.mailDir, fileDir: server.fileDir });
});

after(async () => {
  setContext(undefined);
  await server?.close();
  await database?.drop();
});

registerSessionTests();
registerZoneCTests();
registerPermissionTests();
registerOrganizationTests();
registerOrganizationConcurrencyTests();
registerMemberTests();
registerInvitationTests();
registerJobTests();
registerPipelineStageTests();
registerCandidateTests();
registerCandidateFileTests();
registerApplicationTests();
registerDashboardTests();
registerFrameTests();
