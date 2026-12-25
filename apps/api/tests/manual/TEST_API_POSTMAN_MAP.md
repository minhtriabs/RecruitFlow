# `test:api` ↔ Postman map / Bảng đối chiếu `test:api` với Postman

`apps/api/tests/manual/`

**EN:** Every case of the automated API tests (`pnpm test:api`, 52 cases) and how to repeat it by hand in Postman: the existing request, the data it needs, and what to check. Some cases cannot be repeated in Postman alone, because they need rows the API never creates (expired sessions, plan states) or two requests held on a row lock; for those the table says what SQL to run first in pgAdmin, or that only the automated test covers them.

**VI:** Mọi ca của test API tự động (`pnpm test:api`, 52 ca) và cách làm lại bằng tay trong Postman: request có sẵn, dữ liệu cần, điều cần kiểm tra. Một số ca không làm được chỉ bằng Postman, vì cần dữ liệu API không bao giờ tạo (session hết hạn, trạng thái gói) hoặc hai request bị giữ ở khóa dòng; với các ca đó, bảng ghi câu SQL cần chạy trước trong pgAdmin, hoặc ghi rằng chỉ test tự động làm được.

**Legend / Chú thích** — Postman: ✅ an existing request does it / request có sẵn làm được · 🟡 possible with SQL first or a new request / làm được nếu chạy SQL trước hoặc thêm request · ❌ automated test only / chỉ test tự động. `T2-xx`, `T3-xx`: request number in the collection / số request trong collection. Data / Dữ liệu: `t2-test-data.sql`, `t3-test-data.sql`. Check the database with zone D (`pnpm dev:inspect`, collection "RecruitFlow dev inspect").

## ① Sessions / Session (T2)

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data, SQL first / Dữ liệu, SQL chạy trước | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| T2-M01 | Sign-in, profile only, cookie attributes, SHA-256 stored | ✅ | T2-01 | t2 data | `200`; cookie `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`. Hash: dev inspect `/dev/sessions` shows the row (never the hash) |
| T2-M02/M03 | Wrong password, unknown email, suspended account: same `401` | ✅ | T2-02, 03, 04 | t2 data | `401 INVALID_CREDENTIALS`, same message, no cookie |
| T2-M04 | Email normalized; each sign-in is a new session | ✅ | T2-05, then 10 and 14 | t2 data | `200`; two tokens both work |
| T2-M05..M08 | `422` missing fields, `400` form, `400` broken JSON, `403` no Origin | ✅ | T2-06, 07, 08, 09 | — | As named / Như tên request |
| T2-M09 | `/me` lists active and suspended organizations only | ✅ | T2-10 | t2 data | Only `t2-acme`, `t2-beta` |
| T2-M10 | `/me` without, malformed or unknown token: `401` | ✅ | T2-11 (cookie jar off), T2-13 | — | `401 UNAUTHENTICATED` |
| T2-M11/M12 | Sign-out always `204`, revokes only its own session | ✅ | T2-12..17 | t2 data | `204`; the other session still works |
| S-1 | A recently used session is not rewritten | 🟡 | T2-10 | After T2-01, note `last_seen_at` in `/dev/sessions` | `last_seen_at` unchanged after T2-10 |
| S-2 | After 5 min idle, idle limit moves to now + 8 h | 🟡 | T2-10 | `UPDATE user_sessions SET created_at = now() - interval '6 minutes', last_seen_at = now() - interval '6 minutes' WHERE user_id = (SELECT id FROM users WHERE email = 't2.alice@example.com');` | `200`; `idle_expires_at` ≈ now + 8 h |
| S-3 | Idle limit never passes the absolute limit | 🟡 | T2-10 | As S-2, plus `absolute_expires_at = now() + interval '2 hours'` | `idle_expires_at` = `absolute_expires_at` |
| S-4 | Idle limit passed: `401` | 🟡 | T2-10 | `UPDATE user_sessions SET created_at = now() - interval '9 hours', last_seen_at = now() - interval '9 hours', idle_expires_at = now() - interval '1 hour' WHERE …;` | `401`; row not refreshed |
| S-5 | Absolute limit passed: `401` | 🟡 | T2-10 | `created_at = now() - interval '8 days'`, `idle_expires_at = absolute_expires_at = now() - interval '1 day'` | `401` |
| S-6 | Expires on time | 🟡 | T2-10 twice | `idle_expires_at = now() + interval '20 seconds'`; send, wait 25 s, send again | `200`, then `401` |
| S-7 | Suspending the account ends its sessions | 🟡 | T2-10, then T2-01 | `UPDATE users SET status = 'suspended' WHERE email = 't2.alice@example.com';` | `401` on both |
| S-8 | Revoked session: `401`; sign-out again `204` | ✅ | T2-13, T2-12 again | — | `401`, `204` |
| S-10 | Real session reaches its limit in real time, then a request | 🟡 | T2-01, T2-10, T2-12 | After T2-01: `idle_expires_at = now() + interval '20 seconds'`; wait 25 s | `/me` `401`, not refreshed; sign-out `204` and sets `revoked_at` (F-1); sign-in again `200` |

