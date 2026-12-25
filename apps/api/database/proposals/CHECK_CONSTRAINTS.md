# CHECK Constraints / Các ràng buộc CHECK

> `artifact_status: APPROVED DESIGN` (2026-12-04) · Target schema `000`–`007`; `006` and `007` are not run on the Owner's databases yet. / Schema đích `000`–`007`; `006`, `007` chưa chạy trên database của Owner.

**EN:** 130 CHECK constraints in 33 tables, read from the PostgreSQL catalog of a temporary database on 2026-12-04. A CHECK looks at one row only and rejects it with error `23514`.

**VI:** 130 ràng buộc CHECK của 33 bảng, đọc từ catalog PostgreSQL của database tạm ngày 2026-12-04. CHECK chỉ xét từng dòng và từ chối với lỗi `23514`.

Not listed here / Không liệt kê ở đây: `NOT NULL`, unique rules, foreign keys, triggers / quy tắc duy nhất, khóa ngoại, trigger. If a column in the condition is empty, a CHECK passes unless the condition tests for `NULL`. / Nếu cột trong điều kiện bị trống thì CHECK cho qua, trừ khi điều kiện có kiểm tra `NULL`.

**File:** the migration that creates the rule; `004→007` means 007 replaces it. / Migration tạo ra quy tắc; `004→007` nghĩa là 007 thay thế.

Picture of all tables / Hình tổng quát các bảng: [DATABASE_OVERVIEW.png](DATABASE_OVERVIEW.png)

## Count / Số lượng

| Domain / Nhóm | Tables / Bảng | CHECK |
|---|---:|---:|
| Identity & Organization / Tài khoản và tổ chức | 7 | 28 |
| Authorization / Phân quyền | 4 | 8 |
| Recruitment / Tuyển dụng | 7 | 28 |
| Interview & Evaluation / Phỏng vấn và đánh giá | 3 | 12 |
| Subscription & Payment / Gói dịch vụ và thanh toán | 11 | 50 |
| Audit / Nhật ký | 1 | 4 |
| **Total / Tổng** | **33** | **130** |

## 1. Identity & Organization / Tài khoản và tổ chức

### `users` (4)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_users_display_name` | `btrim(display_name) <> ''` | Not blank | Không được trống | 001 |
| `ck_users_email` | `email = lower(btrim(email)) AND email <> ''` | Lowercase, no outer spaces, not empty | Chữ thường, không có khoảng trắng hai đầu, không trống | 001 |
| `ck_users_password` | `btrim(password_hash) <> ''` | Not blank | Không được trống | 001 |
| `ck_users_status` | `status IN ('active', 'suspended')` | Allowed values | Chỉ nhận các giá trị này | 001 |

### `user_sessions` (4)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_user_sessions_expiry` | `created_at < idle_expires_at AND idle_expires_at <= absolute_expires_at` | Created, then idle limit, then final limit | Theo thứ tự: lúc tạo, hạn không hoạt động, hạn tối đa | 001 |
| `ck_user_sessions_hash` | `octet_length(token_hash) = 32` | Exactly 32 bytes (SHA-256) | Đúng 32 byte (SHA-256) | 001 |
| `ck_user_sessions_last_seen` | `last_seen_at >= created_at` | Last use is not before creation | Lần dùng cuối không trước lúc tạo | 001 |
| `ck_user_sessions_revoked` | `revoked_at IS NULL OR revoked_at >= created_at` | Revoked after creation | Thu hồi không trước lúc tạo | 001 |

### `user_tokens` (4)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_user_tokens_expiry` | `expires_at > created_at` | Expires after creation | Hết hạn sau lúc tạo | 007 |
| `ck_user_tokens_hash` | `octet_length(token_hash) = 32` | Exactly 32 bytes (SHA-256) | Đúng 32 byte (SHA-256) | 007 |
| `ck_user_tokens_purpose` | `purpose IN ('password_reset', 'email_verification')` | Allowed values | Chỉ nhận các giá trị này | 007 |
| `ck_user_tokens_resolved` | `used_at IS NULL OR revoked_at IS NULL` | Not both used and revoked | Không vừa đã dùng vừa bị thu hồi | 007 |

