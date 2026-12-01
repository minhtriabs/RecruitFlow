-- TABLE pipeline_stages
CREATE TABLE pipeline_stages (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 stage_key VARCHAR(60) NOT NULL,
 name VARCHAR(100) NOT NULL,
 position INTEGER NOT NULL,
 stage_type VARCHAR(20) NOT NULL DEFAULT 'active',
 is_default BOOLEAN NOT NULL DEFAULT FALSE,
 is_active BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_pipeline_stages_organization FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_pipeline_stages_org_id UNIQUE(organization_id,id),
 CONSTRAINT uq_pipeline_stages_org_key UNIQUE(organization_id,stage_key),
 CONSTRAINT uq_pipeline_stages_position UNIQUE(organization_id,position),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_pipeline_stages_type CHECK(stage_type IN ('active','rejected','withdrawn','hired')),
 CONSTRAINT ck_pipeline_stages_position CHECK(position>=0),
 CONSTRAINT ck_pipeline_stages_key CHECK(btrim(stage_key)<>''),
 CONSTRAINT ck_pipeline_stages_name CHECK(btrim(name)<>'')
);
CREATE UNIQUE INDEX uq_pipeline_stages_default ON pipeline_stages(organization_id) WHERE is_default;
CREATE INDEX idx_pipeline_stages_org_active_position ON pipeline_stages(organization_id,is_active,position);
COMMENT ON TABLE pipeline_stages IS 'Organization-wide configurable pipeline; default stages are provisioned per Organization.';

