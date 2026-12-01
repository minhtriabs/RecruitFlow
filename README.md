# Recruitment & Talent Management SaaS

RecruitFlow
Applicant Tracking System (ATS)
MVP scope approved
Nền tảng SaaS giúp doanh nghiệp quản lý vị trí tuyển dụng, tiếp nhận CV, theo dõi ứng viên, tổ chức phỏng vấn và quản lý kết quả tuyển dụng.

Khách hàng: Doanh nghiệp có bộ phận tuyển dụng nội bộ.

Người sử dụng: Owner, Admin, Recruiter, Hiring Manager, Interviewer, Viewer.

Business model: Organization-based SaaS Subscription.

## Quyết định nền tảng

- SaaS theo organization; các tổ chức được cô lập dữ liệu.
- Backend là nguồn xác thực quyền, ownership, entitlement và trạng thái thanh toán.
- Xác thực bằng server-side session; RBAC và Argon2id là định hướng nền tảng.
- Thanh toán thuộc organization, dùng VND; MoMo là provider ưu tiên. Webhook/IPN phải được xác minh ở backend; không kích hoạt subscription từ redirect trình duyệt.
- Backend triển khai dạng modular monolith, chưa tách microservices.

## Yêu cầu local

- Node.js 22 trở lên (máy hiện tại: v24.14.1)
- pnpm (máy hiện tại: v11.25.0)
- PostgreSQL (đã cài tại `C:\Program Files\PostgreSQL\18`)
- Dependencies React/API đã được cài; `pnpm-lock.yaml` giữ phiên bản đã resolve.

## Dependencies đã cài

Các package React, Vite, Express, PostgreSQL client, session và Argon2id đã được cài trong workspace. Không cần chạy lại `pnpm install` trừ khi thay đổi dependencies. Môi trường hiện có Node.js, pnpm và PostgreSQL; chưa có source nên chưa có lệnh chạy ứng dụng.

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

- Không mặc định có quyền quản lý billing hoặc subscription.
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
- Gửi feedback và scorecard sau phỏng vấn.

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

- Chỉ có quyền đọc dữ liệu.
- Không được tạo, chỉnh sửa hoặc xóa dữ liệu.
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
- `candidate.read`
- `application.update_stage`
- `interview.submit_feedback`
- `billing.manage`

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
| Organization | Viewer | Read-only access |
| Platform | Platform Admin | RecruitFlow platform operations |

---

**Policy Status:** Official Role Baseline

**Scope:** MVP

**Note:** Danh sách role và trách nhiệm nghiệp vụ được xác định ở cấp baseline. Permission Matrix, Resource Assignment Rules và authorization policies chi tiết sẽ được đặc tả riêng trước khi triển khai M2 — Organization & Authorization.
