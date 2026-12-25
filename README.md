# Recruitment & Talent Management SaaS

RecruitFlow
Applicant Tracking System (ATS)
MVP scope approved
Nền tảng SaaS giúp doanh nghiệp quản lý vị trí tuyển dụng, tiếp nhận CV, theo dõi ứng viên, tổ chức phỏng vấn và quản lý kết quả tuyển dụng.

Khách hàng: Doanh nghiệp có bộ phận tuyển dụng nội bộ.

Người sử dụng: Owner, Admin, Recruiter, Hiring Manager, Interviewer, Viewer.

Business model: Organization-based SaaS Subscription.

Repository / Mã nguồn: <https://github.com/minhtriabs/RecruitFlow> (public / công khai)

## Current status / Trạng thái hiện tại

Updated 2026-12-25. / Cập nhật 2026-12-25.

| Part / Phần | Status EN | Trạng thái VI |
|---|---|---|
| Database (PostgreSQL) | V1 complete: migrations `000`–`007`, 33 tables, seeds | V1 đã đủ: migration `000`–`007`, 33 bảng, seed |
| Backend API (`apps/api`) | Tasks T1–T6 accepted by the Project Owner (frame, sign-in, organizations, members and invitations, jobs and pipeline stages, candidates and files); T7 (applications, dashboard) implemented, review in progress; T8–T11 (interviews, billing, payments) not started | T1–T6 đã nghiệm thu (khung, đăng nhập, tổ chức, thành viên và lời mời, job và pipeline, ứng viên và file); T7 (hồ sơ, dashboard) đã triển khai, đang review; T8–T11 (phỏng vấn, gói, thanh toán) chưa làm |
| Frontend (`apps/web`) | No source code yet | Chưa có mã nguồn |
| Contracts (`contracts/`) | FE ↔ BE ↔ DB contract, `DRAFT`, with the Project Owner's decisions per task | Contract FE ↔ BE ↔ DB, `DRAFT`, kèm quyết định của Project Owner theo từng task |

## How to read the documentation / Cách đọc tài liệu

**EN:**
- Every folder has a `README.md` with a catalog of its files and a "Status log". Read it before opening the files.
- The authoritative sources are, in order: the decisions recorded in [contracts/](contracts/README.md) (sections "Tx decisions" and [07-gaps-and-decisions.md](contracts/07-gaps-and-decisions.md)), the "Task status" table of [apps/api/README.md](apps/api/README.md), then the code.
- Status logs are written at each step; the text at the top of a README may lag behind them. When they disagree, trust the status log and the files.
- `DRAFT` means implemented or written but not independently verified; acceptance by the Project Owner is recorded separately.
- Independent review of each task: handoffs to Codex and Codex reports in [.claude/codex-handoff/](.claude/codex-handoff/README.md), with their contract and specification.
- Task plan and steps: [apps/api/WORKFLOW.md](apps/api/WORKFLOW.md). Backend rules: [apps/api/ARCHITECTURE.md](apps/api/ARCHITECTURE.md). Database: [apps/api/database/README.md](apps/api/database/README.md).
- The sections below this one ("Quyết định nền tảng", roles) are the original baseline of 2026-11; where they differ from [contracts/02-authorization.md](contracts/02-authorization.md), the contract wins.

**VI:**
- Mỗi thư mục có `README.md` gồm danh mục file và "Nhật ký trạng thái". Đọc README trước khi mở file.
- Nguồn chuẩn, theo thứ tự: các quyết định ghi trong `contracts/` (mục "Tx decisions" và `07-gaps-and-decisions.md`), bảng "Task status" của `apps/api/README.md`, rồi tới code.
- Nhật ký được ghi ở từng bước; đoạn mô tả ở đầu README có thể chậm hơn. Khi lệch nhau, tin nhật ký và file thật.
- `DRAFT` nghĩa là đã làm nhưng chưa được xác minh độc lập; việc nghiệm thu của Project Owner được ghi riêng.
- Review độc lập từng task: handoff cho Codex và báo cáo của Codex ở `.claude/codex-handoff/`, kèm contract và đặc tả.
- Kế hoạch và các bước của task: `apps/api/WORKFLOW.md`. Quy tắc backend: `apps/api/ARCHITECTURE.md`. Database: `apps/api/database/README.md`.
- Các mục bên dưới ("Quyết định nền tảng", vai trò) là baseline ban đầu tháng 11/2026; chỗ nào khác `contracts/02-authorization.md` thì theo contract.

## Quyết định nền tảng

