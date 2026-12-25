-- Removes the data of t2-test-data.sql, including the sessions created while testing.
-- Xóa dữ liệu của t2-test-data.sql, kể cả các session sinh ra khi thử.
-- Run as recruitflow_migrator on the same database. / Chạy bằng recruitflow_migrator trên cùng database.

BEGIN;

DELETE FROM user_sessions
  WHERE user_id IN (SELECT id FROM users WHERE email IN ('t2.alice@example.com', 't2.sam@example.com'));
DELETE FROM organization_suspensions
  WHERE organization_id IN (SELECT id FROM organizations WHERE slug IN ('t2-acme', 't2-beta', 't2-gamma', 't2-delta'));
DELETE FROM organization_memberships
  WHERE organization_id IN (SELECT id FROM organizations WHERE slug IN ('t2-acme', 't2-beta', 't2-gamma', 't2-delta'));
DELETE FROM organizations WHERE slug IN ('t2-acme', 't2-beta', 't2-gamma', 't2-delta');
DELETE FROM users WHERE email IN ('t2.alice@example.com', 't2.sam@example.com');

COMMIT;
