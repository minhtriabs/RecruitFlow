# 05 — Interview & Evaluation / Phỏng vấn và đánh giá

> `artifact_status: DRAFT` · Marks **TX**, **AU**: see [01-conventions.md](01-conventions.md). `/o` = `/api/v1/orgs/{orgSlug}`. V1 has no scoring or scorecard (D9). / V1 không có chấm điểm (D9).

## Endpoints

| ID | Method, path | Screen / Màn hình | Permission | Tables (R read, W write) | Rules EN | Quy tắc VI |
|---|---|---|---|---|---|---|
| IN-01 | `GET /o/interviews` | `interview-calendar`, `candidate-detail` | `interview.view` | R `interviews`, `interview_participants`, `applications`, `candidates`, `jobs` | Filters `from`, `to`, `participantId`, `applicationId`, `status`. `from` and `to` are required for the calendar | Lịch bắt buộc có `from`, `to` |
| IN-02 | `POST /o/interviews` | `schedule-interview` | `interview.create` | W `interviews`, `interview_participants`, `audit_logs` | **TX AU** Application must be `active`. Participants must be active members; at most one coordinator | Hồ sơ phải `active`. Người tham gia là thành viên đang hoạt động; tối đa một coordinator |
| IN-03 | `GET /o/interviews/{id}` | `interview-feedback` | `interview.view` | R as IN-01 | Includes the caller's participant role | Kèm vai trò của người xem trong buổi đó |
| IN-04 | `PATCH /o/interviews/{id}` | `schedule-interview` (edit) | `interview.update` | W `interviews`, `audit_logs` | **AU** Needs `version`; `scheduled` only. Rescheduling updates the same row | Cần `version`; chỉ khi `scheduled`. Đổi lịch sửa trên cùng dòng |
| IN-05 | `PUT /o/interviews/{id}/participants` | `schedule-interview` (edit) | `interview.update` | W `interview_participants`, `audit_logs` | **TX AU** Full list. Removed people get `revoked_at`. A role change or a returning person updates the same row, so the draft stays attached (proposal, final database design §6). Someone with submitted feedback cannot be removed (proposal, Q-05) | Gửi toàn bộ danh sách. Người bị bỏ ghi `revoked_at`. Đổi vai trò hoặc thêm lại người cũ thì sửa cùng dòng để giữ bản nháp (đề xuất, thiết kế DB cuối cùng §6). Không gỡ người đã gửi đánh giá (đề xuất) |
| IN-06 | `POST /o/interviews/{id}/cancel` | none yet / chưa có | `interview.cancel` | W `interviews`, `audit_logs` | **AU** Needs `version`; optional `reason`; final | Cần `version`; không hoàn tác |
| IN-07 | `POST /o/interviews/{id}/complete` | none yet / chưa có | `interview.complete` | W `interviews`, `audit_logs` | **AU** Needs `version`. An Interviewer only completes interviews they participate in. Does not submit feedback | Cần `version`. Interviewer chỉ hoàn tất buổi có tham gia. Không tự gửi đánh giá |
| IN-08 | `POST /o/interviews/{id}/reopen` | none yet / chưa có | `interview.update` | W `interviews`, `audit_logs` | **AU** Planned for T8 (T5-19, Project Owner 2026-12-22). `completed` → `scheduled`, needs `version` and `reason`; only while no feedback is submitted. Cancelled interviews are not reopened | Dự kiến làm ở T8 (T5-19). `completed` → `scheduled`, cần `version`, `reason`; chỉ khi chưa ai gửi đánh giá. Buổi đã hủy không mở lại |
| FB-01 | `GET /o/interviews/{id}/feedback` | `candidate-detail` | `interview_feedback.view` | R `interview_feedback`, `interview_participants` | Submitted feedback in scope, plus the caller's own draft. Nobody sees another person's draft | Đánh giá đã gửi trong phạm vi và bản nháp của chính mình. Không ai xem nháp của người khác |
| FB-02 | `PUT /o/interviews/{id}/feedback/mine` | `interview-feedback` | `interview_feedback.create` for a new draft, `interview_feedback.update_draft` for an existing one | W `interview_feedback` | Active participant only; creates or updates the draft | Chỉ người đang tham gia; tạo hoặc sửa bản nháp |
| FB-03 | `POST /o/interviews/{id}/feedback/mine/submit` | `interview-feedback` | `interview_feedback.submit` | W `interview_feedback`, `audit_logs` | **TX AU** Lock the draft row. `recommendation` is required at submission (proposal). Final: the DB trigger blocks later changes | Khóa dòng nháp. Bắt buộc `recommendation` khi gửi (đề xuất). Gửi xong không sửa được, trigger DB chặn |

Feedback is accepted from every `participantRole`. Whether it may be submitted before the interview is completed is open (Q-05). / Mọi `participantRole` đều được đánh giá. Có được gửi trước khi buổi phỏng vấn hoàn tất hay không chưa chốt (Q-05).

## State transitions / Chuyển trạng thái

| From / Từ | To / Đến |
|---|---|
| Interview `scheduled` | `scheduled` (reschedule / đổi lịch), `completed`, `cancelled` |
| Interview `completed`, `cancelled` | none / không |
| Feedback `draft` | `submitted` |
| Feedback `submitted` | none / không |

A replacement for a cancelled interview is a new interview with `rescheduledFromInterviewId`. / Buổi thay thế cho buổi đã hủy là một interview mới có `rescheduledFromInterviewId`.

## Fields / Trường dữ liệu

| UI field | JSON | DB column | Rule / Quy tắc |
|---|---|---|---|
| Interview type | `interviewType` | `interviews.interview_type` | `onsite`, `online`, `phone` |
| Date, Start, End | `scheduledStart`, `scheduledEnd` | `scheduled_start`, `scheduled_end` | FE combines date, time and time zone into an ISO instant; end after start / FE ghép ngày, giờ, múi giờ; kết thúc sau bắt đầu |
| Time zone | `timezone` | `interviews.timezone` | IANA name, ≤ 80 |
| Meeting link | `meetingUrl` | `meeting_url` | Required for `online`; `https` only (proposal) / Bắt buộc với `online` |
| Location (no UI field yet / chưa có trên UI) | `locationDetails` | `location_details` | For `onsite` / Dùng cho `onsite` |
| Description | `description` | `description` | Optional / Không bắt buộc |
| Participants | `participants[].membershipId`, `.participantRole` | `interview_participants.membership_id`, `participant_role` | `interviewer`, `observer`, `coordinator` |
| Recommendation | `recommendation` | `interview_feedback.recommendation` | `strong_yes`, `yes`, `no`, `strong_no` |
| Strengths, Concerns, Notes | `strengths`, `concerns`, `notes` | same names / cùng tên | Optional text / Văn bản không bắt buộc |
