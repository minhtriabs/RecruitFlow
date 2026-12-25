# I/O — Recruitment / Tuyển dụng

> `artifact_status: DRAFT` · Notation / Ký hiệu: [README](README.md) · Rules / Quy tắc: [04](../04-recruitment.md)

## Shared types / Kiểu dùng chung

```ts
type JobInput = {
  title: string, employmentType: 'full_time'|'part_time'|'contract'|'internship'|'freelance',
  workplaceType: 'onsite'|'hybrid'|'remote', location?: string|null, headcount: int,
  salaryMin?: money|null, salaryMax?: money|null, description?: string|null
}
type JobStatus = 'draft'|'open'|'paused'|'closed'|'cancelled'
type Job = Required<JobInput> & {
  id: uuid, salaryCurrency: 'VND', status: JobStatus, openedAt: time|null, closedAt: time|null, cancelledAt: time|null,
  assignees: { membershipId: uuid, displayName: string }[], version: int, createdAt: time, updatedAt: time
}
type JobListItem = Job & { activeByStage: { stageId: uuid, count: int }[], hiredCount: int }
type Stage = { id: uuid, name: string, position: int, stageType: 'active'|'hired'|'rejected'|'withdrawn', isDefault: boolean, isActive: boolean, locked: boolean, used: boolean, canDelete: boolean }
type StageRef = { id: uuid, name: string, stageType: Stage['stageType'] }
type ApplicationStatus = 'active'|'rejected'|'withdrawn'|'hired'
type Application = {
  id: uuid, job: { id: uuid, title: string }, candidate: { id: uuid, fullName: string }, stage: StageRef,
  status: ApplicationStatus, source: string|null, appliedAt: time, version: int,
  nextInterview: { id: uuid, scheduledStart: time }|null
}
type CandidateInput = { fullName: string, email?: string|null, phone?: string|null, location?: string|null, summary?: string|null, notes?: string|null }
type CandidateFile = { id: uuid, fileName: string, mimeType: string, sizeBytes: int, createdAt: time }
type Candidate = Required<CandidateInput> & { id: uuid, status: 'active'|'archived', archivedAt: time|null, files: CandidateFile[], version: int, createdAt: time, updatedAt: time }
type CandidateListItem = Pick<Candidate,'id'|'fullName'|'email'|'phone'|'location'|'status'|'createdAt'> & { latestApplication: Pick<Application,'id'|'job'|'stage'|'status'>|null }
type HistoryItem = { id: uuid, fromStage: StageRef|null, toStage: StageRef, changedBy: { membershipId: uuid, displayName: string }, reason: string|null, changedAt: time }
```

`notes` is left out of every candidate response for people without `candidate.notes.view` (T6-1, Q-03). `Candidate.version` needs [007]. CD-01 lists only fields without `notes`. / `notes` không có trong mọi response ứng viên với người không có `candidate.notes.view` (T6-1). `Candidate.version` cần [007].

## Jobs / Việc làm

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| JB-01 `GET /o/jobs` | Query `q?`, `status?`, `workplaceType?`, `assignedTo?` (membership) | Read `jobs`, active assignments, application counts by stage | Rows and counts / Dòng và số đếm | `200 JobListItem[]` + page |
| JB-02 `POST /o/jobs` | `JobInput & { status: 'draft'\|'open', membershipIds?: uuid[] }` | **TX** read member statuses; if `open`: LOCK the organization row, count `open` jobs, read `jobs.open.max` from billing; insert `jobs` (creator and updater `me`; `opened_at` if opened; `draft` when over the limit, T5-17) and assignments **+audit** | New row, open count / Dòng mới, số job đang mở. `23514` `ck_jobs_salary`: validation missed / kiểm tra sót | `201 { job: Job, warnings: { code: 'JOB_SAVED_AS_DRAFT', reason: 'ENTITLEMENT_REQUIRED' }[] }` |
| JB-03 `GET /o/jobs/{id}` | — | Read job and active assignments | One row / Một dòng | `200 Job` |
| JB-04 `PATCH /o/jobs/{id}` | `Partial<JobInput> & { version }` | Update where `version` matches and not terminal; `version+1` **+audit** | 0 or 1 row / 0 hoặc 1 dòng | `200 Job`. `VERSION_CONFLICT`, `INVALID_STATE` |
| JB-05 `POST /o/jobs/{id}/status` | `{ version, status: 'open'\|'paused'\|'closed'\|'cancelled', reason?: string }`; `reason` (≤ 500) required for `cancelled` (T5-19), kept in the audit row / bắt buộc khi hủy, lưu trong audit | To `open`: LOCK the organization row and count `open` jobs first (T5-17). To `cancelled` or `closed`: **TX** LOCK the job; move its `active` applications to the `rejected` stage and add history rows with reason `job_cancelled` or `job_closed` (T5-20, T5-21). LOCK and read the job first; same status as stored → no write (T5-15). Otherwise update `status` and its time column; `version+1` **+audit** | 0 or 1 row / 0 hoặc 1 dòng | `200 Job`. `VERSION_CONFLICT`, `INVALID_STATE`, `ENTITLEMENT_REQUIRED` (403) |
| JB-07 `POST /o/jobs/{id}/reopen` | `{ version, reason }` | **TX** LOCK the job; set `paused` if `opened_at` is set, else `draft` (T5-19d); clear `closed_at` or `cancelled_at`, keep `opened_at`; restore applications closed with reason `job_cancelled` or `job_closed` to their previous stage with a history row, only when the candidate is `active` (candidate rows locked in share mode); others are kept and listed as `skippedApplicationIds` in the audit metadata (T6-17) **+audit** | 0 or 1 row, restored count / 0 hoặc 1 dòng, số hồ sơ khôi phục | `200 Job`. `VERSION_CONFLICT`; `INVALID_STATE`: not `closed` or `cancelled` |
| JB-06 `PUT /o/jobs/{id}/assignments` | `{ membershipIds: uuid[] }`, full list / toàn bộ danh sách | **TX** LOCK the job; insert new people; set `revoked_at` for missing ones **+audit** | Current assignments. `23505` `uq_job_assignments_active` | `200 Job` |

