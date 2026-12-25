# I/O — Identity & Organization / Danh tính và tổ chức

> `artifact_status: DRAFT` · Notation / Ký hiệu: [README](README.md) · Rules / Quy tắc: [03](../03-identity-organization.md)

## Shared types / Kiểu dùng chung

```ts
type Role = 'owner'|'admin'|'recruiter'|'hiring_manager'|'interviewer'|'viewer'
type InviteRole = Exclude<Role,'owner'>
type User = { id: uuid, email: string, emailVerified: boolean, displayName: string }
type Organization = { id: uuid, name: string, slug: string, timezone: string, status: 'active'|'suspended'|'terminated', createdAt: time }
type OrganizationLink = { slug: string, name: string, role: Role, status: 'active'|'suspended' }
type MemberRef = { membershipId: uuid, displayName: string }
type Member = MemberRef & { email: string, role: Role, status: 'active'|'suspended'|'removed', joinedAt: time }
type Invitation = { id: uuid, email: string, role: InviteRole, status: 'pending'|'accepted'|'declined'|'revoked'|'expired', invitedBy: MemberRef, expiresAt: time, createdAt: time }
```

`password`: at least 6 characters (Owner decision, 2026-12-04); the maximum of 128 is a proposal. No email verification is needed to invite others. / Tối thiểu 6 ký tự (Owner quyết định 2026-12-04); tối đa 128 là đề xuất. Không cần xác minh email để mời người khác.

## Account and session / Tài khoản và session

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| ID-01 `POST /auth/sign-in` | `{ email, password }` | Read `users` by normalized email. After the Argon2id check: insert `user_sessions { user_id, token_hash, idle_expires_at, absolute_expires_at }` | User with `password_hash`, `status`, or no row / hoặc không có dòng | `200 { user: User }` + `Set-Cookie`. `INVALID_CREDENTIALS` (also for a suspended user / cả khi user bị tạm ngưng). `RATE_LIMITED` only after the V1 deployment (Q-02) / chỉ sau khi triển khai V1 |
| ID-02 `POST /auth/sign-out` | empty / trống | Update `user_sessions.revoked_at` if the cookie names a session not yet revoked, also an expired one (F-1) / nếu cookie trỏ tới session chưa bị thu hồi, kể cả đã hết hạn (F-1) | Row count / Số dòng | Always `204`, cookie cleared, also without a valid session (T2-1) / Luôn `204`, xóa cookie, kể cả khi không có session hợp lệ |
| ID-03 `GET /me` | — | Read `users`, active memberships, organizations | Rows / Các dòng | `200 { user: User, organizations: OrganizationLink[] }` |
| ID-04 `POST /auth/password-reset` **[007]** | `{ email }` | **TX** revoke the usable token; insert `user_tokens { user_id, purpose: 'password_reset', token_hash, expires_at }` | `23505` `uq_user_tokens_active` on a race: ignore / khi trùng lúc: bỏ qua | Always `204`, whether or not the email exists; email sent after commit. `RATE_LIMITED` / Luôn `204` dù email có tồn tại hay không; gửi email sau commit |
| ID-05 `POST /auth/password-reset/confirm` **[007]** | `{ token, password }` | **TX** LOCK the token by hash; set `used_at`; update `password_hash`; revoke all sessions of the user / thu hồi mọi session | Token with `expires_at`, `used_at`, `revoked_at` | `204`; sign in again / đăng nhập lại. `VALIDATION_FAILED` on `token` when unusable / khi token không dùng được; `RATE_LIMITED` |
| ID-06 `POST /auth/email-verification` **[007]** later phase / giai đoạn sau | empty / trống | **TX** read `users.email_verified_at`; revoke the usable token; insert `user_tokens { user_id, purpose: 'email_verification', token_hash, expires_at }` | `23505` `uq_user_tokens_active` on a race: ignore / khi trùng lúc: bỏ qua | `204`, also when already verified; email sent after commit / cả khi đã xác minh; gửi email sau commit. `RATE_LIMITED` |
| ID-07 `POST /auth/email-verification/confirm` **[007]** later phase / giai đoạn sau | `{ token }` | **TX** LOCK the token by hash; set `used_at`; set `users.email_verified_at` | Token with `expires_at`, `used_at`, `revoked_at` | `204`. `VALIDATION_FAILED` on `token` when unusable / khi token không dùng được |

ID-04 and ID-05 wait for an email service; their database design (F7) is approved. ID-06 and ID-07 belong to a later phase. No screen exists yet. / ID-04, ID-05 chờ dịch vụ email; thiết kế database (F7) đã duyệt. ID-06, ID-07 thuộc giai đoạn sau. Chưa có màn hình.

