-- TABLE audit_logs
CREATE TABLE audit_logs (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID,
 actor_type VARCHAR(30) NOT NULL,
 actor_id UUID,
 action VARCHAR(120) NOT NULL,
 resource_type VARCHAR(80),
 resource_id UUID,
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
 correlation_id UUID,
 ip_address INET,
 user_agent TEXT,
 occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_audit_logs_org FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_audit_logs_actor CHECK(actor_type IN ('customer_user','platform_admin','system')),
 CONSTRAINT ck_audit_logs_action CHECK(btrim(action)<>''),
 CONSTRAINT ck_audit_logs_resource_pair CHECK((resource_type IS NULL AND resource_id IS NULL) OR (resource_type IS NOT NULL AND btrim(resource_type)<>'' AND resource_id IS NOT NULL)),
 CONSTRAINT ck_audit_logs_metadata CHECK(jsonb_typeof(metadata)='object')
);
CREATE INDEX idx_audit_logs_org_time ON audit_logs(organization_id,occurred_at DESC);
CREATE INDEX idx_audit_logs_actor_time ON audit_logs(actor_type,actor_id,occurred_at DESC);
CREATE INDEX idx_audit_logs_resource_time ON audit_logs(resource_type,resource_id,occurred_at DESC);
CREATE INDEX idx_audit_logs_correlation ON audit_logs(correlation_id) WHERE correlation_id IS NOT NULL;
COMMENT ON TABLE audit_logs IS 'Raw append-only audit events. actor_id is polymorphic across separate identity domains.';


-- Raw audit events are append-only in V1.
CREATE OR REPLACE FUNCTION reject_audit_log_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Audit log records are append-only' USING ERRCODE='55000';
END;
$$;
CREATE TRIGGER trg_audit_logs_append_only
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION reject_audit_log_mutation();