## ② Zone C and plans / Vùng C và gói (T1-ORG-01, S4-4)

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data, SQL first / Dữ liệu, SQL chạy trước | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| Zone C 1 | No session: `401` first, even for an unknown slug | 🟡 | new: `GET /orgs/no-such-org` without cookie | — | `401` |
| Zone C 2 | Unknown, terminated, not a member, removed or suspended member: same `404` | 🟡 | T3-25, T3-26; others new | Needs a terminated organization and removed/suspended memberships (not in t3 data) | Same `404` body |
| Zone C 3 | Suspended organization: `403` except the notice | ✅ | T3-24, T3-20 | t3 data (`t3-beta`) | `403 ORGANIZATION_SUSPENDED`; notice `200` |
| Zone C 4 | No plan: C2 open, C3 closed | 🟡 | T3-12; new: `GET /orgs/t3-nosub/me` | t3 data | `/me` `200`; `GET /o` `403 SUBSCRIPTION_REQUIRED` |
| Zone C 5 | Order: suspension → plan → permission | 🟡 | new | A viewer in a suspended org and in an org without plan | `ORGANIZATION_SUSPENDED`, then `SUBSCRIPTION_REQUIRED`, then `PERMISSION_DENIED` |
| P-01..P-12 | 12 plan states | 🟡 | T3-11 or T3-12 per state | One `INSERT INTO subscriptions …` per state on `t3-nosub` (see `integration/zone-c.suite.ts`); `dev-trial.sql` gives P-02 | Open or `403 SUBSCRIPTION_REQUIRED` as in the suite |

## ② Permissions / Quyền (T1-PERM-01)

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data / Dữ liệu | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| Perm 1 | `GET /o`: all six roles pass | 🟡 | T3-11 (viewer), T3-09 (owner) | t3 data has owner and viewer only; the other four roles need members | `200` for all |
| Perm 2 | `PATCH /o`: only owner and admin | 🟡 | T3-13 (viewer), T3-17 (owner) | Same / Như trên | Owner, admin `200`; others `403` |
| Perm 3 | `/o/me` permissions equal the seed | 🟡 | T3-09, T3-10 | Compare with `SELECT permission_key FROM role_permissions WHERE role = …` | Same list |
| Perm 4/5 | Billing permissions belong to the Owner only; a stored grant gives an Admin nothing (T4-2a) / Chỉ Owner có quyền billing | 🟡 | T3-09, T3-10 | Compare `permissions` of Owner and Admin / So danh sách quyền | Owner has `subscription.manage`, `payment.manage`; others never |

## ③ Organizations / Tổ chức (T3)

