-- DEVELOPMENT ONLY. Never run on production. Not part of db:seed.
-- CHỈ DÙNG KHI PHÁT TRIỂN. Không bao giờ chạy trên production. Không thuộc db:seed.
--
-- EN: Gives the organizations listed below a 14-day trial on starter-monthly, as POST /o/trial (SB-06, task T9)
--     will do, so that zone C3 endpoints (GET /o, PATCH /o, ...) can be tried before T9 exists (P-2, T3-6).
--     Run in pgAdmin as recruitflow_migrator, after db:migrate and db:seed (the plans come from seed 003).
--     Only adds rows. Skips a slug that does not exist or already has a current subscription. Safe to run again.
-- VI: Cho các tổ chức trong danh sách dưới đây dùng thử 14 ngày theo starter-monthly, giống việc POST /o/trial
--     (SB-06, task T9) sẽ làm, để thử được các endpoint vùng C3 trước khi có T9 (P-2, T3-6).
--     Chạy trong pgAdmin bằng recruitflow_migrator, sau db:migrate và db:seed (gói lấy từ seed 003).
--     Chỉ thêm dòng. Bỏ qua slug không tồn tại hoặc đã có subscription hiện hành. Chạy lại an toàn.

DO $$
DECLARE
  -- EN: Edit this list before running. / VI: Sửa danh sách này trước khi chạy.
  target_slugs CONSTANT text[] := ARRAY['acme-dev'];
  target_slug text;
  v_org_id uuid;
  v_plan_id uuid;
  v_subscription_id uuid;
BEGIN
  SELECT p.id INTO v_plan_id FROM plans p WHERE p.code = 'starter-monthly' AND p.is_active;
  IF v_plan_id IS NULL THEN
    RAISE EXCEPTION 'Plan starter-monthly is missing or inactive: run db:seed first.';
  END IF;

  FOREACH target_slug IN ARRAY target_slugs LOOP
    SELECT o.id INTO v_org_id FROM organizations o WHERE o.slug = target_slug AND o.status <> 'terminated';
    IF v_org_id IS NULL THEN
      RAISE NOTICE 'Skipped %: no such organization.', target_slug;
      CONTINUE;
    END IF;

    IF EXISTS (SELECT 1 FROM subscriptions s WHERE s.organization_id = v_org_id
               AND s.status IN ('trialing', 'pending_payment', 'active', 'past_due', 'grace')) THEN
      RAISE NOTICE 'Skipped %: it already has a current subscription.', target_slug;
      CONTINUE;
    END IF;

    INSERT INTO subscriptions (organization_id, plan_id, status, current_period_start, current_period_end, started_at)
    VALUES (v_org_id, v_plan_id, 'trialing', now(), now() + interval '14 days', now())
    RETURNING id INTO v_subscription_id;

    -- The snapshot the subscription keeps, as SB-06 will take it. / Bản chụp quyền lợi, như SB-06 sẽ làm.
    INSERT INTO subscription_entitlements (organization_id, subscription_id, entitlement_key, entitlement_value, source_plan_code)
    SELECT v_org_id, v_subscription_id, e.entitlement_key, e.entitlement_value, 'starter-monthly'
    FROM plan_entitlements e
    WHERE e.plan_id = v_plan_id;

    RAISE NOTICE 'Trial started for % until %.', target_slug, now() + interval '14 days';
  END LOOP;
END
$$;