- SaaS theo organization; các tổ chức được cô lập dữ liệu.
- Backend là nguồn xác thực quyền, ownership, entitlement và trạng thái thanh toán.
- Xác thực bằng server-side session; RBAC và Argon2id là định hướng nền tảng.
- Thanh toán thuộc organization, dùng VND; MoMo là provider ưu tiên. Webhook/IPN phải được xác minh ở backend; không kích hoạt subscription từ redirect trình duyệt.
- Backend triển khai dạng modular monolith, chưa tách microservices.

## Local requirements / Yêu cầu local

- Node.js 22 or later / trở lên; pnpm 11; PostgreSQL 15 or later / trở lên.
- `pnpm install` at the repository root; `pnpm-lock.yaml` keeps the resolved versions. / Chạy `pnpm install` ở thư mục gốc; `pnpm-lock.yaml` giữ phiên bản đã resolve.

## Running the API / Chạy API

**EN:** Copy `.env.example` to `apps/api/.env` and fill in local values, then follow [apps/api/database/README.md](apps/api/database/README.md) (migrate, seed, grants). In `apps/api`: `pnpm dev` starts the API; `pnpm test` runs architecture and unit tests; `pnpm test:api` runs the integration tests on a disposable database (needs `apps/api/.env.test`, see [apps/api/tests/README.md](apps/api/tests/README.md)).

**VI:** Chép `.env.example` thành `apps/api/.env` và điền giá trị local, rồi làm theo `apps/api/database/README.md` (migrate, seed, grants). Trong `apps/api`: `pnpm dev` chạy API; `pnpm test` chạy test kiến trúc và unit; `pnpm test:api` chạy test tích hợp trên database dùng một lần (cần `apps/api/.env.test`, xem `apps/api/tests/README.md`).

## Ghi chú

Khi bắt đầu viết code, giữ các nguyên tắc: cô lập tenant theo organization ở backend; backend là nguồn quyết định quyền và trạng thái thanh toán; payment MoMo chỉ được xác nhận qua webhook/IPN đã xác minh; giữ kiến trúc modular monolith.

## Official Roles & Responsibilities

RecruitFlow sử dụng mô hình phân quyền dựa trên **Organization Roles**, kết hợp với Permission và Resource Assignment để kiểm soát quyền truy cập và thao tác trên hệ thống.

Hệ thống hiện định nghĩa **6 Organization Roles** dành cho thành viên thuộc tổ chức khách hàng và **1 Platform Role** dành cho đội ngũ vận hành RecruitFlow.

### 1. Organization Roles

Organization Roles xác định trách nhiệm và phạm vi quyền hạn cơ bản của thành viên bên trong một tổ chức.

#### 1.1. Owner

**Vai trò:** Chủ sở hữu tổ chức.

**Trách nhiệm:**

- Quản lý toàn bộ tổ chức và thông tin tổ chức.
- Quản lý thành viên và phân công vai trò.
- Quản lý hoạt động tuyển dụng.
- Quản lý gói dịch vụ, subscription và billing.
- Thực hiện chuyển quyền sở hữu tổ chức.
- Chịu trách nhiệm cao nhất đối với các quyết định quản trị trong tổ chức.

**Phạm vi:** Có quyền quản trị cao nhất trong phạm vi tổ chức.

#### 1.2. Admin

**Vai trò:** Quản trị viên tổ chức.

**Trách nhiệm:**

- Quản lý các hoạt động quản trị được Owner ủy quyền.
- Hỗ trợ quản lý thành viên và hoạt động nội bộ.
- Quản lý các thiết lập tổ chức được cấp quyền.
- Hỗ trợ vận hành quy trình tuyển dụng.

**Giới hạn:**

- Không bao giờ quản lý billing hoặc subscription: chỉ Owner được quản lý (quyết định 2026-12-15, T4-2a). / Never manages billing or subscriptions: only the Owner does (decision of 2026-12-15, T4-2a).
- Không có quyền chuyển quyền sở hữu tổ chức.
- Không được thực hiện các thao tác vượt quá permission được cấp.

#### 1.3. Recruiter

**Vai trò:** Nhân sự phụ trách tuyển dụng.

**Trách nhiệm:**

- Tạo và quản lý Job.
- Công bố vị trí tuyển dụng và quản lý nguồn tiếp nhận CV.
- Tiếp nhận, xem xét và xử lý CV ứng viên.
- Quản lý Candidate và Application.
- Thực hiện screening và cập nhật Application Pipeline.
- Lên lịch phỏng vấn.
- Mời Hiring Manager và Interviewer tham gia đánh giá.
- Tổng hợp kết quả tuyển dụng.

**Phạm vi:** Phụ trách các hoạt động vận hành tuyển dụng theo quyền được cấp.

#### 1.4. Hiring Manager

