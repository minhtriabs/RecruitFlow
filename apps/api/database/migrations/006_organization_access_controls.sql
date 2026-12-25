-- Billing access, suspension reasons, first overdue grace. Design approved by the Project Owner on 2026-12-04.
-- Quyền billing, lý do tạm ngưng, ân hạn khi quá hạn lần đầu. Project Owner duyệt thiết kế ngày 2026-12-04.
-- Design / Thiết kế: ../proposals/006_schema_proposal.md
-- The migration runner provides the transaction. / Script migrate đã tạo transaction.

-- EN: Stop instead of inventing a reason for organizations that are already suspended.
-- VI: Dừng lại thay vì tự đặt lý do cho tổ chức đang bị tạm ngưng.
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM organizations WHERE status='suspended') THEN
  RAISE EXCEPTION 'Suspended organizations exist; record their suspension reasons before migration 006';
 END IF;
END;
$$;

-- TABLE billing_access_grants
-- EN: One row is one "Manage billing" switch for one Organization Admin.
-- VI: Mỗi dòng là một lần bật "Manage billing" cho một Organization Admin.
CREATE TABLE billing_access_grants (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 membership_id UUID NOT NULL,
 granted_by_membership_id UUID NOT NULL,
 granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 revoked_by_membership_id UUID,
 revoked_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_billing_access_member FOREIGN KEY(organization_id,membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_billing_access_granter FOREIGN KEY(organization_id,granted_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_billing_access_revoker FOREIGN KEY(organization_id,revoked_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_billing_access_not_self CHECK(membership_id<>granted_by_membership_id),
 CONSTRAINT ck_billing_access_revoked CHECK(revoked_at IS NULL OR revoked_at>=granted_at),
 CONSTRAINT ck_billing_access_revoker CHECK(revoked_by_membership_id IS NULL OR revoked_at IS NOT NULL)
);
CREATE UNIQUE INDEX uq_billing_access_active ON billing_access_grants(organization_id,membership_id) WHERE revoked_at IS NULL;
COMMENT ON TABLE billing_access_grants IS 'Per-member billing access granted by the Organization Owner; rows are revoked, never deleted.';

-- TABLE organization_suspensions
-- EN: Why an organization is suspended. Overdue payment is not recorded here; it belongs to subscriptions.
-- VI: Lý do tổ chức bị tạm ngưng. Quá hạn thanh toán không ghi ở đây mà thuộc subscriptions.
CREATE TABLE organization_suspensions (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 reason_code VARCHAR(40) NOT NULL,
 owner_message TEXT NOT NULL,
 suspended_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 lifted_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_org_suspensions_org FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_org_suspensions_reason CHECK(reason_code IN ('policy_violation','contract_violation','other')),
 CONSTRAINT ck_org_suspensions_message CHECK(btrim(owner_message)<>''),
 CONSTRAINT ck_org_suspensions_lifted CHECK(lifted_at IS NULL OR lifted_at>=suspended_at)
);
CREATE UNIQUE INDEX uq_org_suspensions_active ON organization_suspensions(organization_id) WHERE lifted_at IS NULL;
COMMENT ON TABLE organization_suspensions IS 'Suspension history; owner_message is shown to the Organization Owner only.';

-- TABLE overdue_extensions
-- EN: The grace days given the first time an organization is overdue. UNIQUE means once per organization, ever.
-- VI: Số ngày ân hạn khi tổ chức quá hạn lần đầu. UNIQUE nghĩa là mỗi tổ chức chỉ được một lần.
CREATE TABLE overdue_extensions (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 subscription_id UUID NOT NULL,
 starts_at TIMESTAMPTZ NOT NULL,
 ends_at TIMESTAMPTZ NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_overdue_extensions_subscription FOREIGN KEY(organization_id,subscription_id) REFERENCES subscriptions(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_overdue_extensions_org UNIQUE(organization_id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_overdue_extensions_period CHECK(ends_at>starts_at)
);
COMMENT ON TABLE overdue_extensions IS 'One-time extension for the first overdue period of an Organization.';

-- EN: Every Organization Admin loses default billing management. The seed must change too, or it restores these rows.
-- VI: Mọi Organization Admin mất quyền quản lý billing mặc định. Phải sửa cả seed, nếu không seed sẽ cấp lại.
DELETE FROM role_permissions
WHERE role='admin' AND permission_key IN ('subscription.manage','payment.manage');