-- TABLE jobs
CREATE TABLE jobs (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 title VARCHAR(180) NOT NULL,
 description TEXT,
 employment_type VARCHAR(30) NOT NULL,
 workplace_type VARCHAR(20) NOT NULL,
 location VARCHAR(180),
 headcount INTEGER NOT NULL DEFAULT 1,
 salary_min BIGINT,
 salary_max BIGINT,
 salary_currency CHAR(3) NOT NULL DEFAULT 'VND',
 status VARCHAR(20) NOT NULL DEFAULT 'draft',
 opened_at TIMESTAMPTZ,
 closed_at TIMESTAMPTZ,
 cancelled_at TIMESTAMPTZ,
 created_by_membership_id UUID NOT NULL,
 updated_by_membership_id UUID NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_jobs_organization FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE RESTRICT,
 CONSTRAINT fk_jobs_creator FOREIGN KEY(organization_id,created_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_jobs_updater FOREIGN KEY(organization_id,updated_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_jobs_org_id UNIQUE(organization_id,id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_jobs_title CHECK(btrim(title)<>''),
 CONSTRAINT ck_jobs_employment CHECK(employment_type IN ('full_time','part_time','contract','internship','freelance')),
 CONSTRAINT ck_jobs_workplace CHECK(workplace_type IN ('onsite','hybrid','remote')),
 CONSTRAINT ck_jobs_headcount CHECK(headcount>0),
 CONSTRAINT ck_jobs_salary CHECK((salary_min IS NULL OR salary_min>=0) AND (salary_max IS NULL OR salary_max>=0) AND (salary_min IS NULL OR salary_max IS NULL OR salary_min<=salary_max)),
 CONSTRAINT ck_jobs_currency CHECK(salary_currency='VND'),
 CONSTRAINT ck_jobs_status CHECK(status IN ('draft','open','paused','closed','cancelled')),
 CONSTRAINT ck_jobs_version CHECK(version>0),
 CONSTRAINT ck_jobs_terminal_timestamps CHECK((status<>'closed' OR closed_at IS NOT NULL) AND (status<>'cancelled' OR cancelled_at IS NOT NULL))
);
CREATE INDEX idx_jobs_org_status_created ON jobs(organization_id,status,created_at DESC);
CREATE INDEX idx_jobs_org_updated ON jobs(organization_id,updated_at DESC);
COMMENT ON TABLE jobs IS 'Organization-owned job requisition; closed/cancelled are terminal in V1.';

-- TABLE candidates
CREATE TABLE candidates (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 full_name VARCHAR(180) NOT NULL,
 email VARCHAR(254),
 phone VARCHAR(40),
 location VARCHAR(180),
 summary TEXT,
 notes TEXT,
 status VARCHAR(20) NOT NULL DEFAULT 'active',
 created_by_membership_id UUID NOT NULL,
 updated_by_membership_id UUID NOT NULL,
 archived_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_candidates_organization FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE RESTRICT,
 CONSTRAINT fk_candidates_creator FOREIGN KEY(organization_id,created_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_candidates_updater FOREIGN KEY(organization_id,updated_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_candidates_org_id UNIQUE(organization_id,id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_candidates_name CHECK(btrim(full_name)<>''),
 CONSTRAINT ck_candidates_email CHECK(email IS NULL OR (email=lower(btrim(email)) AND email<>'')),
 CONSTRAINT ck_candidates_status CHECK(status IN ('active','archived')),
 CONSTRAINT ck_candidates_archive CHECK((status='archived' AND archived_at IS NOT NULL) OR (status='active' AND archived_at IS NULL))
);
CREATE INDEX idx_candidates_org_status_created ON candidates(organization_id,status,created_at DESC);
CREATE INDEX idx_candidates_org_email ON candidates(organization_id,email) WHERE email IS NOT NULL;
CREATE INDEX idx_candidates_org_name ON candidates(organization_id,full_name);
COMMENT ON TABLE candidates IS 'Tenant-local candidate profile; not a User; email/phone are not unique.';

-- TABLE candidate_files
CREATE TABLE candidate_files (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 candidate_id UUID NOT NULL,
 storage_provider VARCHAR(40) NOT NULL,
 storage_key TEXT NOT NULL,
 original_file_name VARCHAR(255) NOT NULL,
 mime_type VARCHAR(120) NOT NULL,
 size_bytes BIGINT NOT NULL,
 uploaded_by_membership_id UUID NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'active',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 deleted_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_candidate_files_candidate FOREIGN KEY(organization_id,candidate_id) REFERENCES candidates(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_candidate_files_uploader FOREIGN KEY(organization_id,uploaded_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_candidate_files_storage UNIQUE(storage_provider,storage_key),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_candidate_files_size CHECK(size_bytes>0),
 CONSTRAINT ck_candidate_files_status CHECK(status IN ('active','deleted')),
 CONSTRAINT ck_candidate_files_deleted CHECK((status='deleted' AND deleted_at IS NOT NULL) OR (status='active' AND deleted_at IS NULL))
);
CREATE INDEX idx_candidate_files_candidate ON candidate_files(organization_id,candidate_id,created_at DESC);
COMMENT ON TABLE candidate_files IS 'Candidate file metadata; binary content lives in object storage.';

-- TABLE job_assignments
CREATE TABLE job_assignments (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 job_id UUID NOT NULL,
 membership_id UUID NOT NULL,
 assigned_by_membership_id UUID NOT NULL,
 assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 revoked_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_job_assignments_job FOREIGN KEY(organization_id,job_id) REFERENCES jobs(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_job_assignments_member FOREIGN KEY(organization_id,membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_job_assignments_assigner FOREIGN KEY(organization_id,assigned_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_job_assignments_revoked CHECK(revoked_at IS NULL OR revoked_at>=assigned_at)
);
CREATE UNIQUE INDEX uq_job_assignments_active ON job_assignments(organization_id,job_id,membership_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_job_assignments_member_active ON job_assignments(organization_id,membership_id,job_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_job_assignments_job_active ON job_assignments(organization_id,job_id,membership_id) WHERE revoked_at IS NULL;
COMMENT ON TABLE job_assignments IS 'Typed Job-to-Membership assignment with revocation history.';

-- TABLE applications
CREATE TABLE applications (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 job_id UUID NOT NULL,
 candidate_id UUID NOT NULL,
 stage_id UUID NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'active',
 source VARCHAR(60),
 applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_by_membership_id UUID NOT NULL,
 updated_by_membership_id UUID NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_applications_job FOREIGN KEY(organization_id,job_id) REFERENCES jobs(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_applications_candidate FOREIGN KEY(organization_id,candidate_id) REFERENCES candidates(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_applications_stage FOREIGN KEY(organization_id,stage_id) REFERENCES pipeline_stages(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_applications_creator FOREIGN KEY(organization_id,created_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_applications_updater FOREIGN KEY(organization_id,updated_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_applications_org_id UNIQUE(organization_id,id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_applications_status CHECK(status IN ('active','rejected','withdrawn','hired')),
 CONSTRAINT ck_applications_version CHECK(version>0),
 CONSTRAINT ck_applications_source CHECK(source IS NULL OR btrim(source)<>'')
);
CREATE UNIQUE INDEX uq_applications_one_active ON applications(organization_id,job_id,candidate_id) WHERE status='active';
CREATE INDEX idx_applications_org_job_status ON applications(organization_id,job_id,status,created_at DESC);
CREATE INDEX idx_applications_org_candidate ON applications(organization_id,candidate_id,created_at DESC);
CREATE INDEX idx_applications_org_stage ON applications(organization_id,stage_id,created_at DESC);
COMMENT ON TABLE applications IS 'Application connecting one Candidate to one Job; reapplication after rejection/withdrawal creates a new row.';

-- TABLE application_stage_history
CREATE TABLE application_stage_history (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 application_id UUID NOT NULL,
 from_stage_id UUID,
 to_stage_id UUID NOT NULL,
 changed_by_membership_id UUID NOT NULL,
 reason TEXT,
 changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_stage_history_application FOREIGN KEY(organization_id,application_id) REFERENCES applications(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_stage_history_from FOREIGN KEY(organization_id,from_stage_id) REFERENCES pipeline_stages(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_stage_history_to FOREIGN KEY(organization_id,to_stage_id) REFERENCES pipeline_stages(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_stage_history_actor FOREIGN KEY(organization_id,changed_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_stage_history_distinct CHECK(from_stage_id IS NULL OR from_stage_id<>to_stage_id)
);
CREATE INDEX idx_stage_history_application_time ON application_stage_history(organization_id,application_id,changed_at DESC);
CREATE INDEX idx_stage_history_actor_time ON application_stage_history(organization_id,changed_by_membership_id,changed_at DESC);
COMMENT ON TABLE application_stage_history IS 'Append-only pipeline history; initial transition has NULL from_stage_id.';


-- Application stage history is append-only in V1.
CREATE OR REPLACE FUNCTION reject_application_stage_history_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Application stage history is append-only' USING ERRCODE='55000';
END;
$$;
CREATE TRIGGER trg_application_stage_history_append_only
BEFORE UPDATE OR DELETE ON application_stage_history
FOR EACH ROW EXECUTE FUNCTION reject_application_stage_history_mutation();
