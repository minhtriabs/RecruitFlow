# Example: Tenant Isolation

This is an illustrative design example, not an approved RecruitFlow migration.

## Invariant
An application may reference only a candidate and a job belonging to the same organization.

## Proposed DDL pattern
```sql
CREATE TABLE candidates (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL,
  full_name text NOT NULL,
  CONSTRAINT candidates_org_id_id_key
    UNIQUE (organization_id, id)
);

CREATE TABLE jobs (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL,
  title text NOT NULL,
  CONSTRAINT jobs_org_id_id_key
    UNIQUE (organization_id, id)
);

CREATE TABLE applications (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL,
  candidate_id uuid NOT NULL,
  job_id uuid NOT NULL,
  CONSTRAINT applications_candidate_same_org_fk
    FOREIGN KEY (organization_id, candidate_id)
    REFERENCES candidates (organization_id, id),
  CONSTRAINT applications_job_same_org_fk
    FOREIGN KEY (organization_id, job_id)
    REFERENCES jobs (organization_id, id)
);
```

## What this protects
- An application row cannot reference a candidate under a different `organization_id`.
- An application row cannot reference a job under a different `organization_id`.

## What this does not protect
- It does not authorize a user to access the application.
- It does not ensure every query includes tenant scope.
- It does not protect unmodeled tables, exports, background jobs, or external storage.
- It does not establish that the production schema contains these constraints.

## Verification outline
1. Create Organization A and B.
2. Create Candidate A and Job A under A.
3. Attempt an Application under A referencing Candidate B.
4. Expect FK violation and no persisted application.
5. Repeat for cross-tenant Job reference.
6. Inspect actual constraint definitions in the target database.
7. Separately test application authorization and tenant-scoped read/write queries.
