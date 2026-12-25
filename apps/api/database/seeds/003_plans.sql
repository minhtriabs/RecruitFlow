-- Non-destructive, repeatable V1 plan catalog. Project Owner decisions G-1 to G-6, 2026-12-10 (contracts/06, contracts/07 Q-06).
-- VI: Danh mục gói V1, chạy lại được và không ghi đè. Quyết định G-1 đến G-6 của Project Owner, 2026-12-10.
--
-- EN: Prices are VND per period, before VAT (G-6): the invoice adds tax_amount. Yearly = 10 months.
--     An existing plan is never changed (G-5): invoices depend on its price. To change a price, add a new code
--     and set is_active = FALSE on the old one.
-- VI: Giá tính bằng VND cho một kỳ, chưa gồm VAT (G-6): hóa đơn cộng tax_amount. Giá năm = 10 tháng.
--     Gói đã có không bao giờ bị sửa (G-5) vì hóa đơn dựa vào giá đó. Muốn đổi giá: thêm code mới, tắt gói cũ.
--
-- EN: Entitlement values are objects {"max": n}; {"max": null} means no limit. members.max counts active
--     members and pending invitations (G-4).
-- VI: Giá trị quyền lợi là object {"max": n}; {"max": null} là không giới hạn. members.max tính cả thành viên
--     đang hoạt động và lời mời đang chờ (G-4).

INSERT INTO plans(code, name, billing_interval, price_amount, currency, tier_rank) VALUES
('starter-monthly',  'Starter',  'monthly',   490000, 'VND', 10),
('starter-yearly',   'Starter',  'yearly',   4900000, 'VND', 10),
('growth-monthly',   'Growth',   'monthly',  1490000, 'VND', 20),
('growth-yearly',    'Growth',   'yearly',  14900000, 'VND', 20),
('business-monthly', 'Business', 'monthly',  3490000, 'VND', 30),
('business-yearly',  'Business', 'yearly',  34900000, 'VND', 30)
ON CONFLICT (code) DO NOTHING;

INSERT INTO plan_entitlements(plan_id, entitlement_key, entitlement_value)
SELECT p.id, e.entitlement_key, e.entitlement_value::jsonb
FROM (VALUES
  ('starter',  'members.max',                '{"max": 5}'),
  ('starter',  'jobs.open.max',              '{"max": 3}'),
  ('starter',  'candidate_files.storage_mb', '{"max": 2048}'),
  ('growth',   'members.max',                '{"max": 20}'),
  ('growth',   'jobs.open.max',              '{"max": 15}'),
  ('growth',   'candidate_files.storage_mb', '{"max": 10240}'),
  ('business', 'members.max',                '{"max": 60}'),
  ('business', 'jobs.open.max',              '{"max": null}'),
  ('business', 'candidate_files.storage_mb', '{"max": 51200}')
) AS e(tier, entitlement_key, entitlement_value)
JOIN plans p ON p.code IN (e.tier || '-monthly', e.tier || '-yearly')
ON CONFLICT (plan_id, entitlement_key) DO NOTHING;