### `organizations` (4)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_organizations_name` | `btrim(name) <> ''` | Not blank | Không được trống | 001 |
| `ck_organizations_slug` | `slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'` | Lowercase letters, digits, single hyphens inside | Chữ thường, số, dấu gạch ngang đơn ở giữa | 001 |
| `ck_organizations_status` | `status IN ('active', 'suspended', 'terminated')` | Allowed values | Chỉ nhận các giá trị này | 001 |
| `ck_organizations_timezone` | `btrim(timezone) <> ''` | Not blank | Không được trống | 001 |

### `organization_memberships` (3)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_memberships_removed` | `status = 'removed' AND removed_at IS NOT NULL OR status <> 'removed' AND removed_at IS NULL` | Removal time exists exactly when removed | Có giờ gỡ khi và chỉ khi đã bị gỡ | 001 |
| `ck_memberships_role` | `role IN ('owner', 'admin', 'recruiter', 'hiring_manager', 'interviewer', 'viewer')` | Allowed values | Chỉ nhận các giá trị này | 001 |
| `ck_memberships_status` | `status IN ('active', 'suspended', 'removed')` | Allowed values | Chỉ nhận các giá trị này | 001 |

### `invitations` (6)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_invitations_email` | `email = lower(btrim(email)) AND email <> ''` | Lowercase, no outer spaces, not empty | Chữ thường, không có khoảng trắng hai đầu, không trống | 001 |
| `ck_invitations_expiry` | `expires_at > created_at` | Expires after creation; 7 days is set by the backend | Hết hạn sau lúc tạo; 7 ngày do backend tính | 001 |
| `ck_invitations_hash` | `octet_length(token_hash) = 32` | Exactly 32 bytes (SHA-256) | Đúng 32 byte (SHA-256) | 001 |
| `ck_invitations_role` | `role IN ('admin', 'recruiter', 'hiring_manager', 'interviewer', 'viewer')` | Allowed values; `owner` cannot be invited | Chỉ nhận các giá trị này; không mời được `owner` | 001 |
| `ck_invitations_state` | `status = 'pending' AND accepted_at IS NULL AND declined_at IS NULL AND revoked_at IS NULL OR status = 'accepted' AND accepted_at IS NOT NULL AND accepted_by_user_id IS NOT NULL AND declined_at IS NULL AND revoked_at IS NULL OR status = 'declined' AND declined_at IS NOT NULL AND accepted_at IS NULL AND revoked_at IS NULL OR status = 'revoked' AND revoked_at IS NOT NULL AND accepted_at IS NULL AND declined_at IS NULL OR status = 'expired' AND accepted_at IS NULL AND declined_at IS NULL AND revoked_at IS NULL` | Times and accepting user match the status | Các mốc giờ và người nhận khớp với status | 001 |
| `ck_invitations_status` | `status IN ('pending', 'accepted', 'declined', 'revoked', 'expired')` | Allowed values | Chỉ nhận các giá trị này | 001 |

### `organization_suspensions` (3)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_org_suspensions_lifted` | `lifted_at IS NULL OR lifted_at >= suspended_at` | Lifted after it began | Gỡ tạm ngưng không trước lúc bắt đầu | 006 |
| `ck_org_suspensions_message` | `btrim(owner_message) <> ''` | Not blank | Không được trống | 006 |
| `ck_org_suspensions_reason` | `reason_code IN ('policy_violation', 'contract_violation', 'other')` | Allowed values | Chỉ nhận các giá trị này | 006 |

## 2. Authorization / Phân quyền

### `permissions` (2)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_permissions_description` | `btrim(description) <> ''` | Not blank | Không được trống | 001 |
| `ck_permissions_key` | `btrim(permission_key) <> ''` | Not blank | Không được trống | 001 |