**Vai trò:** Quản lý tuyển dụng của bộ phận hoặc vị trí được phân công.

**Trách nhiệm:**

- Theo dõi các Job được giao phụ trách.
- Xem xét Candidate và Application thuộc phạm vi được phân công.
- Đánh giá mức độ phù hợp của ứng viên.
- Tham gia đưa ra hoặc đề xuất quyết định tuyển dụng.
- Phối hợp với Recruiter trong quá trình tuyển dụng.

**Giới hạn:**

- Không mặc định có quyền truy cập toàn bộ dữ liệu tuyển dụng của tổ chức.
- Quyền truy cập phụ thuộc vào Job hoặc Resource được phân công.

#### 1.5. Interviewer

**Vai trò:** Người tham gia phỏng vấn và đánh giá ứng viên.

**Trách nhiệm:**

- Xem lịch phỏng vấn được phân công.
- Truy cập thông tin ứng viên cần thiết cho buổi phỏng vấn.
- Thực hiện đánh giá ứng viên.
- Gửi đánh giá (feedback) sau phỏng vấn; V1 không có chấm điểm hay scorecard (D9). / Submits feedback after the interview; V1 has no scoring or scorecard (D9).

**Giới hạn:**

- Chỉ truy cập các Interview được phân công.
- Không mặc định có quyền chỉnh sửa Application hoặc quản lý Candidate.
- Không có quyền quản trị tổ chức hoặc billing.

#### 1.6. Viewer

**Vai trò:** Người xem dữ liệu.

**Trách nhiệm:**

- Theo dõi thông tin tuyển dụng.
- Xem Job, Candidate, Application và báo cáo trong phạm vi được cấp quyền.
- Theo dõi tiến độ và kết quả tuyển dụng.

**Giới hạn:**

- Chỉ đọc dữ liệu, trừ một ngoại lệ: được gửi đánh giá cho buổi phỏng vấn mình tham gia (D7). / Read only, with one exception: may submit feedback for interviews they take part in (D7).
- Không được tạo, chỉnh sửa hoặc xóa dữ liệu khác. / Cannot create, change or delete other data.
- Không được thực hiện các thao tác quản trị.

### 2. Platform Role

Platform Role dành cho đội ngũ nội bộ vận hành hệ thống RecruitFlow. Role này không thuộc bất kỳ Organization Membership nào của khách hàng.

#### 2.1. Platform Admin

**Vai trò:** Quản trị viên nền tảng RecruitFlow.

**Trách nhiệm:**

- Quản lý và vận hành toàn bộ nền tảng.
- Quản lý cấu hình Plan và các chính sách dịch vụ.
- Hỗ trợ tổ chức khách hàng khi có sự cố.
- Theo dõi và xử lý các vấn đề liên quan đến Subscription và Payment.
- Hỗ trợ hoạt động vận hành và bảo trì hệ thống.

**Giới hạn và kiểm soát:**

- Không được xem Platform Admin là Organization Admin.
- Không mặc định có quyền truy cập dữ liệu nghiệp vụ của mọi tổ chức.
- Mọi hoạt động truy cập dữ liệu tenant để hỗ trợ phải có lý do hợp lệ và được audit.
- Quyền thao tác phải tuân theo chính sách bảo mật nội bộ của RecruitFlow.

### 3. Role Authorization Principles

RecruitFlow không sử dụng Role làm cơ chế phân quyền duy nhất.

Authorization được xác định dựa trên ba thành phần:

| Thành phần | Trách nhiệm |
| --- | --- |
| Organization Role | Xác định vai trò cơ bản của thành viên trong tổ chức. |
| Permission | Xác định hành động cụ thể mà thành viên được phép thực hiện. |
| Resource Assignment | Giới hạn quyền truy cập theo tài nguyên được phân công. |

#### 3.1. Organization Role

Mỗi Organization Membership có một primary role tại thời điểm hiện tại.

MVP chưa hỗ trợ Custom Roles.

#### 3.2. Permission

Permission đại diện cho một hành động cụ thể trong hệ thống.

Ví dụ:

- `job.create`
- `candidate.view`
- `application.move_stage`
- `interview_feedback.submit`
- `subscription.manage`

The full list and the mapping to roles: [contracts/02-authorization.md](contracts/02-authorization.md) and seed `001`. / Danh sách đầy đủ và cách gán cho role: `contracts/02-authorization.md` và seed `001`.

Role được ánh xạ tới các Permission tương ứng thông qua chính sách phân quyền của hệ thống.

#### 3.3. Resource Assignment

Resource Assignment giới hạn quyền thao tác trên từng tài nguyên cụ thể.

Ví dụ:

