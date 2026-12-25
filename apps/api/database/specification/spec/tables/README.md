# Table specifications

`apps/api/database/specification/spec/tables/`

**EN:** One file per table: responsibility, relationships, rules.

**VI:** Mỗi bảng một file: trách nhiệm, quan hệ, quy tắc.

## Catalog / Danh mục

| # | Name / Tên | EN | VI |
|---|---|---|---|
| #1 | [application_stage_history.md](application_stage_history.md) | Append-only history of stage changes | Lịch sử chuyển stage, chỉ cho thêm |
| #2 | [applications.md](applications.md) | One candidate applying to one job | Một ứng viên ứng tuyển một việc làm |
| #3 | [audit_logs.md](audit_logs.md) | Raw audit events, append-only | Sự kiện audit gốc, chỉ cho thêm |
| #4 | [candidate_files.md](candidate_files.md) | File metadata; content is in object storage | Metadata của file; nội dung ở object storage |
| #5 | [candidates.md](candidates.md) | Candidate profile inside one organization | Hồ sơ ứng viên trong một tổ chức |
| #6 | [idempotency_records.md](idempotency_records.md) | Prevents repeating critical requests | Chống lặp request quan trọng |
| #7 | [interview_feedback.md](interview_feedback.md) | Feedback by one participant; locked after submission | Đánh giá của một người tham gia; khóa sau khi gửi |
| #8 | [interview_participants.md](interview_participants.md) | Members taking part in an interview | Thành viên tham gia buổi phỏng vấn |
| #9 | [interviews.md](interviews.md) | Interview of an application | Buổi phỏng vấn của một hồ sơ |
| #10 | [invitations.md](invitations.md) | Invitation to join; 7 days, single use | Lời mời tham gia; 7 ngày, dùng một lần |
| #11 | [invoice_items.md](invoice_items.md) | Fixed lines of an invoice | Các dòng cố định của hóa đơn |
| #12 | [invoices.md](invoices.md) | Amount owed by an organization | Số tiền tổ chức phải trả |
| #13 | [job_assignments.md](job_assignments.md) | Members assigned to a job | Thành viên được giao việc làm |
| #14 | [jobs.md](jobs.md) | Job opening of an organization | Vị trí tuyển dụng của tổ chức |
| #15 | [organization_memberships.md](organization_memberships.md) | A user's single role in an organization | Một role của user trong tổ chức |
| #16 | [organizations.md](organizations.md) | Customer company (tenant) | Công ty khách hàng (tenant) |
| #17 | [payment_attempts.md](payment_attempts.md) | One MoMo or VNPAY payment try | Một lần thanh toán MoMo hoặc VNPAY |
| #18 | [payment_provider_events.md](payment_provider_events.md) | Notifications from payment providers | Thông báo từ cổng thanh toán |
| #19 | [permissions.md](permissions.md) | Fixed list of permissions | Danh sách quyền cố định |
| #20 | [pipeline_stages.md](pipeline_stages.md) | Hiring stages of an organization | Các stage tuyển dụng của tổ chức |
| #21 | [plan_entitlements.md](plan_entitlements.md) | Limits and features of a plan | Giới hạn và tính năng của gói |
| #22 | [plans.md](plans.md) | Plans and prices in VND | Gói và giá bằng VND |
| #23 | [role_permissions.md](role_permissions.md) | Permissions of each role | Quyền của từng role |
| #24 | [subscription_entitlements.md](subscription_entitlements.md) | Entitlements copied when subscribing | Quyền lợi chụp lại khi đăng ký |
| #25 | [subscriptions.md](subscriptions.md) | Subscription of an organization | Subscription của tổ chức |
| #26 | [user_sessions.md](user_sessions.md) | Sign-in sessions; token digest only | Session đăng nhập; chỉ lưu hash của token |
| #27 | [users.md](users.md) | Customer user accounts | Tài khoản người dùng khách hàng |

## Notes / Ghi chú

- The 41 package files are identical in `docs/recruitflow-database-v1-spec/` and `apps/api/database/specification/`. The README files of the subfolders were added later and are not part of the package.
  - VI: 41 file của gói giống hệt nhau ở `docs/recruitflow-database-v1-spec/` và `apps/api/database/specification/`. README của các thư mục con được thêm sau, không thuộc gói.