## Organization / Tổ chức

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| OR-01 `POST /organizations/register` | `{ displayName, email, password, organizationName, slug, timezone }` | **TX** insert `users`, `organizations`, membership (`owner`), 7 `pipeline_stages`, `user_sessions` **+audit** | New IDs. `23505`: `uq_users_email`, `uq_organizations_slug` | `201 { user: User, organization: Organization }` + `Set-Cookie`. `DUPLICATE` with field `email` or `slug`, `RATE_LIMITED` |
| OR-02 `POST /organizations` | `{ name, slug, timezone }` | **TX** insert `organizations`, membership (`owner`), 7 stages **+audit** | `23505` `uq_organizations_slug` | `201 Organization`. `DUPLICATE` on `slug` |
| OR-03 `GET /o/me` | — | Read by the common check / Đã đọc ở bước chung | Role, permissions, grant [006] | `200 { membershipId, role, permissions: string[], organization: Organization }` |
| OR-04 `GET /o` | — | Read `organizations` by `org` | One row / Một dòng | `200 Organization` |
| OR-05 `PATCH /o` | `{ name?, timezone? }` | Update `name`, `timezone`, `updated_at` **+audit** | Updated row / Dòng đã sửa | `200 Organization` |
| OR-06 `GET /o/suspension` **[006]** | — | Read the open `organization_suspensions` row | One row or none / Một dòng hoặc không | `200 { reasonCode, message, suspendedAt: time, supportContact: string }\|null`: `null` when not suspended. Other members: `ORGANIZATION_SUSPENDED` or `PERMISSION_DENIED` (T3-2) / thành viên khác nhận một trong hai mã |

## Members / Thành viên

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| MB-01 `GET /o/members` | Query `status?`, `role?`, `q?` | Read memberships, `users` | Rows / Các dòng | `200 Member[]` + page |
| MB-02 `PATCH /o/members/{membershipId}` | `{ role?: InviteRole, status?: 'active'\|'suspended'\|'removed' }`, at least one / ít nhất một | **TX** LOCK caller and target in ID order; update `role`, `status`, `removed_at` **+audit** | Both rows with current role and status / Hai dòng với role, status hiện tại | `200 Member`. `PERMISSION_DENIED`: anyone but the Org Owner appoints, demotes, suspends or removes an Org Admin / không phải Org Owner mà bổ nhiệm, hạ, tạm ngưng hoặc gỡ Org Admin. `INVALID_STATE`: target is the Owner / người nhận là Owner |
| MB-03 — removed / đã bỏ (T4-2a, 2026-12-15) | — | — | — | — |
| MB-04 `POST /o/ownership-transfer` | `{ toMembershipId }` | **TX** LOCK both in ID order; the caller becomes `admin` first, then the target (an active Admin) becomes `owner` (T4-2b) **+audit** | `23505` `uq_memberships_active_owner` on a race / khi tranh chấp | `200 { owner: Member, previousOwner: Member }`. `INVALID_STATE`: target is not an active Admin / người nhận không phải Admin đang hoạt động |

Billing grants are not used in V1 (T4-2a); MB-04 changes only the two roles. / Grant billing không dùng trong V1; MB-04 chỉ đổi role của hai người.

## Invitations / Lời mời

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| IV-01 `GET /o/invitations` | Query `status?` | Read `invitations` with inviter | Rows / Các dòng | `200 Invitation[]` + page; overdue pending shown as `expired` / pending quá hạn hiển thị `expired` |
| IV-02 `POST /o/invitations` | `{ email, role: InviteRole }` | **TX** read whether the email is already a member; mark an overdue pending one `expired`; insert `{ email, role, token_hash, invited_by_membership_id: me, expires_at: +7 days }` **+audit** | `23505` `uq_invitations_pending_email` | `201 Invitation`, never the token / không trả token. `PERMISSION_DENIED`: role `admin` and caller is not the Org Owner / mời `admin` mà không phải Org Owner. `DUPLICATE` on `email`: pending, or already an active or suspended member / đang chờ hoặc đã là thành viên |
| IV-03 `POST /o/invitations/{id}/revoke` | empty / trống | Update `status`, `revoked_at` where `pending` **+audit** | 0 or 1 row / 0 hoặc 1 dòng | `200 Invitation`. `INVALID_STATE` |
| IV-04 `POST /invitations/lookup` | `{ token }` | Read by `token_hash`; organization, inviter; whether a user has that email | One row or none / Một dòng hoặc không | `200 { organizationName, inviterName, email, role, expiresAt, accountExists: boolean }`. `INVITATION_UNAVAILABLE`, `RATE_LIMITED` |
| IV-05 `POST /invitations/accept` | New account / tài khoản mới: `{ token, password, displayName? }` (default: the invited email / mặc định: email được mời, T4-14). Existing, signed in / đã có, đã đăng nhập: `{ token }` | **TX** LOCK the invitation; insert `users` and `user_sessions` if new; insert or reactivate the membership with the invited role; set `accepted_at`, `accepted_by_user_id`, and `users.email_verified_at` if empty / nếu trống **+audit** | Invitation, user, old membership. `23505`: `uq_users_email`, `uq_memberships_org_user` | `200 { organization: OrganizationLink }`, + `Set-Cookie` if new. `INVITATION_UNAVAILABLE`. `UNAUTHENTICATED`: the account exists but is not signed in / tài khoản có sẵn nhưng chưa đăng nhập. `PERMISSION_DENIED`: signed in with another email / đăng nhập email khác |
| IV-06 `POST /invitations/decline` | `{ token }` | Update `status`, `declined_at` where `pending` and not expired | 0 or 1 row / 0 hoặc 1 dòng | `204`. `INVITATION_UNAVAILABLE` |