### `organization_roles` (2)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_organization_roles_rank` | `rank > 0` | Positive rank | Thứ bậc là số dương | 007 |
| `ck_organization_roles_role` | `role IN ('owner', 'admin', 'recruiter', 'hiring_manager', 'interviewer', 'viewer')` | Allowed values | Chỉ nhận các giá trị này | 007 |

### `role_permissions` (1)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_role_permissions_role` | `role IN ('owner', 'admin', 'recruiter', 'hiring_manager', 'interviewer', 'viewer')` | Allowed values | Chỉ nhận các giá trị này | 001 |

### `billing_access_grants` (3)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_billing_access_not_self` | `membership_id <> granted_by_membership_id` | Nobody grants billing to themselves | Không tự cấp quyền billing cho mình | 006 |
| `ck_billing_access_revoked` | `revoked_at IS NULL OR revoked_at >= granted_at` | Revoked after it was granted | Thu hồi không trước lúc cấp | 006 |
| `ck_billing_access_revoker` | `revoked_by_membership_id IS NULL OR revoked_at IS NOT NULL` | A revoker is recorded only for a revoked grant | Chỉ ghi người thu hồi khi đã thu hồi | 006 |

## 3. Recruitment / Tuyển dụng

### `pipeline_stages` (6)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_pipeline_stages_default` | `NOT is_default OR stage_type = 'active' AND is_active` | The default stage is enabled and of type `active` | Stage mặc định phải đang bật và thuộc loại `active` | 007 |
| `ck_pipeline_stages_key` | `btrim(stage_key) <> ''` | Not blank | Không được trống | 002 |
| `ck_pipeline_stages_name` | `btrim(name) <> ''` | Not blank | Không được trống | 002 |
| `ck_pipeline_stages_position` | `position >= 0` | Not negative | Không âm | 002 |
| `ck_pipeline_stages_terminal_enabled` | `stage_type = 'active' OR is_active` | Hired, rejected, withdrawn cannot be disabled | Không tắt được hired, rejected, withdrawn | 007 |
| `ck_pipeline_stages_type` | `stage_type IN ('active', 'rejected', 'withdrawn', 'hired')` | Allowed values | Chỉ nhận các giá trị này | 002 |

### `jobs` (9)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_jobs_currency` | `salary_currency = 'VND'` | VND only in V1 | V1 chỉ dùng VND | 002 |
| `ck_jobs_employment` | `employment_type IN ('full_time', 'part_time', 'contract', 'internship', 'freelance')` | Allowed values | Chỉ nhận các giá trị này | 002 |
| `ck_jobs_headcount` | `headcount > 0` | At least 1 | Ít nhất 1 | 002 |
| `ck_jobs_salary` | `(salary_min IS NULL OR salary_min >= 0) AND (salary_max IS NULL OR salary_max >= 0) AND (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)` | Not negative; minimum not above maximum | Không âm; lương thấp nhất không quá cao nhất | 002 |
| `ck_jobs_status` | `status IN ('draft', 'open', 'paused', 'closed', 'cancelled')` | Allowed values | Chỉ nhận các giá trị này | 002 |
| `ck_jobs_terminal_timestamps` | `(status <> 'closed' OR closed_at IS NOT NULL) AND (status <> 'cancelled' OR cancelled_at IS NOT NULL)` | A closed or cancelled job has its time | Job đã đóng hoặc hủy phải có giờ tương ứng | 002 |
| `ck_jobs_title` | `btrim(title) <> ''` | Not blank | Không được trống | 002 |
| `ck_jobs_version` | `version > 0` | Positive version | Số phiên bản là số dương | 002 |
| `ck_jobs_workplace` | `workplace_type IN ('onsite', 'hybrid', 'remote')` | Allowed values | Chỉ nhận các giá trị này | 002 |

### `job_assignments` (1)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_job_assignments_revoked` | `revoked_at IS NULL OR revoked_at >= assigned_at` | Removed after being assigned | Gỡ không trước lúc phân công | 002 |