- Hiring Manager chỉ truy cập các Job được phân công.
- Interviewer chỉ truy cập các Interview được giao.
- Recruiter chỉ thao tác trên tài nguyên thuộc phạm vi quyền được cấp.

#### 3.4. Backend Authorization

Backend là nguồn quyết định cuối cùng đối với mọi yêu cầu authorization.

Frontend chỉ sử dụng thông tin permission để điều chỉnh giao diện và trải nghiệm người dùng. Không được xem việc ẩn hoặc hiển thị UI là cơ chế bảo mật.

### 4. External Entity — Candidate

**Candidate không phải Organization Role.**

Candidate là một thực thể nghiệp vụ đại diện cho người ứng tuyển bên ngoài tổ chức.

Trong MVP:

- Candidate không cần tài khoản RecruitFlow.
- Candidate không thuộc Organization Membership.
- Candidate được quản lý bởi tổ chức thông qua dữ liệu Candidate và Application.
- Candidate có thể ứng tuyển vào nhiều Job thông qua các Application khác nhau.

Candidate Portal và tài khoản tự phục vụ dành cho ứng viên nằm ngoài phạm vi MVP.

### 5. Role Summary

| Scope | Role | Primary Responsibility |
| --- | --- | --- |
| Organization | Owner | Organization ownership and administration |
| Organization | Admin | Delegated organization administration |
| Organization | Recruiter | Recruitment operations |
| Organization | Hiring Manager | Hiring decisions and job-level evaluation |
| Organization | Interviewer | Interview and candidate evaluation |
| Organization | Viewer | Read access; feedback on own interviews (D7) / Chỉ đọc; đánh giá buổi mình tham gia |
| Platform | Platform Admin | RecruitFlow platform operations |

---

**Policy Status:** Official Role Baseline

**Scope:** MVP

**Note:** Danh sách role và trách nhiệm nghiệp vụ được xác định ở cấp baseline. Permission Matrix, Resource Assignment Rules và authorization policies chi tiết đã được đặc tả trong [contracts/02-authorization.md](contracts/02-authorization.md). / The role list is the baseline; the permission matrix, resource scope and authorization rules are specified in `contracts/02-authorization.md`.

## Status log / Nhật ký trạng thái

| Date / Ngày | Part / Phần | `work_status` | Agent | Evidence / Bằng chứng |
|---|---|---|---|---|
| 2026-12-25 | Current status, How to read the documentation (R3), local requirements and running the API, role lines aligned with D7, D9, T4-2a, permission examples aligned with seed `001` (R1) / trạng thái hiện tại, cách đọc tài liệu, yêu cầu local và cách chạy API, các dòng vai trò khớp D7, D9, T4-2a, ví dụ quyền khớp seed `001` | `DRAFT` | Claude Code, at the Project Owner's request (R1, R3, 2026-12-25) / theo yêu cầu của Project Owner | Documentation only; the decisions already existed in `contracts/02` and `07`; no new decision / Chỉ sửa tài liệu; các quyết định đã có sẵn trong contract 02, 07; không có quyết định mới |
| 2026-12-25 | Pointer to `.claude/codex-handoff/` in "How to read the documentation" (R2) / thêm chỉ dẫn tới thư mục bàn giao Codex | `DRAFT` | Claude Code | Documentation only / Chỉ sửa tài liệu |
| 2026-12-25 | Publishing rules before the first push: `.gitignore` (root `/.postman/`, `/postman/`; OS, editor, coverage and temporary files), `.gitattributes` (`text=auto`, SQL on LF, PDF and DOCX binary) / quy tắc công khai trước lần đẩy đầu | `DRAFT` | Claude Code, at the Project Owner's request (proposals 2, 4, Q3) / theo yêu cầu của Project Owner | Emulated scan: 457 files to publish, no real secret, no personal data, nothing above 1 MB; `typecheck`, `test` 19/19, `test:api` 174 + 2 skipped, `db:test:plan` 14/14, cleanup 0. Not checked with git / Quét mô phỏng: 457 file; không bí mật, không dữ liệu cá nhân; test đạt. Chưa kiểm bằng git |
| 2026-12-25 | Repository link added (also in `package.json` `repository`); first full push to GitHub: commits 5615e4b..dcc8ebd, 454 files, checked with `git ls-tree` (no private or removed paths) / thêm link repository; lần đẩy đầy đủ đầu tiên | `DRAFT` | Claude Code, at the Project Owner's request (git operation "đẩy source code lên github theo kế hoạch") / theo yêu cầu của Project Owner | T1-T6 accepted, T7 DRAFT; pushed with a normal push, no force / Đẩy bình thường, không force |