## Candidates and files / Ứng viên và file

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| CD-01 `GET /o/candidates` | Query `q?`, `status?` (`active` default, `archived`, `all`), `jobId?`, `stageId?`, `limit?`, `cursor?` | Read `candidates` within scope; latest application within scope with job title and stage | Rows / Các dòng | `200 CandidateListItem[]` + page |
| CD-02 `POST /o/candidates` | `CandidateInput` (blank optional texts become `null`; email lower-cased and trimmed) | Insert `candidates`; read up to 10 others with the same email **+audit** | New row, possible duplicates / Dòng mới, người có thể trùng | `201 { candidate: Candidate, possibleDuplicates: { id, fullName }[] }`. `403` when `notes` is sent without `candidate.notes.view` |
| CD-03 `GET /o/candidates/{id}` | — | Read candidate within scope and its `active` files | Rows / Các dòng | `200 Candidate` |
| CD-04 `PATCH /o/candidates/{id}` | `Partial<CandidateInput> & { version }` [007] | **TX** LOCK the candidate; compare; update changed columns, `version+1` **+audit** (field names only) | 0 or 1 row / 0 hoặc 1 dòng | `200 Candidate`. `VERSION_CONFLICT`; `INVALID_STATE`: `archived`; `422` empty body |
| CD-05 `POST /o/candidates/{id}/archive` | `{ version }` [007] | **TX** LOCK the candidate; count `active` applications; set `status`, `archived_at`, `version+1` **+audit** | Candidate, active count / Ứng viên, số hồ sơ đang xử lý | `200 Candidate`. `VERSION_CONFLICT`. `INVALID_STATE`: has an active application (T6-2) / còn hồ sơ đang xử lý |
| CD-06 `POST /o/candidates/{id}/restore` | `{ version }` | **TX** LOCK the candidate; set `status=active`, clear `archived_at`, `version+1` **+audit** | 0 or 1 row / 0 hoặc 1 dòng | `200 Candidate`. `VERSION_CONFLICT` |
| CF-01 `POST /o/candidates/{id}/files` | `multipart/form-data`, one part `file` (PDF or DOCX, ≤ 10 MB) | Store the bytes (key `{organizationId}/{candidateId}/{uuid}`); **TX** LOCK the organization, then the candidate (share); sum `active` sizes; insert `candidate_files { storage_provider, storage_key, original_file_name, mime_type, size_bytes, uploaded_by_membership_id: me }` **+audit** | New row; on failure BE deletes the stored file / Dòng mới; lỗi thì BE xóa file đã lưu | `201 CandidateFile`. `400` not multipart; `413`; `422` on `file` (`REQUIRED`, `INVALID`); `409 INVALID_STATE`; `403 ENTITLEMENT_REQUIRED` |
| CF-02 `GET /o/candidates/{id}/files/{fileId}/download` | — | Read the active file within scope; **+audit** | `storage_key` (BE only / chỉ BE dùng) | `200 { url, expiresAt: time }`; `url` is a path under `/api/v1` for the local driver / là đường dẫn dưới `/api/v1` với driver cục bộ |
| CF-03 `DELETE /o/candidates/{id}/files/{fileId}` | — | **TX** LOCK the candidate (share) and the file; update `status=deleted`, `deleted_at` **+audit**; after commit remove the bytes | 0 or 1 row / 0 hoặc 1 dòng | `204`. `INVALID_STATE`: `archived` |
| CF-04 `GET /o/candidates/{id}/files/{fileId}/content` | Query `expires`, `signature` (from CF-02) | Read the active file within scope; read the bytes | — | `200` bytes, `Content-Type` stored, `Content-Disposition: attachment`; `404` bad or expired signature |