### `candidates` (5)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_candidates_archive` | `status = 'archived' AND archived_at IS NOT NULL OR status = 'active' AND archived_at IS NULL` | Archive time exists exactly when archived | Có giờ lưu trữ khi và chỉ khi đã lưu trữ | 002 |
| `ck_candidates_email` | `email IS NULL OR email = lower(btrim(email)) AND email <> ''` | Empty allowed; otherwise lowercase, no outer spaces | Được để trống; nếu có thì chữ thường, không có khoảng trắng hai đầu | 002 |
| `ck_candidates_name` | `btrim(full_name) <> ''` | Not blank | Không được trống | 002 |
| `ck_candidates_status` | `status IN ('active', 'archived')` | Allowed values | Chỉ nhận các giá trị này | 002 |
| `ck_candidates_version` | `version > 0` | Positive version | Số phiên bản là số dương | 007 |

### `candidate_files` (3)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_candidate_files_deleted` | `status = 'deleted' AND deleted_at IS NOT NULL OR status = 'active' AND deleted_at IS NULL` | Deletion time exists exactly when the file is deleted | Có giờ xóa khi và chỉ khi file đã xóa | 002 |
| `ck_candidate_files_size` | `size_bytes > 0` | File is not empty | File không rỗng | 002 |
| `ck_candidate_files_status` | `status IN ('active', 'deleted')` | Allowed values | Chỉ nhận các giá trị này | 002 |

### `applications` (3)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_applications_source` | `source IS NULL OR btrim(source) <> ''` | Empty allowed, but not only spaces | Được bỏ trống, nhưng không được chỉ có khoảng trắng | 002 |
| `ck_applications_status` | `status IN ('active', 'rejected', 'withdrawn', 'hired')` | Allowed values | Chỉ nhận các giá trị này | 002 |
| `ck_applications_version` | `version > 0` | Positive version | Số phiên bản là số dương | 002 |

### `application_stage_history` (1)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_stage_history_distinct` | `from_stage_id IS NULL OR from_stage_id <> to_stage_id` | A move must go to a different stage | Phải chuyển sang bước khác bước cũ | 002 |

## 4. Interview & Evaluation / Phỏng vấn và đánh giá

### `interviews` (7)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_interviews_lifecycle` | `status = 'scheduled' AND completed_at IS NULL AND cancelled_at IS NULL OR status = 'completed' AND completed_at IS NOT NULL AND cancelled_at IS NULL OR status = 'cancelled' AND cancelled_at IS NOT NULL AND completed_at IS NULL` | Completion or cancellation time matches the status | Giờ hoàn tất, giờ hủy khớp với status | 003 |
| `ck_interviews_not_self` | `rescheduled_from_interview_id IS NULL OR rescheduled_from_interview_id <> id` | An interview does not replace itself | Không tự thay thế chính nó | 003 |
| `ck_interviews_online_url` | `interview_type <> 'online' OR meeting_url IS NOT NULL AND btrim(meeting_url) <> ''` | An online interview has a meeting link | Phỏng vấn online phải có link họp | 003 |
| `ck_interviews_status` | `status IN ('scheduled', 'completed', 'cancelled')` | Allowed values | Chỉ nhận các giá trị này | 003 |
| `ck_interviews_time` | `scheduled_end > scheduled_start` | Ends after it starts | Kết thúc sau khi bắt đầu | 003 |
| `ck_interviews_type` | `interview_type IN ('onsite', 'online', 'phone')` | Allowed values | Chỉ nhận các giá trị này | 003 |
| `ck_interviews_version` | `version > 0` | Positive version | Số phiên bản là số dương | 003 |

### `interview_participants` (2)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_interview_participants_revoked` | `revoked_at IS NULL OR revoked_at >= assigned_at` | Removed after being assigned | Gỡ không trước lúc phân công | 003 |
| `ck_interview_participants_role` | `participant_role IN ('interviewer', 'observer', 'coordinator')` | Allowed values | Chỉ nhận các giá trị này | 003 |