| Test | What it proves / Chứng minh điều gì | Postman | Request | Expected / Mong đợi |
|---|---|:-:|---|---|
| OR-01 a | Creates user, org, Owner, 7 stages, session, one audit row; no trial | ✅ | T3-01 | `201`; check `/dev/pipeline-stages?slug=t3-new`, `/dev/audit-logs?slug=t3-new`, `/dev/subscriptions?slug=t3-new` (empty) |
| OR-01 b | Email or slug taken: `409` on that field; nothing saved | ✅ | T3-02, T3-03 | `409`; `/dev/users?email=t3.rollback*` empty |
| OR-01 c | Upper-case slug, bad time zone, wrong case, short password: `422` | ✅ | T3-04, 05, 06 | `422` with the field |
| OR-02 | Needs a session; creates org, stages, audit; duplicate slug `409` | ✅ | T3-07 (cookie jar off), T3-08 | `401`, `201` |
| OR-03 | Role, membership, organization | ✅ | T3-09, T3-10 | `200` |
| OR-05 U-1 | Empty body or slug only: `422 request REQUIRED` | ✅ | T3-14, T3-15 | `422` |
| OR-05 U-3 | Equal values: `200`, no audit, `updated_at` kept | ✅ | T3-16 | `/dev/audit-logs?slug=t3-acme` has no new row |
| OR-05 U-4 | Changes only what differs; slug ignored; audit lists changed fields | ✅ | T3-17, 18, 19 | Audit rows list only `name`, then only `timezone` |
| OR-06 a | Owner of a suspended org sees the notice with `SUPPORT_CONTACT` | ✅ | T3-20 | `200` with your `SUPPORT_CONTACT` |
| OR-06 b | Other member / not suspended answers (T3-2) | ✅ | T3-21, 22, 23 | `403`, `null`, `403` |
| Isolation | A member of A gets `404` on every endpoint of B and changes nothing | 🟡 | T3-25, T3-26; new: `PATCH` and `/suspension` of another tenant | `404`; B unchanged |

## ④ Concurrent `PATCH /o` / `PATCH /o` đồng thời

| Test | What it proves / Chứng minh điều gì | Postman | Why / Lý do |
|---|---|:-:|---|
| C-1..C-3 | Both requests wait on the row lock; no change or audit row lost | ❌ | Postman cannot hold a database lock while two requests wait; the test proves the wait with `pg_locks` / Postman không giữ được khóa database trong lúc hai request chờ |
| C-4 | A lock held past 10 s ends the request with `500`, nothing saved | ❌ | Same / Như trên |

## ⑧ Jobs / Job (T5)

Data / Dữ liệu: `t5-test-data.sql`. `T5-xx`: request number in "RecruitFlow T5 - jobs, pipeline stages".

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data, SQL first / Dữ liệu, SQL chạy trước | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| JB-02 a | Draft and open; `{ job, warnings: [] }`; assignee names; audit | ✅ | T5-03 | t5 data | `201`; `open`, no warning, assignee = Hiring Manager |
| JB-02 b | Title, salary order, foreign or suspended member: `422` | 🟡 | new | — | `422` with `title`, `salaryMax`, `membershipIds` |
| JB-02 c | Hiring Manager, Viewer: no `job.create` | ✅ | T5-05 | t5 data | `403` |
| JB-02 d | At the limit: saved as draft with `JOB_SAVED_AS_DRAFT` (T5-17) | ✅ | T5-04 | t5 data | `201`, `draft`, warning |
| JB-02 e | Plan value without snapshot; `{"max": null}` = no limit | 🟡 | new | Delete the snapshot row, or set `{"max": null}` in `subscription_entitlements` | 4th open job → draft; with null → open |
| JB-02 f | Two openings at once, one slot: one open, one draft | ❌ | — | Needs two requests at the same moment | — |
| JB-01 a | Filters, newest first, cursor paging | 🟡 | T5-02 (order) | t5 data; filters by editing the URL | Paused, B, A |
| JB-01 b | Active applications per stage, hired count (T5-3) | ✅ | T5-02, T5-19 | t5 data | One active application in Interview |
| JB-01 c | Scope: Hiring Manager, Interviewer, Viewer (T5-2) | 🟡 | T5-06, T5-07 | Interviewer needs an interview row (T8 data) | Manager sees the assigned job only; other job `404` |
| JB-01 d | Inactive assignee left out, assignment kept (T5-8) | 🟡 | T5-02 after SQL | `UPDATE organization_memberships SET status = 'suspended' WHERE ...` for an assignee | `assignees` without that member |
| JB-03 | Another organization, unknown or malformed ID: `404` | 🟡 | new | — | `404` |
| JB-04 a | Changed fields only, version + 1; same values `200` without write; stale `409`; empty `422` | ✅ | T5-08, T5-09, T5-10 | t5 data | As named / Như tên request |
| JB-04 b | Salary checked with stored value; closed job `409` | 🟡 | new | — | `422 salaryMin`; `409 INVALID_STATE` |
| JB-04 c | Hiring Manager: assigned job only; Viewer `403` | ✅ | T5-08 | t5 data | `200` |
| JB-05 a | Transitions; `opened_at` kept (T5-6) | ✅ | T5-12, T5-13 | t5 data | `paused`, then `open` |
| JB-05 b | Same status `200` (T5-15); order version → status → transition → limit (T5-16) | ✅ | T5-11, T5-14 | t5 data | `403 ENTITLEMENT_REQUIRED`; same status `200`, version unchanged |
| JB-05 c | Close/cancel reject active applications with `job_closed` / `job_cancelled`; reason required to cancel | ✅ | T5-15, T5-16 | t5 data; zone D `/dev/stage-history` | `422 reason`; application `rejected`, reason `job_closed` |
| JB-06 a | Full list: insert, revoke; no change → no audit; foreign member `422` | ✅ | T5-20 | t5 data | Only the Recruiter remains |
| JB-06 b | Hiring Manager has no `job.assign` | 🟡 | new | — | `403` |
| JB-07 a | Closed → paused; applications back to their stage; manual rejections stay | ✅ | T5-18, T5-19 | t5 data | `paused`, application back in Interview |
| JB-07 b | Never opened + cancelled → draft (T5-19d) | 🟡 | new | Cancel the draft job of T5-04 first (with a reason) | `draft` |
| JB-07 c | Not ended `409`; stale `409`; reason `422`; Hiring Manager `403` | ✅ | T5-17 | t5 data | `403` |
| JB-07 T6-17 a | Only applications of active candidates come back; the archived candidate's stays `rejected`; `skippedApplicationIds` in the audit | 🟡 | T5-16, T5-18 | t5 data; after T5-16 archive "T5 Candidate" with CD-05 (`version` 1) | Application stays `rejected`; audit lists it |
| JB-07 T6-17 b | A candidate archived while JB-07 waits for its row is skipped | ❌ | — | Needs a transaction holding the row lock | — |
| JB-07 T7-4 | A previous stage disabled now → the default stage | 🟡 | T5-16, T5-18 | t5 data; disable Interview after T5-16 | Application back in New |

