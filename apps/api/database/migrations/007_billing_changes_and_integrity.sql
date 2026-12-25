-- Billing changes, free trial, role ranks, data integrity. Design approved by the Project Owner on 2026-12-04.
-- Đổi gói, dùng thử, thứ bậc role, toàn vẹn dữ liệu. Project Owner duyệt thiết kế ngày 2026-12-04.
-- Design / Thiết kế: ../proposals/FINAL_DATABASE_DESIGN.md
-- EN: tier_rank and purpose have no default, so this stops if plans or invoices already have rows.
-- VI: tier_rank và purpose không có giá trị mặc định, nên sẽ dừng nếu plans hoặc invoices đã có dữ liệu.

-- F1. PIPELINE STAGES AND APPLICATIONS
-- EN: At most one hired, rejected and withdrawn stage; those stages and the default stage stay enabled.
-- VI: Tối đa một stage hired, rejected, withdrawn; các stage này và stage mặc định luôn bật.
CREATE UNIQUE INDEX uq_pipeline_stages_terminal ON pipeline_stages(organization_id,stage_type) WHERE stage_type<>'active';
ALTER TABLE pipeline_stages
 ADD CONSTRAINT ck_pipeline_stages_terminal_enabled CHECK(stage_type='active' OR is_active),
 ADD CONSTRAINT ck_pipeline_stages_default CHECK(NOT is_default OR (stage_type='active' AND is_active)),
 ADD CONSTRAINT uq_pipeline_stages_org_id_type UNIQUE(organization_id,id,stage_type);

-- EN: An application's status must equal the type of its stage. Replaces fk_applications_stage.
-- VI: Status của hồ sơ phải bằng loại của stage. Thay cho fk_applications_stage.
ALTER TABLE applications
 DROP CONSTRAINT fk_applications_stage,
 ADD CONSTRAINT fk_applications_stage_status FOREIGN KEY(organization_id,stage_id,status) REFERENCES pipeline_stages(organization_id,id,stage_type) ON DELETE RESTRICT;

-- F2. CANDIDATES: STALE-WRITE DETECTION / PHÁT HIỆN GHI ĐÈ
ALTER TABLE candidates
 ADD COLUMN version INTEGER NOT NULL DEFAULT 1,
 ADD CONSTRAINT ck_candidates_version CHECK(version>0);

-- F3. JOB ASSIGNMENTS
-- EN: Same columns and predicate as uq_job_assignments_active.
-- VI: Trùng cột và điều kiện với uq_job_assignments_active.
DROP INDEX idx_job_assignments_job_active;

-- F4. PLANS: RANK / THỨ BẬC
-- EN: Monthly and yearly versions of one tier share a rank.
-- VI: Bản tháng và bản năm của cùng một hạng có cùng thứ bậc.
ALTER TABLE plans
 ADD COLUMN tier_rank INTEGER NOT NULL,
 ADD CONSTRAINT ck_plans_tier_rank CHECK(tier_rank>=0);

-- F5. INVOICES: PURPOSE, PERIOD, CREDIT / MỤC ĐÍCH, KỲ, KHẤU TRỪ
ALTER TABLE invoices
 ADD COLUMN purpose VARCHAR(20) NOT NULL,
 ADD COLUMN period_start TIMESTAMPTZ,
 ADD COLUMN period_end TIMESTAMPTZ,
 ADD COLUMN credit_amount BIGINT NOT NULL DEFAULT 0,
 DROP CONSTRAINT ck_invoices_amounts,
 ADD CONSTRAINT ck_invoices_amounts CHECK(subtotal_amount>=0 AND tax_amount>=0 AND credit_amount>=0 AND credit_amount<=subtotal_amount AND total_amount=subtotal_amount-credit_amount+tax_amount),
 ADD CONSTRAINT ck_invoices_purpose CHECK(purpose IN ('initial','renewal','upgrade')),
 ADD CONSTRAINT ck_invoices_credit CHECK(credit_amount=0 OR purpose='upgrade'),
 ADD CONSTRAINT ck_invoices_period CHECK((period_start IS NULL AND period_end IS NULL) OR (period_start IS NOT NULL AND period_end IS NOT NULL AND period_end>period_start)),
 ADD CONSTRAINT ck_invoices_renewal_period CHECK(purpose<>'renewal' OR period_start IS NOT NULL);
CREATE UNIQUE INDEX uq_invoices_one_unpaid ON invoices(organization_id,subscription_id) WHERE status IN ('draft','open','overdue');
CREATE SEQUENCE invoice_number_seq;
COMMENT ON SEQUENCE invoice_number_seq IS 'Source of unique internal invoice numbers; gaps are allowed.';

