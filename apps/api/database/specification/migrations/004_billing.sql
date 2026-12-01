-- TABLE plans
CREATE TABLE plans (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 code VARCHAR(60) NOT NULL,
 name VARCHAR(120) NOT NULL,
 billing_interval VARCHAR(20) NOT NULL,
 price_amount BIGINT NOT NULL,
 currency CHAR(3) NOT NULL DEFAULT 'VND',
 is_active BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_plans_code UNIQUE(code),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_plans_interval CHECK(billing_interval IN ('monthly','yearly')),
 CONSTRAINT ck_plans_price CHECK(price_amount>=0),
 CONSTRAINT ck_plans_currency CHECK(currency='VND'),
 CONSTRAINT ck_plans_code CHECK(btrim(code)<>''),
 CONSTRAINT ck_plans_name CHECK(btrim(name)<>'')
);
COMMENT ON TABLE plans IS 'Commercial plan catalog. Do not alter historical prices used by invoices.';

-- TABLE plan_entitlements
CREATE TABLE plan_entitlements (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 plan_id UUID NOT NULL,
 entitlement_key VARCHAR(100) NOT NULL,
 entitlement_value JSONB NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_plan_entitlements_plan FOREIGN KEY(plan_id) REFERENCES plans(id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_plan_entitlements_key UNIQUE(plan_id,entitlement_key),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_plan_entitlements_key CHECK(btrim(entitlement_key)<>''),
 CONSTRAINT ck_plan_entitlements_value CHECK(jsonb_typeof(entitlement_value) IN ('object','number','string','boolean'))
);
CREATE INDEX idx_plan_entitlements_key ON plan_entitlements(entitlement_key);
COMMENT ON TABLE plan_entitlements IS 'Entitlement definition for a commercial Plan.';

-- TABLE subscriptions
CREATE TABLE subscriptions (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 plan_id UUID NOT NULL,
 status VARCHAR(24) NOT NULL DEFAULT 'pending_payment',
 currency CHAR(3) NOT NULL DEFAULT 'VND',
 current_period_start TIMESTAMPTZ,
 current_period_end TIMESTAMPTZ,
 grace_ends_at TIMESTAMPTZ,
 started_at TIMESTAMPTZ,
 cancelled_at TIMESTAMPTZ,
 ended_at TIMESTAMPTZ,
 version INTEGER NOT NULL DEFAULT 1,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_subscriptions_organization FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE RESTRICT,
 CONSTRAINT fk_subscriptions_plan FOREIGN KEY(plan_id) REFERENCES plans(id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_subscriptions_org_id UNIQUE(organization_id,id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_subscriptions_status CHECK(status IN ('pending_payment','active','past_due','grace','expired','cancelled')),
 CONSTRAINT ck_subscriptions_currency CHECK(currency='VND'),
 CONSTRAINT ck_subscriptions_period CHECK(current_period_end IS NULL OR (current_period_start IS NOT NULL AND current_period_end>current_period_start)),
 CONSTRAINT ck_subscriptions_grace CHECK(grace_ends_at IS NULL OR (current_period_end IS NOT NULL AND grace_ends_at>=current_period_end)),
 CONSTRAINT ck_subscriptions_version CHECK(version>0)
);
CREATE INDEX idx_subscriptions_org_created ON subscriptions(organization_id,created_at DESC);
CREATE INDEX idx_subscriptions_status_period_end ON subscriptions(status,current_period_end);
CREATE UNIQUE INDEX uq_subscriptions_one_current_per_org ON subscriptions(organization_id) WHERE status IN ('pending_payment','active','past_due','grace');
COMMENT ON TABLE subscriptions IS 'Organization-owned subscription; manual renewal and seven-day grace period.';

-- TABLE subscription_entitlements
CREATE TABLE subscription_entitlements (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 subscription_id UUID NOT NULL,
 entitlement_key VARCHAR(100) NOT NULL,
 entitlement_value JSONB NOT NULL,
 source_plan_code VARCHAR(60) NOT NULL,
 captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_subscription_entitlements_subscription FOREIGN KEY(organization_id,subscription_id) REFERENCES subscriptions(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_subscription_entitlements_key UNIQUE(subscription_id,entitlement_key),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_subscription_entitlements_key CHECK(btrim(entitlement_key)<>''),
 CONSTRAINT ck_subscription_entitlements_value CHECK(jsonb_typeof(entitlement_value) IN ('object','number','string','boolean')),
 CONSTRAINT ck_subscription_entitlements_source CHECK(btrim(source_plan_code)<>'')
);
CREATE INDEX idx_subscription_entitlements_org_key ON subscription_entitlements(organization_id,entitlement_key);
COMMENT ON TABLE subscription_entitlements IS 'Snapshot of entitlement values granted to a Subscription.';

-- TABLE invoices
CREATE TABLE invoices (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 subscription_id UUID NOT NULL,
 invoice_number VARCHAR(60) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'open',
 currency CHAR(3) NOT NULL DEFAULT 'VND',
 subtotal_amount BIGINT NOT NULL,
 tax_amount BIGINT NOT NULL DEFAULT 0,
 total_amount BIGINT NOT NULL,
 issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 due_at TIMESTAMPTZ,
 paid_at TIMESTAMPTZ,
 voided_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_invoices_subscription FOREIGN KEY(organization_id,subscription_id) REFERENCES subscriptions(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_invoices_org_id UNIQUE(organization_id,id),
 CONSTRAINT uq_invoices_number UNIQUE(invoice_number),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_invoices_status CHECK(status IN ('draft','open','paid','overdue','void')),
 CONSTRAINT ck_invoices_currency CHECK(currency='VND'),
 CONSTRAINT ck_invoices_amounts CHECK(subtotal_amount>=0 AND tax_amount>=0 AND total_amount=subtotal_amount+tax_amount),
 CONSTRAINT ck_invoices_paid CHECK((status='paid' AND paid_at IS NOT NULL) OR (status<>'paid' AND paid_at IS NULL)),
 CONSTRAINT ck_invoices_void CHECK((status='void' AND voided_at IS NOT NULL) OR (status<>'void' AND voided_at IS NULL))
);
CREATE INDEX idx_invoices_org_status_issued ON invoices(organization_id,status,issued_at DESC);
CREATE INDEX idx_invoices_subscription_issued ON invoices(organization_id,subscription_id,issued_at DESC);
COMMENT ON TABLE invoices IS 'Invoice amount is authoritative for payment validation.';

-- TABLE invoice_items
CREATE TABLE invoice_items (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 invoice_id UUID NOT NULL,
 description VARCHAR(255) NOT NULL,
 quantity INTEGER NOT NULL DEFAULT 1,
 unit_amount BIGINT NOT NULL,
 line_amount BIGINT NOT NULL,
 plan_code_snapshot VARCHAR(60),
 entitlement_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_invoice_items_invoice FOREIGN KEY(organization_id,invoice_id) REFERENCES invoices(organization_id,id) ON DELETE RESTRICT,
-- CHECK CONSTRAINTS
 CONSTRAINT ck_invoice_items_description CHECK(btrim(description)<>''),
 CONSTRAINT ck_invoice_items_quantity CHECK(quantity>0),
 CONSTRAINT ck_invoice_items_amount CHECK(unit_amount>=0 AND line_amount=quantity*unit_amount),
 CONSTRAINT ck_invoice_items_snapshot CHECK(jsonb_typeof(entitlement_snapshot)='object')
);
CREATE INDEX idx_invoice_items_invoice ON invoice_items(organization_id,invoice_id);
COMMENT ON TABLE invoice_items IS 'Immutable line items and commercial snapshot for an Invoice.';

-- TABLE payment_attempts
CREATE TABLE payment_attempts (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL,
 invoice_id UUID NOT NULL,
 provider VARCHAR(20) NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'created',
 provider_order_id VARCHAR(120),
 provider_transaction_id VARCHAR(160),
 amount BIGINT NOT NULL,
 currency CHAR(3) NOT NULL DEFAULT 'VND',
 checkout_url TEXT,
 failure_code VARCHAR(100),
 failure_message TEXT,
 initiated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 completed_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
-- FOREIGN KEYS
 CONSTRAINT fk_payment_attempts_invoice FOREIGN KEY(organization_id,invoice_id) REFERENCES invoices(organization_id,id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_payment_attempts_org_id UNIQUE(organization_id,id),
 CONSTRAINT uq_payment_attempts_provider_order UNIQUE(provider,provider_order_id),
 CONSTRAINT uq_payment_attempts_provider_tx UNIQUE(provider,provider_transaction_id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_payment_attempts_provider CHECK(provider IN ('momo','vnpay')),
 CONSTRAINT ck_payment_attempts_status CHECK(status IN ('created','pending','succeeded','failed','cancelled','expired')),
 CONSTRAINT ck_payment_attempts_amount CHECK(amount>=0),
 CONSTRAINT ck_payment_attempts_currency CHECK(currency='VND'),
 CONSTRAINT ck_payment_attempts_completed CHECK((status='succeeded' AND completed_at IS NOT NULL) OR (status<>'succeeded' AND completed_at IS NULL))
);
CREATE INDEX idx_payment_attempts_invoice_created ON payment_attempts(organization_id,invoice_id,created_at DESC);
CREATE INDEX idx_payment_attempts_status_created ON payment_attempts(status,created_at);
COMMENT ON TABLE payment_attempts IS 'One MoMo/VNPAY checkout attempt for an Invoice.';

-- TABLE payment_provider_events
CREATE TABLE payment_provider_events (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 provider VARCHAR(20) NOT NULL,
 provider_event_id VARCHAR(180) NOT NULL,
 payment_attempt_id UUID,
 event_type VARCHAR(120) NOT NULL,
 signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
 processing_status VARCHAR(20) NOT NULL DEFAULT 'received',
 payload JSONB NOT NULL,
 received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 processed_at TIMESTAMPTZ,
 processing_error TEXT,
-- FOREIGN KEYS
 CONSTRAINT fk_provider_events_attempt FOREIGN KEY(payment_attempt_id) REFERENCES payment_attempts(id) ON DELETE RESTRICT,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_provider_events_identity UNIQUE(provider,provider_event_id),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_provider_events_provider CHECK(provider IN ('momo','vnpay')),
 CONSTRAINT ck_provider_events_status CHECK(processing_status IN ('received','processed','ignored','failed')),
 CONSTRAINT ck_provider_events_payload CHECK(jsonb_typeof(payload)='object'),
 CONSTRAINT ck_provider_events_processed CHECK((processing_status='processed' AND processed_at IS NOT NULL) OR (processing_status<>'processed' AND processed_at IS NULL))
);
CREATE INDEX idx_provider_events_attempt ON payment_provider_events(payment_attempt_id,received_at DESC);
CREATE INDEX idx_provider_events_queue ON payment_provider_events(processing_status,received_at);
COMMENT ON TABLE payment_provider_events IS 'Durable webhook/IPN inbox with provider event deduplication.';

-- TABLE idempotency_records
CREATE TABLE idempotency_records (
 -- PRIMARY KEY
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 scope_key VARCHAR(180) NOT NULL,
 operation VARCHAR(120) NOT NULL,
 idempotency_key VARCHAR(180) NOT NULL,
 request_hash BYTEA NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'processing',
 response_status INTEGER,
 response_body JSONB,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 completed_at TIMESTAMPTZ,
 expires_at TIMESTAMPTZ NOT NULL,
-- UNIQUE CONSTRAINTS
 CONSTRAINT uq_idempotency_scope_operation_key UNIQUE(scope_key,operation,idempotency_key),
-- CHECK CONSTRAINTS
 CONSTRAINT ck_idempotency_hash CHECK(octet_length(request_hash)=32),
 CONSTRAINT ck_idempotency_status CHECK(status IN ('processing','completed')),
 CONSTRAINT ck_idempotency_response CHECK((status='processing' AND completed_at IS NULL) OR (status='completed' AND completed_at IS NOT NULL AND response_status IS NOT NULL)),
 CONSTRAINT ck_idempotency_expiry CHECK(expires_at>created_at)
);
CREATE INDEX idx_idempotency_expiry ON idempotency_records(expires_at);
COMMENT ON TABLE idempotency_records IS 'Database-backed idempotency by canonical scope, operation and key.';
