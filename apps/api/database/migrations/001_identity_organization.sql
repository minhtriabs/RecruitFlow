-- TABLE users
CREATE TABLE users (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 email VARCHAR(254) NOT NULL,
 password_hash TEXT NOT NULL,
 display_name VARCHAR(150) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'active',
 email_verified_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_users_email UNIQUE(email),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_users_email CHECK(email=lower(btrim(email)) AND email<>''),
 CONSTRAINT ck_users_password CHECK(btrim(password_hash)<>''),
 CONSTRAINT ck_users_display_name CHECK(btrim(display_name)<>''),
 CONSTRAINT ck_users_status CHECK(status IN ('active','suspended'))
);
COMMENT ON TABLE users IS 'Customer identity; Platform Admin identity is separate.';

-- TABLE organizations
CREATE TABLE organizations (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 name VARCHAR(150) NOT NULL,
 slug VARCHAR(100) NOT NULL,
 timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
 status VARCHAR(20) NOT NULL DEFAULT 'active',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_organizations_slug UNIQUE(slug),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_organizations_name CHECK(btrim(name)<>''),
 CONSTRAINT ck_organizations_slug CHECK(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 CONSTRAINT ck_organizations_timezone CHECK(btrim(timezone)<>''),
 CONSTRAINT ck_organizations_status CHECK(status IN ('active','suspended','terminated'))
);
COMMENT ON TABLE organizations IS 'Tenant root; slug is immutable after creation in V1.';

-- TABLE user_sessions
CREATE TABLE user_sessions (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL,
 token_hash BYTEA NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 idle_expires_at TIMESTAMPTZ NOT NULL,
 absolute_expires_at TIMESTAMPTZ NOT NULL,
 revoked_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_user_sessions_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_user_sessions_token_hash UNIQUE(token_hash),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_user_sessions_hash CHECK(octet_length(token_hash)=32),
 CONSTRAINT ck_user_sessions_expiry CHECK(created_at<idle_expires_at AND idle_expires_at<=absolute_expires_at),
 CONSTRAINT ck_user_sessions_last_seen CHECK(last_seen_at>=created_at),
 CONSTRAINT ck_user_sessions_revoked CHECK(revoked_at IS NULL OR revoked_at>=created_at)
);
CREATE INDEX idx_user_sessions_active_user ON user_sessions(user_id,created_at DESC) WHERE revoked_at IS NULL;
COMMENT ON TABLE user_sessions IS 'Server-side session; only SHA-256 token digest is stored.';

-- TABLE organization_memberships
CREATE TABLE organization_memberships (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 user_id UUID NOT NULL,
 role VARCHAR(30) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'active',
 joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 removed_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_memberships_org FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE RESTRICT,
 CONSTRAINT fk_memberships_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_memberships_org_user UNIQUE(organization_id,user_id),
 CONSTRAINT uq_memberships_org_id UNIQUE(organization_id,id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_memberships_role CHECK(role IN ('owner','admin','recruiter','hiring_manager','interviewer','viewer')),
 CONSTRAINT ck_memberships_status CHECK(status IN ('active','suspended','removed')),
 CONSTRAINT ck_memberships_removed CHECK((status='removed' AND removed_at IS NOT NULL) OR (status<>'removed' AND removed_at IS NULL))
);
CREATE INDEX idx_memberships_user_status ON organization_memberships(user_id,status);
CREATE INDEX idx_memberships_org_status ON organization_memberships(organization_id,status);
CREATE UNIQUE INDEX uq_memberships_active_owner ON organization_memberships(organization_id) WHERE role='owner' AND status='active';
COMMENT ON TABLE organization_memberships IS 'One role per User per Organization; exactly one active Owner is a transactional invariant.';

-- TABLE permissions
CREATE TABLE permissions (
 permission_key VARCHAR(120) PRIMARY KEY,
 description TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_permissions_key CHECK(btrim(permission_key)<>''),
 CONSTRAINT ck_permissions_description CHECK(btrim(description)<>'')
);
COMMENT ON TABLE permissions IS 'Global fixed permission catalog; Platform Admin permissions are separate.';

-- TABLE role_permissions
CREATE TABLE role_permissions (
 role VARCHAR(30) NOT NULL,
 permission_key VARCHAR(120) NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CONSTRAINT pk_role_permissions PRIMARY KEY(role,permission_key),
-- FOREIGN KEYS
 CONSTRAINT fk_role_permissions_permission FOREIGN KEY(permission_key) REFERENCES permissions(permission_key) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_role_permissions_role CHECK(role IN ('owner','admin','recruiter','hiring_manager','interviewer','viewer'))
);
CREATE INDEX idx_role_permissions_permission ON role_permissions(permission_key);
COMMENT ON TABLE role_permissions IS 'Fixed V1 role-to-permission mapping.';

-- TABLE invitations
CREATE TABLE invitations (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 email VARCHAR(254) NOT NULL,
 role VARCHAR(30) NOT NULL,
 token_hash BYTEA NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'pending',
 invited_by_membership_id UUID NOT NULL,
 accepted_by_user_id UUID,
 expires_at TIMESTAMPTZ NOT NULL,
 accepted_at TIMESTAMPTZ,
 declined_at TIMESTAMPTZ,
 revoked_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_invitations_org FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE RESTRICT,
 CONSTRAINT fk_invitations_inviter FOREIGN KEY(organization_id,invited_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_invitations_accepted_user FOREIGN KEY(accepted_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_invitations_token_hash UNIQUE(token_hash),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_invitations_email CHECK(email=lower(btrim(email)) AND email<>''),
 CONSTRAINT ck_invitations_hash CHECK(octet_length(token_hash)=32),
 CONSTRAINT ck_invitations_role CHECK(role IN ('admin','recruiter','hiring_manager','interviewer','viewer')),
 CONSTRAINT ck_invitations_status CHECK(status IN ('pending','accepted','declined','revoked','expired')),
 CONSTRAINT ck_invitations_expiry CHECK(expires_at>created_at),
 CONSTRAINT ck_invitations_state CHECK(
  (status='pending' AND accepted_at IS NULL AND declined_at IS NULL AND revoked_at IS NULL) OR
  (status='accepted' AND accepted_at IS NOT NULL AND accepted_by_user_id IS NOT NULL AND declined_at IS NULL AND revoked_at IS NULL) OR
  (status='declined' AND declined_at IS NOT NULL AND accepted_at IS NULL AND revoked_at IS NULL) OR
  (status='revoked' AND revoked_at IS NOT NULL AND accepted_at IS NULL AND declined_at IS NULL) OR
  (status='expired' AND accepted_at IS NULL AND declined_at IS NULL AND revoked_at IS NULL)
 )
);
CREATE UNIQUE INDEX uq_invitations_pending_email ON invitations(organization_id,email) WHERE status='pending';
CREATE INDEX idx_invitations_org_status ON invitations(organization_id,status);
CREATE INDEX idx_invitations_email_status ON invitations(email,status);
COMMENT ON TABLE invitations IS 'Single-use invite; token digest only; 7-day expiry enforced by application/job.';


-- Enforce immutable Organization slug at database boundary in V1.
CREATE OR REPLACE FUNCTION prevent_organization_slug_change()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.slug IS DISTINCT FROM OLD.slug THEN
  RAISE EXCEPTION 'Organization slug is immutable in V1' USING ERRCODE='55000';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER trg_organizations_slug_immutable
BEFORE UPDATE OF slug ON organizations
FOR EACH ROW EXECUTE FUNCTION prevent_organization_slug_change();
