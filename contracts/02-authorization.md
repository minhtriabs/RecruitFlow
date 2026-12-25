# 02 — Authorization / Phân quyền

> `artifact_status: DRAFT`

## 1. Check order / Thứ tự kiểm tra

| Step | Check EN | Kiểm tra VI | DB source / Nguồn DB | Failure / Lỗi | Where / Ở đâu |
|---|---|---|---|---|---|
| 1 | Session valid and user active | Session hợp lệ, user đang hoạt động | `user_sessions`, `users` | `UNAUTHENTICATED` | Middleware |
| 2 | Active membership in `{orgSlug}`; organization not terminated | Membership đang hoạt động; tổ chức chưa chấm dứt | `organizations`, `organization_memberships` | `NOT_FOUND` | Middleware |
| 3 | Organization not suspended (except the suspension page, OR-06) | Tổ chức không bị tạm ngưng (trừ trang lý do, OR-06) | `organizations` | `ORGANIZATION_SUSPENDED` | Middleware |
| 4 | A trial or plan is in force (except `/o/me` and billing) | Đang có dùng thử hoặc gói (trừ `/o/me` và billing) | `subscriptions`, `overdue_extensions`, `subscription_changes` | `SUBSCRIPTION_REQUIRED` | Middleware |
| 5 | Permission from role | Quyền từ role | `role_permissions` | `PERMISSION_DENIED` | Route |
| 6 | Resource within the caller's scope | Tài nguyên trong phạm vi | `job_assignments`, `interview_participants` | `NOT_FOUND` | Service |
| 7 | Status allows the action; the plan's entitlements allow it | Trạng thái cho phép; quyền lợi của gói cho phép | the record, `subscription_entitlements` / bản ghi | `INVALID_STATE`, `ENTITLEMENT_REQUIRED` | Service |

**EN:** Order accepted by the Project Owner on 2026-12-10 to match [ARCHITECTURE.md](../apps/api/ARCHITECTURE.md) §8: the plan is checked once for a whole group of routes, before the permission that each route states. A member without permission in an organization without a plan therefore gets `SUBSCRIPTION_REQUIRED`.

**VI:** Thứ tự được Project Owner duyệt ngày 2026-12-10 cho khớp ARCHITECTURE.md §8: gói được kiểm một lần cho cả nhóm route, trước quyền do từng route khai báo. Vì vậy thành viên thiếu quyền ở tổ chức không có gói sẽ nhận `SUBSCRIPTION_REQUIRED`.

**EN:** Assignment narrows access; it never grants a missing permission. FE receives `permissions` from `GET /orgs/{orgSlug}/me` only to show or hide actions.

**VI:** Phân công chỉ thu hẹp phạm vi, không bao giờ cấp thêm quyền còn thiếu. FE nhận `permissions` từ `GET /orgs/{orgSlug}/me` chỉ để ẩn hoặc hiện thao tác.

**EN:** In a suspended organization, the Org Owner sees the reason and the support contact (Owner decision, 2026-12-03). Nobody can access business data while the organization is suspended or terminated (Q-08, decided 2026-12-04).

**VI:** Khi tổ chức bị tạm ngưng, Org Owner thấy lý do và liên hệ hỗ trợ (Owner quyết định 2026-12-03). Không ai truy cập được dữ liệu nghiệp vụ khi tổ chức bị tạm ngưng hoặc chấm dứt (Q-08, chốt 2026-12-04).

## 2. Permission matrix / Ma trận quyền

Legend / Chú thích: `✓` granted by the seed / được seed cấp · `–` not granted / không cấp. Updated 2026-12-10 to match seed `001` after migrations `006`, `007` (K2). Billing belongs to the Org Owner only; Admins never receive it (T4-2a, Project Owner, 2026-12-15). / Cập nhật 2026-12-10 cho khớp seed `001` sau migration `006`, `007` (K2). Chỉ Org Owner quản lý billing; Admin không bao giờ có quyền này (T4-2a, Project Owner, 2026-12-15).