### `interview_feedback` (3)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_interview_feedback_recommendation` | `recommendation IS NULL OR (recommendation IN ('strong_yes', 'yes', 'no', 'strong_no'))` | Allowed values | Chỉ nhận các giá trị này | 003 |
| `ck_interview_feedback_status` | `status IN ('draft', 'submitted')` | Allowed values | Chỉ nhận các giá trị này | 003 |
| `ck_interview_feedback_submission` | `status = 'draft' AND submitted_at IS NULL OR status = 'submitted' AND submitted_at IS NOT NULL` | Submission time exists exactly when submitted | Có giờ gửi khi và chỉ khi đã gửi | 003 |

## 5. Subscription & Payment / Gói dịch vụ và thanh toán

### `plans` (6)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_plans_code` | `btrim(code) <> ''` | Not blank | Không được trống | 004 |
| `ck_plans_currency` | `currency = 'VND'` | VND only in V1 | V1 chỉ dùng VND | 004 |
| `ck_plans_interval` | `billing_interval IN ('monthly', 'yearly')` | Allowed values | Chỉ nhận các giá trị này | 004 |
| `ck_plans_name` | `btrim(name) <> ''` | Not blank | Không được trống | 004 |
| `ck_plans_price` | `price_amount >= 0` | Not negative; 0 is allowed | Không âm; được bằng 0 | 004 |
| `ck_plans_tier_rank` | `tier_rank >= 0` | Not negative; the lowest is the trial plan | Không âm; bậc thấp nhất là gói dùng thử | 007 |

### `plan_entitlements` (2)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_plan_entitlements_key` | `btrim(entitlement_key) <> ''` | Not blank | Không được trống | 004 |
| `ck_plan_entitlements_value` | `jsonb_typeof(entitlement_value) IN ('object', 'number', 'string', 'boolean')` | JSON object, number, string or boolean; no list or null | JSON object, số, chuỗi hoặc đúng/sai; không nhận danh sách, null | 004 |

### `subscriptions` (6)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_subscriptions_currency` | `currency = 'VND'` | VND only in V1 | V1 chỉ dùng VND | 004 |
| `ck_subscriptions_grace` | `grace_ends_at IS NULL OR current_period_end IS NOT NULL AND grace_ends_at >= current_period_end` | Grace ends no earlier than the period | Ân hạn kết thúc không trước cuối kỳ | 004 |
| `ck_subscriptions_period` | `current_period_end IS NULL OR current_period_start IS NOT NULL AND current_period_end > current_period_start` | A period end needs a start before it | Có cuối kỳ thì phải có đầu kỳ ở trước | 004 |
| `ck_subscriptions_status` | `status IN ('trialing', 'pending_payment', 'active', 'past_due', 'grace', 'expired', 'cancelled')` | Allowed values; `trialing` is the free trial | Chỉ nhận các giá trị này; `trialing` là đang dùng thử | 004→007 |
| `ck_subscriptions_trial_period` | `status <> 'trialing' OR current_period_end IS NOT NULL` | A trial has an end date; 14 days is set by the backend | Dùng thử phải có ngày kết thúc; 14 ngày do backend tính | 007 |
| `ck_subscriptions_version` | `version > 0` | Positive version | Số phiên bản là số dương | 004 |

### `subscription_entitlements` (3)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_subscription_entitlements_key` | `btrim(entitlement_key) <> ''` | Not blank | Không được trống | 004 |
| `ck_subscription_entitlements_source` | `btrim(source_plan_code) <> ''` | Not blank | Không được trống | 004 |
| `ck_subscription_entitlements_value` | `jsonb_typeof(entitlement_value) IN ('object', 'number', 'string', 'boolean')` | JSON object, number, string or boolean; no list or null | JSON object, số, chuỗi hoặc đúng/sai; không nhận danh sách, null | 004 |

