import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const seedPath = fileURLToPath(new URL('../seeds/002_organization_pipeline_provisioning.sql', import.meta.url));
const seedSql = await readFile(seedPath, 'utf8');
const sourceToken = ":'organization_id'::uuid";
const parameterizedSql = seedSql.replaceAll(sourceToken, '$1::uuid');

if (parameterizedSql === seedSql || (seedSql.split(sourceToken).length - 1) !== 7) {
  throw new Error('Organization pipeline seed must contain exactly seven organization_id references.');
}

/**
 * Call with the transaction client that creates the Organization and its initial Owner.
 * This function deliberately does not BEGIN or COMMIT; provisioning stays atomic with its caller.
 */
export async function provisionOrganizationPipeline(transactionClient, organizationId) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
    throw new TypeError('organizationId must be a UUID.');
  }

  return transactionClient.query(parameterizedSql, [organizationId]);
}