-- F6. TABLE subscription_changes
-- EN: Upgrade waiting for payment, or a change scheduled for the end of the period.
-- VI: Nâng gói chờ thanh toán, hoặc thay đổi hẹn đến cuối kỳ.
CREATE TABLE subscription_changes (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 subscription_id UUID NOT NULL,
 change_type VARCHAR(20) NOT NULL,
 from_plan_id UUID NOT NULL,
 target_plan_id UUID,
 status VARCHAR(20) NOT NULL DEFAULT 'pending',
 effective_at TIMESTAMPTZ,
 invoice_id UUID,
 requested_by_membership_id UUID NOT NULL,
 requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 resolved_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_subscription_changes_subscription FOREIGN KEY(organization_id,subscription_id) REFERENCES subscriptions(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_subscription_changes_from_plan FOREIGN KEY(from_plan_id) REFERENCES plans(id) ON DELETE RESTRICT,
 CONSTRAINT fk_subscription_changes_target_plan FOREIGN KEY(target_plan_id) REFERENCES plans(id) ON DELETE RESTRICT,
 CONSTRAINT fk_subscription_changes_invoice FOREIGN KEY(organization_id,invoice_id) REFERENCES invoices(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_subscription_changes_requester FOREIGN KEY(organization_id,requested_by_membership_id) REFERENCES organization_memberships(organization_id,id) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_subscription_changes_type CHECK(change_type IN ('upgrade','downgrade','interval_change','cancellation')),
 CONSTRAINT ck_subscription_changes_status CHECK(status IN ('pending','applied','cancelled')),
 CONSTRAINT ck_subscription_changes_target CHECK((change_type='cancellation' AND target_plan_id IS NULL) OR (change_type<>'cancellation' AND target_plan_id IS NOT NULL AND target_plan_id<>from_plan_id)),
 CONSTRAINT ck_subscription_changes_timing CHECK((change_type='upgrade' AND invoice_id IS NOT NULL AND effective_at IS NULL) OR (change_type<>'upgrade' AND effective_at IS NOT NULL)),
 CONSTRAINT ck_subscription_changes_cancel_invoice CHECK(change_type<>'cancellation' OR invoice_id IS NULL),
 CONSTRAINT ck_subscription_changes_resolved CHECK((status='pending' AND resolved_at IS NULL) OR (status<>'pending' AND resolved_at IS NOT NULL AND resolved_at>=requested_at))
);
CREATE UNIQUE INDEX uq_subscription_changes_pending ON subscription_changes(organization_id,subscription_id) WHERE status='pending';
CREATE UNIQUE INDEX uq_subscription_changes_invoice ON subscription_changes(invoice_id) WHERE invoice_id IS NOT NULL AND status<>'cancelled';
COMMENT ON TABLE subscription_changes IS 'Plan change and cancellation requests; at most one pending per Subscription.';

-- F7. TABLE user_tokens
-- EN: Single-use links for password reset and email verification; only the SHA-256 digest is stored.
-- VI: Link dùng một lần để đặt lại mật khẩu và xác minh email; chỉ lưu SHA-256.
CREATE TABLE user_tokens (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL,
 purpose VARCHAR(30) NOT NULL,
 token_hash BYTEA NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 expires_at TIMESTAMPTZ NOT NULL,
 used_at TIMESTAMPTZ,
 revoked_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_user_tokens_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_user_tokens_hash UNIQUE(token_hash),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_user_tokens_purpose CHECK(purpose IN ('password_reset','email_verification')),
 CONSTRAINT ck_user_tokens_hash CHECK(octet_length(token_hash)=32),
 CONSTRAINT ck_user_tokens_expiry CHECK(expires_at>created_at),
 CONSTRAINT ck_user_tokens_resolved CHECK(used_at IS NULL OR revoked_at IS NULL)
);
CREATE UNIQUE INDEX uq_user_tokens_active ON user_tokens(user_id,purpose) WHERE used_at IS NULL AND revoked_at IS NULL;
COMMENT ON TABLE user_tokens IS 'Single-use account links; at most one usable token per User and purpose.';

-- F8. TABLE organization_roles
-- EN: Rank decides only who may manage whom. Permissions still come from role_permissions.
-- VI: Thứ bậc chỉ quyết định ai được quản lý ai. Quyền vẫn lấy từ role_permissions.
CREATE TABLE organization_roles (
 role VARCHAR(30) PRIMARY KEY,
 rank INTEGER NOT NULL,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_organization_roles_role CHECK(role IN ('owner','admin','recruiter','hiring_manager','interviewer','viewer')),
 CONSTRAINT ck_organization_roles_rank CHECK(rank>0)
);
INSERT INTO organization_roles(role,rank) VALUES
 ('owner',30),('admin',20),('recruiter',10),('hiring_manager',10),('interviewer',10),('viewer',10);
ALTER TABLE organization_memberships ADD CONSTRAINT fk_memberships_role FOREIGN KEY(role) REFERENCES organization_roles(role) ON DELETE RESTRICT;
ALTER TABLE invitations ADD CONSTRAINT fk_invitations_role FOREIGN KEY(role) REFERENCES organization_roles(role) ON DELETE RESTRICT;
ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_role FOREIGN KEY(role) REFERENCES organization_roles(role) ON DELETE RESTRICT;
COMMENT ON TABLE organization_roles IS 'Fixed V1 roles; a member manages only members of a lower rank.';

-- F9. FREE TRIAL / DÙNG THỬ
-- EN: A trial is a subscription with status trialing; the period columns hold its start and end.
-- VI: Dùng thử là subscription có status trialing; hai cột kỳ lưu ngày bắt đầu và kết thúc.
ALTER TABLE subscriptions
 DROP CONSTRAINT ck_subscriptions_status,
 ADD CONSTRAINT ck_subscriptions_status CHECK(status IN ('trialing','pending_payment','active','past_due','grace','expired','cancelled')),
 ADD CONSTRAINT ck_subscriptions_trial_period CHECK(status<>'trialing' OR current_period_end IS NOT NULL);
DROP INDEX uq_subscriptions_one_current_per_org;
CREATE UNIQUE INDEX uq_subscriptions_one_current_per_org ON subscriptions(organization_id) WHERE status IN ('trialing','pending_payment','active','past_due','grace');

-- EN: The seven-day grace period was replaced on 2026-12-04.
-- VI: Thời gian ân hạn bảy ngày đã được thay ngày 2026-12-04.
COMMENT ON TABLE subscriptions IS 'Organization-owned subscription; manual renewal; three-day grace period for the first overdue period only.';
