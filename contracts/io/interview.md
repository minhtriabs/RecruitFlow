# I/O — Interview & Evaluation / Phỏng vấn và đánh giá

> `artifact_status: DRAFT` · Notation / Ký hiệu: [README](README.md) · Rules / Quy tắc: [05](../05-interview-evaluation.md)

## Shared types / Kiểu dùng chung

```ts
type ParticipantRole = 'interviewer'|'observer'|'coordinator'
type Participant = { membershipId: uuid, displayName: string, participantRole: ParticipantRole }
type Interview = {
  id: uuid, interviewType: 'onsite'|'online'|'phone', status: 'scheduled'|'completed'|'cancelled',
  scheduledStart: time, scheduledEnd: time, timezone: string,
  locationDetails: string|null, meetingUrl: string|null, description: string|null,
  application: { id: uuid }, candidate: { id: uuid, fullName: string }, job: { id: uuid, title: string },
  participants: Participant[], myParticipantRole: ParticipantRole|null,
  rescheduledFromInterviewId: uuid|null, completedAt: time|null, cancelledAt: time|null,
  cancellationReason: string|null, version: int
}
type Feedback = {
  id: uuid, author: { membershipId: uuid, displayName: string }, status: 'draft'|'submitted',
  recommendation: 'strong_yes'|'yes'|'no'|'strong_no'|null,
  strengths: string|null, concerns: string|null, notes: string|null, submittedAt: time|null, updatedAt: time
}
```

## Interviews / Phỏng vấn

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| IN-01 `GET /o/interviews` | Query `from?`, `to?` (both required for the calendar / lịch bắt buộc cả hai), `participantId?`, `applicationId?`, `status?` | Read interviews, active participants, application, candidate, job, limited by scope | Rows / Các dòng | `200 Interview[]` + page |
| IN-02 `POST /o/interviews` | `{ applicationId, interviewType, scheduledStart, scheduledEnd, timezone, locationDetails?, meetingUrl?, description?, rescheduledFromInterviewId?, participants: { membershipId, participantRole }[] }` | **TX** LOCK the application; read memberships; insert `interviews` (`created_by_membership_id: me`) and participants **+audit** | Application status, member statuses. `23505`: `uq_interview_one_active_coordinator`, `uq_interview_participants_active_member`. `23514`: `ck_interviews_time`, `ck_interviews_online_url` | `201 Interview`. `INVALID_STATE`: application not `active` / hồ sơ không `active` |
| IN-03 `GET /o/interviews/{id}` | — | Read as IN-01 / Đọc như IN-01 | One row / Một dòng | `200 Interview` |
| IN-04 `PATCH /o/interviews/{id}` | `{ version, interviewType?, scheduledStart?, scheduledEnd?, timezone?, locationDetails?, meetingUrl?, description? }` | Update where `version` matches and `scheduled`; `version+1` **+audit** | Updated row or 0 rows / Dòng đã sửa hoặc 0 dòng | `200 Interview`. `VERSION_CONFLICT`, `INVALID_STATE` |
| IN-05 `PUT /o/interviews/{id}/participants` | `{ participants: { membershipId, participantRole }[] }`, full list / toàn bộ danh sách | **TX** LOCK the interview; read all participant rows including revoked, and their feedback status. Missing people: `revoked_at`. Role change or return: update the **same** row. New people: insert. Clear the old coordinator before setting the new one **+audit** | Participant rows. `23505` as IN-02 | `200 Interview`. `INVALID_STATE`: not `scheduled`, or removing someone with submitted feedback (Q-05) / không `scheduled`, hoặc gỡ người đã gửi đánh giá |
| IN-06 `POST /o/interviews/{id}/cancel` | `{ version, reason? }` | Update `status`, `cancelled_at`, `cancellation_reason`, `version+1` **+audit** | 0 or 1 row / 0 hoặc 1 dòng | `200 Interview`. `VERSION_CONFLICT`, `INVALID_STATE` |
| IN-07 `POST /o/interviews/{id}/complete` | `{ version }` | Update `status`, `completed_at`, `version+1` **+audit** | 0 or 1 row / 0 hoặc 1 dòng | `200 Interview`. `VERSION_CONFLICT`, `INVALID_STATE` |

## Feedback / Đánh giá

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| FB-01 `GET /o/interviews/{id}/feedback` | — | Read submitted feedback, plus the draft whose participant is `me` | Rows / Các dòng | `200 { mine: Feedback\|null, submitted: Feedback[] }`, no paging / không phân trang |
| FB-02 `PUT /o/interviews/{id}/feedback/mine` | `{ recommendation, strengths, concerns, notes }`, each may be `null` / mỗi trường có thể `null` | Read the active participant row of `me`; insert or update the draft with `ON CONFLICT (interview_participant_id)` | Draft. `55000`: already submitted / đã gửi | `200 Feedback`. `PERMISSION_DENIED`: not a current participant / không đang tham gia. `INVALID_STATE` |
| FB-03 `POST /o/interviews/{id}/feedback/mine/submit` | empty; FE saves with FB-02 first / trống; FE lưu bằng FB-02 trước | **TX** LOCK the draft; set `status=submitted`, `submitted_at` **+audit** | Draft row, or none / Dòng nháp hoặc không có | `200 Feedback`. `INVALID_STATE`: no draft, already submitted, or too early (Q-05) / không có nháp, đã gửi, hoặc chưa đến giờ. `VALIDATION_FAILED` on `recommendation` when empty / khi trống |
