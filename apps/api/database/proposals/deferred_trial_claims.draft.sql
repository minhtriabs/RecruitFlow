-- DRAFT - DEFERRED TO A LATER PHASE BY THE PROJECT OWNER ON 2026-12-04 - NOT PART OF 007
-- BẢN NHÁP - PROJECT OWNER DỜI SANG GIAI ĐOẠN SAU NGÀY 2026-12-04 - KHÔNG THUỘC 007
-- EN: Give it the next free migration number when the phase starts. Policy: FINAL_DATABASE_DESIGN.md, section 6.
-- VI: Khi bắt đầu giai đoạn đó, đặt số migration kế tiếp còn trống. Chính sách: FINAL_DATABASE_DESIGN.md, mục 6.
-- EN: Trials started before then have no row here; decide whether to add rows for them.
-- VI: Các lần dùng thử trước đó chưa có dòng ở đây; cần quyết định có bổ sung hay không.

-- EN: Who already used a trial. Rows stay after the trial ends, so each identity works once.
-- VI: Ai đã dùng thử. Giữ lại sau khi hết dùng thử, nên mỗi danh tính chỉ dùng được một lần.
CREATE TABLE trial_claims (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 subscription_id UUID NOT NULL,
 user_id UUID NOT NULL,
 email_key VARCHAR(254) NOT NULL,
 tax_code VARCHAR(10),
 claimed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 voided_at TIMESTAMPTZ,
-- FOREIGN KEYS
 CONSTRAINT fk_trial_claims_subscription FOREIGN KEY(organization_id,subscription_id) REFERENCES subscriptions(organization_id,id) ON DELETE RESTRICT,
 CONSTRAINT fk_trial_claims_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_trial_claims_email_key CHECK(email_key=lower(btrim(email_key)) AND email_key<>''),
 CONSTRAINT ck_trial_claims_tax_code CHECK(tax_code IS NULL OR tax_code ~ '^[0-9]{10}$'),
 CONSTRAINT ck_trial_claims_voided CHECK(voided_at IS NULL OR voided_at>=claimed_at)
);
CREATE UNIQUE INDEX uq_trial_claims_org ON trial_claims(organization_id) WHERE voided_at IS NULL;
CREATE UNIQUE INDEX uq_trial_claims_user ON trial_claims(user_id) WHERE voided_at IS NULL;
CREATE UNIQUE INDEX uq_trial_claims_email ON trial_claims(email_key) WHERE voided_at IS NULL;
CREATE UNIQUE INDEX uq_trial_claims_tax_code ON trial_claims(tax_code) WHERE voided_at IS NULL AND tax_code IS NOT NULL;
COMMENT ON TABLE trial_claims IS 'One trial per Organization, User, normalized email and company tax code; tax_code is empty only when RecruitFlow staff approve the trial.';