### `subscription_changes` (6)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_subscription_changes_cancel_invoice` | `change_type <> 'cancellation' OR invoice_id IS NULL` | A cancellation has no invoice | Hủy gói không có hóa đơn | 007 |
| `ck_subscription_changes_resolved` | `status = 'pending' AND resolved_at IS NULL OR status <> 'pending' AND resolved_at IS NOT NULL AND resolved_at >= requested_at` | Resolved time exists exactly when no longer pending | Có giờ kết thúc khi và chỉ khi không còn chờ | 007 |
| `ck_subscription_changes_status` | `status IN ('pending', 'applied', 'cancelled')` | Allowed values | Chỉ nhận các giá trị này | 007 |
| `ck_subscription_changes_target` | `change_type = 'cancellation' AND target_plan_id IS NULL OR change_type <> 'cancellation' AND target_plan_id IS NOT NULL AND target_plan_id <> from_plan_id` | A cancellation has no target plan; others need a different plan | Hủy gói thì không có gói đích; còn lại phải là gói khác | 007 |
| `ck_subscription_changes_timing` | `change_type = 'upgrade' AND invoice_id IS NOT NULL AND effective_at IS NULL OR change_type <> 'upgrade' AND effective_at IS NOT NULL` | An upgrade waits for an invoice; others wait for a date | Nâng gói chờ hóa đơn; còn lại chờ đến ngày hẹn | 007 |
| `ck_subscription_changes_type` | `change_type IN ('upgrade', 'downgrade', 'interval_change', 'cancellation')` | Allowed values | Chỉ nhận các giá trị này | 007 |

### `overdue_extensions` (1)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_overdue_extensions_period` | `ends_at > starts_at` | Ends after it starts; 3 days is set by the backend | Kết thúc sau khi bắt đầu; 3 ngày do backend tính | 006 |

### `invoices` (9)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_invoices_amounts` | `subtotal_amount >= 0 AND tax_amount >= 0 AND credit_amount >= 0 AND credit_amount <= subtotal_amount AND total_amount = (subtotal_amount - credit_amount + tax_amount)` | No negative amounts; credit not above subtotal; total = subtotal − credit + tax | Không có số âm; khấu trừ không quá tạm tính; tổng = tạm tính − khấu trừ + thuế | 004→007 |
| `ck_invoices_credit` | `credit_amount = 0 OR purpose = 'upgrade'` | Only an upgrade has a credit | Chỉ hóa đơn nâng gói có khấu trừ | 007 |
| `ck_invoices_currency` | `currency = 'VND'` | VND only in V1 | V1 chỉ dùng VND | 004 |
| `ck_invoices_paid` | `status = 'paid' AND paid_at IS NOT NULL OR status <> 'paid' AND paid_at IS NULL` | Payment time exists exactly when paid | Có giờ trả khi và chỉ khi đã trả | 004 |
| `ck_invoices_period` | `period_start IS NULL AND period_end IS NULL OR period_start IS NOT NULL AND period_end IS NOT NULL AND period_end > period_start` | Start and end are both given or both empty; end after start | Đầu và cuối kỳ cùng có hoặc cùng trống; cuối sau đầu | 007 |
| `ck_invoices_purpose` | `purpose IN ('initial', 'renewal', 'upgrade')` | Allowed values | Chỉ nhận các giá trị này | 007 |
| `ck_invoices_renewal_period` | `purpose <> 'renewal' OR period_start IS NOT NULL` | A renewal states its period | Hóa đơn gia hạn phải ghi kỳ | 007 |
| `ck_invoices_status` | `status IN ('draft', 'open', 'paid', 'overdue', 'void')` | Allowed values | Chỉ nhận các giá trị này | 004 |
| `ck_invoices_void` | `status = 'void' AND voided_at IS NOT NULL OR status <> 'void' AND voided_at IS NULL` | Void time exists exactly when void | Có giờ hủy khi và chỉ khi hóa đơn bị hủy | 004 |