| Permission | `owner` | `admin` | `recruiter` | `hiring_manager` | `interviewer` | `viewer` |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `organization.view` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `organization.update` | ✓ | ✓ | – | – | – | – |
| `membership.view` | ✓ | ✓ | ✓ | ✓ | – | ✓ |
| `membership.manage` | ✓ | ✓ | – | – | – | – |
| `membership.invite` | ✓ | ✓ | – | – | – | – |
| `job.create` | ✓ | ✓ | ✓ | – | – | – |
| `job.view` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `job.update` | ✓ | ✓ | ✓ | ✓ | – | – |
| `job.assign` | ✓ | ✓ | ✓ | – | – | – |
| `job.reopen` ¹ | ✓ | ✓ | ✓ | – | – | – |
| `candidate.create` | ✓ | ✓ | ✓ | – | – | – |
| `candidate.view` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `candidate.update` | ✓ | ✓ | ✓ | – | – | – |
| `candidate.archive` | ✓ | ✓ | ✓ | – | – | – |
| `candidate.notes.view` ² | ✓ | ✓ | ✓ | ✓ | – | – |
| `application.create` | ✓ | ✓ | ✓ | – | – | – |
| `application.view` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `application.update` | ✓ | ✓ | ✓ | ✓ | – | – |
| `application.move_stage` | ✓ | ✓ | ✓ | ✓ | – | – |
| `application.reject` | ✓ | ✓ | ✓ | ✓ | – | – |
| `application.withdraw` | ✓ | ✓ | ✓ | – | – | – |
| `application.restore` ¹ | ✓ | ✓ | ✓ | – | – | – |
| `pipeline.manage` | ✓ | ✓ | – | – | – | – |
| `interview.create` | ✓ | ✓ | ✓ | ✓ | – | – |
| `interview.view` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `interview.update` | ✓ | ✓ | ✓ | ✓ | – | – |
| `interview.cancel` | ✓ | ✓ | ✓ | ✓ | – | – |
| `interview.complete` | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| `interview_feedback.create` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `interview_feedback.update_draft` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `interview_feedback.submit` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `interview_feedback.view` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `subscription.view` | ✓ | ✓ | ✓ | – | – | ✓ |
| `subscription.manage` | ✓ | – | – | – | – | – |
| `invoice.view` | ✓ | ✓ | ✓ | – | – | ✓ |
| `payment.manage` | ✓ | – | – | – | – | – |

² Decided 2026-12-23 (T6-1, Q-03): who sees a candidate's internal `notes`; added to seed `001` in T6 / Ai xem ghi chú nội bộ của ứng viên; thêm vào seed `001` trong T6.

¹ Decided 2026-12-22 (T5-19b); seed `001` is changed in T5, so these rows are not yet in the database / Quyết định 2026-12-22 (T5-19b); seed `001` được sửa trong T5, nên chưa có trong database.

Reserved, granted to nobody / Dự trữ, không cấp cho ai: `job.delete`, `candidate.delete`, `application.delete`.

Five actions check the `owner` role directly: starting the free trial (SB-06, proposal); transferring ownership; granting or revoking billing access; demoting, suspending or removing an Org Admin (Owner decision, 2026-12-03); appointing or inviting an Org Admin (Q-10, decided 2026-12-04). / Năm thao tác kiểm tra trực tiếp role `owner`: bắt đầu dùng thử (SB-06, đề xuất); chuyển quyền sở hữu; cấp hoặc thu hồi quyền billing; hạ, tạm ngưng hoặc gỡ Org Admin (Owner quyết định 2026-12-03); bổ nhiệm hoặc mời Org Admin (Q-10, chốt 2026-12-04).

**Role rank (approved 2026-12-04, 007 F8):** Owner 30, Admin 20, others 10. Members manage and invite only lower ranks. Rank does not grant permissions or data access. / **Thứ bậc role (đã duyệt 2026-12-04, 007 F8):** Owner 30, Admin 20, còn lại 10. Chỉ quản lý và mời role thấp hơn. Thứ bậc không cấp quyền hay phạm vi xem dữ liệu.

## 3. Resource scope / Phạm vi tài nguyên

| Role | Jobs, applications | Candidates | Interviews, feedback |
|---|---|---|---|
| `owner`, `admin` | Whole organization / Toàn tổ chức | Whole organization / Toàn tổ chức | Whole organization / Toàn tổ chức |
| `recruiter` | Whole organization (Q-01, decided 2026-12-04) / Toàn tổ chức (chốt 2026-12-04) | Same / Như trên | Same / Như trên |
| `hiring_manager` | Assigned jobs only / Chỉ job được giao | Candidates with an application to an assigned job / Ứng viên có hồ sơ ở job được giao | Interviews of assigned jobs, or where they participate / Phỏng vấn thuộc job được giao hoặc có tham gia |
| `interviewer` | Jobs and applications of interviews they participate in / Job và hồ sơ của buổi phỏng vấn có tham gia | Same / Như trên | Only interviews they participate in / Chỉ buổi có tham gia |
| `viewer` | Whole organization, read only; for leaders who follow results (Owner decision, 2026-12-03) / Toàn tổ chức, chỉ đọc; dành cho cấp lãnh đạo theo dõi kết quả (Owner quyết định 2026-12-03) | Same / Như trên | Same; may give feedback where they participate (D7) / Như trên; được đánh giá buổi có tham gia (D7) |

**Feedback (D7):** every role holds the permission, but the author must be an active participant of that interview (`revoked_at IS NULL`). This applies to the Org Owner too. / Mọi role đều có quyền, nhưng người đánh giá phải đang tham gia buổi đó. Org Owner cũng vậy.

**Billing (D2–D6):** an Org Admin views subscription and invoices by default. "Manage billing" adds `subscription.manage` and `payment.manage` together. No one in an organization can edit plan content, subscription status, or an invoice's paid status. / Mặc định Org Admin chỉ xem. "Manage billing" cấp đồng thời hai quyền. Không ai trong tổ chức được sửa nội dung gói, trạng thái gói hoặc trạng thái đã trả.