## Applications / Hồ sơ ứng tuyển

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| AP-01 `GET /o/applications` | Query `jobId?`, `candidateId?`, `status?`, `limit?`, `cursor?` | Read applications within scope with candidate, job, stage, next interview (T7-10) | Rows / Các dòng | `200 Application[]` + page |
| AP-02 `POST /o/applications` | `{ jobId, candidateId, source? }` | **TX** LOCK job then candidate (shared lock / khóa chia sẻ); read the default stage; insert `applications` and first history row (`from_stage_id` empty / trống) **+audit** | `23505` `uq_applications_one_active` | `201 Application`. `DUPLICATE`. `INVALID_STATE`: job not `open` or candidate archived / job không `open` hoặc ứng viên đã lưu trữ. `422`: unknown job or candidate / job hoặc ứng viên không tồn tại |
| AP-03 `GET /o/applications/{id}/history` | Query `limit?`, `cursor?` | Read `application_stage_history` with stages and actor | Rows / Các dòng | `200 HistoryItem[]` + page |
| AP-04 `POST /o/applications/{id}/move` | `{ version, toStageId, reason? }` | **TX** LOCK the application, then the target stage (shared / chia sẻ); update `stage_id` **and** `status` together, `version+1`; insert history **+audit** | Stage, row count | `200 Application`. `VERSION_CONFLICT`. `INVALID_STATE`: application not `active`, or stage disabled or not `active` type / hồ sơ không `active`, hoặc stage đã tắt hay không phải loại `active`. `422`: unknown stage. Same stage → `200` (T7-5) |
| AP-05 `POST /o/applications/{id}/reject` | `{ version, reason }` (T7-1) | As AP-04 with the `rejected` stage / Như AP-04 với stage `rejected` | As AP-04 / Như AP-04 | `200 Application`. `VERSION_CONFLICT`, `INVALID_STATE` |
| AP-06 `POST /o/applications/{id}/withdraw` | `{ version, reason? }` | As AP-04 with the `withdrawn` stage / Như AP-04 với stage `withdrawn` | As AP-04 / Như AP-04 | `200 Application`. `VERSION_CONFLICT`, `INVALID_STATE` |
| AP-07 `PATCH /o/applications/{id}` | `{ version, source: string\|null }` | Update `source`, `version+1` **+audit** | 0 or 1 row / 0 hoặc 1 dòng | `200 Application`. `VERSION_CONFLICT` |
| AP-08 `POST /o/applications/{id}/restore` | `{ version, reason }` | **TX** LOCK the application, the job (shared) and the candidate (shared); read the last history row; back to its `from_stage_id`, or the default stage if that one is disabled (T7-4); `version+1`; insert history **+audit** | Row, job and candidate status | `200 Application`. `VERSION_CONFLICT`. `INVALID_STATE`: application `active`, job not `open`/`paused`, candidate `archived` (C1). `DUPLICATE`: another active application for the job |
| AP-09 `POST /o/applications/{id}/hire` | `{ version, reason? }` (T7-2) | As AP-04 with the `hired` stage / Như AP-04 với stage `hired` | As AP-04 / Như AP-04 | `200 Application`. `VERSION_CONFLICT`, `INVALID_STATE` |

## Pipeline and dashboard / Pipeline và dashboard

PL-02 to PL-05 need the `pipeline.manage` permission from the seed change in [006]. / PL-02 đến PL-05 cần quyền `pipeline.manage` trong phần sửa seed của [006].

| ID | 1. FE → BE | 2. BE → DB | 3. DB → BE | 4. BE → FE |
|---|---|---|---|---|
| PL-01 `GET /o/pipeline-stages` | — | Read stages and whether applications or history use them | Rows and usage / Dòng và tình trạng sử dụng | `200 Stage[]` in position order, no paging / theo thứ tự, không phân trang |
| PL-02 `POST /o/pipeline-stages` | `{ name }` | **TX** LOCK all stages; shift positions; insert `{ stage_key, name, position, stage_type: 'active' }` before Hired / trước Hired **+audit** | `23505`: `uq_pipeline_stages_position`, `uq_pipeline_stages_org_key` | `201 Stage[]` (full list / toàn bộ) |
| PL-03 `PATCH /o/pipeline-stages/{id}` | `{ name?, isActive? }` | **TX** LOCK the stage; count active applications in it; update **+audit** | Stage, count. `23514` `ck_pipeline_stages_default`, `ck_pipeline_stages_terminal_enabled` [007] | `200 Stage`. `INVALID_STATE`: locked, or still has applications / bị khóa hoặc còn hồ sơ |
| PL-04 `PUT /o/pipeline-stages/order` | `{ stageIds: uuid[] }`, all middle stages / mọi stage giữa | **TX** LOCK all stages; move to unused high positions, then to final ones **+audit** | Rows. `23505` `uq_pipeline_stages_position` | `200 Stage[]`. `INVALID_STATE`: the list is out of date / danh sách đã cũ |
| PL-05 `DELETE /o/pipeline-stages/{id}` | — | **TX** delete a middle stage **+audit** | `23503`: used before / đã từng dùng | `204`. `INVALID_STATE` |
| DB-01 `GET /o/dashboard` | — | Read counts and the next interviews within scope (T7-11) | Numbers and rows / Số và dòng | `200 { openJobs: int, activeByStage: { stage: StageRef, count: int }[], upcomingInterviews: { id, scheduledStart, candidateName, jobTitle }[] }`; interviews of `active` applications only, at most 10 (T7-6) |