## ⑨ Pipeline stages / Các bước tuyển dụng (T5)

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data, SQL first / Dữ liệu, SQL chạy trước | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| PL-01 | Order, `locked`, `used`, `canDelete`; Viewer and Interviewer read it | ✅ | T5-21 | t5 data | 7 stages; Interview used |
| PL-02 a | Before Hired, positions by 10, key with suffix (T5-10) | ✅ | T5-22 | t5 data | Before Hired; 10..80 |
| PL-02 b | At most 20 stages; Recruiter `403` | 🟡 | T5-23 | Add 13 stages first for the limit | `409`; `403` |
| PL-03 a | Rename, disable; same values no audit; empty `422` | ✅ | T5-24 | t5 data | Renamed |
| PL-03 b | Locked stage `409`; stage with active applications cannot be disabled | ✅ | T5-25 | t5 data | `409` |
| PL-04 | New order; same order no audit; outdated list `409` | ✅ | T5-26, T5-27 | t5 data | Added stage first; `409` |
| PL-05 | Unused `204`; used or locked `409`; other organization `404` | ✅ | T5-28, T5-29 | t5 data | `409`; `204` |

## ⑩ Candidates / Ứng viên (T6)

Data / Dữ liệu: `t6-test-data.sql`. `T6-xx`: request number in "RecruitFlow T6 - candidates, files".

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data, SQL first / Dữ liệu, SQL chạy trước | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| CD-02 a | `201`; email lower-cased, blanks `null`; audit has field names only | ✅ | T6-03 | t6 data | `lan@example.com`, version 1 |
| CD-02 b | Same email: created, `possibleDuplicates` (any status), other organization never compared | ✅ | T6-03 | t6 data | Lan in `possibleDuplicates` |
| CD-02 c | Missing name, bad email `422`; Hiring Manager, Interviewer, Viewer `403` | 🟡 | T6-04 | t6 data; `422` by editing the body | `403`; `422` |
| CD-03 a | `notes` for Owner, Admin, Recruiter, Hiring Manager; no field for Interviewer, Viewer (T6-1) | ✅ | T6-05..T6-07 | t6 data | Notes shown / no `notes` |
| CD-03 b | Hiring Manager and Interviewer scope | ✅ | T6-07, T6-08, T6-06 | t6 data | `200`; Minh `404` |
| CD-03 c | Other organization, non-UUID: `404` | 🟡 | new | Another organization | `404` |
| CD-01 a | Active by default; `archived`, `all`; newest first; paging | ✅ | T6-01, T6-02 | t6 data; paging by editing the URL | Lan, Minh; Old |
| CD-01 b | `q` on name or email, not notes; wildcards literal | 🟡 | T6-01 with `?q=` | t6 data | Matches by name and email only |
| CD-01 c | `jobId`, `stageId`, `latestApplication` | ✅ | T6-01 | t6 data; `?jobId=`, `?stageId=` by editing the URL | Lan in Screening |
| CD-01 d | Hiring Manager: candidates and latest application from assigned jobs only | 🟡 | new | A second job not assigned, with an application of Lan | Latest application = assigned job |
| CD-01 e | Bad filters `422` | 🟡 | new | — | `422` with `status`, `jobId` |
| CD-04 a | Changed fields only; same values no audit; blank clears | ✅ | T6-09, T6-10 | t6 data | version 2, then still 2 |
| CD-04 b | Stale version, empty body, archived, Hiring Manager | ✅ | T6-11, T6-14 | t6 data | `409`; `409 INVALID_STATE` |
| CD-05 a | Refused with an active application; allowed with closed ones (T6-2) | ✅ | T6-12, T6-13 | t6 data | `409`; `200 archived` |
| CD-05/06 b | Same state again `200` without writing; stale `409`; restore (T6-3, T6-14) | ✅ | T6-13, T6-15 | t6 data | `archived`, then `active` |
| CD-05/06 c | Hiring Manager, Interviewer, Viewer `403` | 🟡 | new | t6 data | `403` |