### `invoice_items` (4)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_invoice_items_amount` | `unit_amount >= 0 AND line_amount = (quantity * unit_amount)` | Price not negative; line = quantity × price | Giá không âm; thành tiền = số lượng × đơn giá | 004 |
| `ck_invoice_items_description` | `btrim(description) <> ''` | Not blank | Không được trống | 004 |
| `ck_invoice_items_quantity` | `quantity > 0` | At least 1 | Ít nhất 1 | 004 |
| `ck_invoice_items_snapshot` | `jsonb_typeof(entitlement_snapshot) = 'object'` | Copied entitlements are a JSON object | Quyền lợi chụp lại là JSON object | 004 |

### `payment_attempts` (5)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_payment_attempts_amount` | `amount >= 0` | Not negative | Không âm | 004 |
| `ck_payment_attempts_completed` | `status = 'succeeded' AND completed_at IS NOT NULL OR status <> 'succeeded' AND completed_at IS NULL` | Completion time exists exactly when succeeded | Có giờ hoàn tất khi và chỉ khi thành công | 004 |
| `ck_payment_attempts_currency` | `currency = 'VND'` | VND only in V1 | V1 chỉ dùng VND | 004 |
| `ck_payment_attempts_provider` | `provider IN ('momo', 'vnpay')` | Allowed values | Chỉ nhận các giá trị này | 004 |
| `ck_payment_attempts_status` | `status IN ('created', 'pending', 'succeeded', 'failed', 'cancelled', 'expired')` | Allowed values | Chỉ nhận các giá trị này | 004 |

### `payment_provider_events` (4)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_provider_events_payload` | `jsonb_typeof(payload) = 'object'` | Received data is a JSON object | Dữ liệu nhận được là JSON object | 004 |
| `ck_provider_events_processed` | `processing_status = 'processed' AND processed_at IS NOT NULL OR processing_status <> 'processed' AND processed_at IS NULL` | Processing time exists exactly when processed | Có giờ xử lý khi và chỉ khi đã xử lý | 004 |
| `ck_provider_events_provider` | `provider IN ('momo', 'vnpay')` | Allowed values | Chỉ nhận các giá trị này | 004 |
| `ck_provider_events_status` | `processing_status IN ('received', 'processed', 'ignored', 'failed')` | Allowed values | Chỉ nhận các giá trị này | 004 |

### `idempotency_records` (4)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_idempotency_expiry` | `expires_at > created_at` | Expires after creation | Hết hạn sau lúc tạo | 004 |
| `ck_idempotency_hash` | `octet_length(request_hash) = 32` | Exactly 32 bytes (SHA-256) | Đúng 32 byte (SHA-256) | 004 |
| `ck_idempotency_response` | `status = 'processing' AND completed_at IS NULL OR status = 'completed' AND completed_at IS NOT NULL AND response_status IS NOT NULL` | A completed record has a time and a response status | Bản ghi hoàn tất phải có giờ và mã phản hồi | 004 |
| `ck_idempotency_status` | `status IN ('processing', 'completed')` | Allowed values | Chỉ nhận các giá trị này | 004 |

## 6. Audit / Nhật ký

### `audit_logs` (4)

| CHECK | Condition / Điều kiện | EN | VI | File |
|---|---|---|---|---|
| `ck_audit_logs_action` | `btrim(action) <> ''` | Not blank | Không được trống | 005 |
| `ck_audit_logs_actor` | `actor_type IN ('customer_user', 'platform_admin', 'system')` | Allowed values | Chỉ nhận các giá trị này | 005 |
| `ck_audit_logs_metadata` | `jsonb_typeof(metadata) = 'object'` | Extra data is a JSON object | Dữ liệu thêm là JSON object | 005 |
| `ck_audit_logs_resource_pair` | `resource_type IS NULL AND resource_id IS NULL OR resource_type IS NOT NULL AND btrim(resource_type) <> '' AND resource_id IS NOT NULL` | Resource type and ID are both given or both empty | Loại và ID đối tượng cùng có hoặc cùng trống | 005 |