## ⑪ Candidate files / File ứng viên (T6)

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data, SQL first / Dữ liệu, SQL chạy trước | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| CF-01 a | PDF `201`; key generated; Vietnamese name kept; audit without the name | ✅ | T6-16 | t6 data, `t6-files/cv-sample.pdf` | `201`; zone D `/dev/candidate-files` |
| CF-01 b | DOCX accepted; client type ignored | ✅ | T6-17 | `t6-files/cv-sample.docx` | DOCX type |
| CF-01 c | Wrong type `422`; JSON `400`; no part `422 REQUIRED`; other part name, extra field `422` | 🟡 | T6-18, T6-19 | `t6-files/not-a-pdf.pdf`; other cases by editing the form | `422`; `400` |
| CF-01 d | Above 10 MB `413`; exactly 10 MB accepted | 🟡 | new | A file of 10 MB + 1 byte | `413` |
| CF-01 e | Archived candidate `409`; Hiring Manager, Interviewer, Viewer `403`; other organization `404` | 🟡 | T6-20 | Archive a candidate first | `403`; `409` |
| CF-01 f | `storage_mb` limit `403`; deleted files do not count | 🟡 | new | `UPDATE subscription_entitlements SET entitlement_value = '{"max": 1}' WHERE entitlement_key = 'candidate_files.storage_mb' ...` | `403 ENTITLEMENT_REQUIRED` |
| CF-01 g | Archived meanwhile: stored bytes removed | ❌ | — | Needs a failure between storing and the transaction | — |
| CF-01 h | Quota filled meanwhile: stored bytes removed | ❌ | — | Same / Như trên | — |
| CF-02/04 a | Link 5 minutes, audited; content bytes, type, attachment, `nosniff`, `no-store` | ✅ | T6-21, T6-22 | t6 data | `200`, PDF |
| CF-04 b | Changed or expired signature `404`; no session `401`; out of scope `404` | 🟡 | T6-22 | Edit the signature in the URL; remove the Cookie header | `404`; `401` |
| CF-02 c | Interviewer in scope; archived candidate still downloadable | ✅ | T6-21 | t6 data | `200` |
| CF-03 a | `204`; row `deleted`; bytes removed; gone from CD-03; second time `404` | ✅ | T6-23, T6-24 | t6 data | `204`; `404` |
| CF-03 b | Archived candidate `409`; Viewer `403`; file of another candidate `404` | 🟡 | new | Archive the candidate first | `409` |

## ⑫ Applications / Hồ sơ ứng tuyển (T7)

Data / Dữ liệu: `t7-test-data.sql`. `T7-xx`: request number in "RecruitFlow T7 - applications, dashboard".

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data, SQL first / Dữ liệu, SQL chạy trước | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| AP-02 a | `201` in New; source trimmed; first history row; audit | ✅ | T7-04 | t7 data | New, version 1 |
| AP-02 b | Job not open, candidate archived `409`; unknown job `422`; duplicate; reapply after rejection | 🟡 | T7-05 | Other cases need more rows | `409 DUPLICATE` |
| AP-02 c | Hiring Manager, Interviewer, Viewer `403` | ✅ | T7-06 | t7 data | `403` |
| AP-02 d | U-17: candidate archived while AP-02 waits | ❌ | — | Needs a transaction holding the row lock | — |
| AP-02 e | Job closed while AP-02 waits | ❌ | — | Same / Như trên | — |
| AP-02 f | CD-05 after AP-02 is refused | 🟡 | new | Archive Lan after T7-04 | `409` |
| AP-01 a | Newest first, filters, paging; scope of Hiring Manager and Interviewer | ✅ | T7-01, T7-22 | t7 data | Minh, Hoa; Interviewer only Minh |
| AP-01 b | `nextInterview`: earliest future, null when ended, Interviewer own only | ✅ | T7-01, T7-14, T7-21 | t7 data | Set, then null, then set |
| AP-03 | History newest first, reason, actor; paging; out of scope `404` | ✅ | T7-12 | t7 data | Offer, Screening, New |
| AP-04 a | Move, history, audit; same stage `200` | ✅ | T7-07, T7-08 | t7 data | version 2, still 2 |
| AP-04 b | Stale `409`; terminal or disabled target `409`; unknown `422`; ended `409` | 🟡 | T7-09 | Other cases by editing the body | `409` |
| AP-04 c | Hiring Manager on assigned jobs; Interviewer, Viewer `403` | ✅ | T7-10, T7-11 | t7 data | `200`; `403` |
| AP-05 | Reason required; rejected; reason in history only; again `409` | ✅ | T7-13, T7-14 | t7 data | `422`; `200` |
| AP-06/05/09 | Withdraw without reason; Hiring Manager cannot withdraw, can reject and hire | 🟡 | T7-16 | t7 data | `403` |
| AP-09 | Hired; no headcount check; job stays open; not active `409` | ✅ | T7-17 | t7 data | hired, version 4 |
| AP-07 | Source; same value no audit; blank `null`; stale `409`; Interviewer `403` | 🟡 | T7-18 | t7 data | `Employee referral` |
| AP-08 a | Back to the previous stage; disabled → default stage | 🟡 | T7-19, T7-21 | Disable Offer first for the second case | Offer; New |
| AP-08 b | Active, job closed, candidate archived `409`; duplicate; reason; Hiring Manager `403` | 🟡 | T7-20 | Other cases need more rows | `403` |

## ⑬ Dashboard (T7)

| Test | What it proves / Chứng minh điều gì | Postman | Request | Data, SQL first / Dữ liệu, SQL chạy trước | Expected / Mong đợi |
|---|---|:-:|---|---|---|
| DB-01 a | Open jobs; enabled active stages with zeros; upcoming of active applications only | ✅ | T7-02, T7-15 | t7 data | 1 job; Interview 1; then 0 upcoming |
| DB-01 b | At most 10 upcoming interviews | 🟡 | new | Insert 11 interviews | 10 |
| DB-01 c | Hiring Manager and Interviewer scope | 🟡 | T7-23 | t7 data | Interviewer: 1 job, 1 interview |

## Not HTTP / Không qua HTTP

`pnpm test` (architecture and unit, 19 cases) checks source code and functions directly; there is nothing to repeat in Postman. / Kiểm tra mã nguồn và hàm trực tiếp; không có gì để làm lại trong Postman.

## Summary / Tổng hợp

| | ✅ | 🟡 | ❌ | Total |
|---|---:|---:|---:|---:|
| Rows of this map / Dòng trong bảng | 62 | 51 | 8 | 121 |

**Gap / Thiếu:** the T4 suites ⑥ members and ⑦ invitations have no rows here yet; their Postman collection is "RecruitFlow T4 - members, invitations". / Hai nhóm test T4 (⑥, ⑦) chưa có dòng trong bảng này; collection Postman của chúng là "RecruitFlow T4 - members, invitations".

**EN:** The 🟡 rows can become requests of a new collection with their own test data, if the Project Owner asks for it.

**VI:** Các dòng 🟡 có thể thành request của một collection mới kèm dữ liệu thử riêng, nếu Project Owner yêu cầu.
