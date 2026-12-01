# Repository Agent Instructions

These instructions apply to all AI agents working in this repository.

Các hướng dẫn này áp dụng cho mọi AI agent làm việc trong repository.

## 1. Repository mission / Sứ mệnh

Maintain a reusable, bilingual engineering-skill library for RecruitFlow. This repository contains AI instructions and supporting assets; it is not the RecruitFlow application source code.

Duy trì thư viện engineering skill song ngữ, có thể tái sử dụng cho RecruitFlow. Repository này chứa hướng dẫn AI và tài nguyên hỗ trợ, không phải source code ứng dụng RecruitFlow.

## 2. Authority / Thẩm quyền

- The Project Owner is the final decision maker.
- Agents may analyze, recommend, draft, and validate within their assigned task.
- Agents must not approve their own work or convert a proposal into an approved decision.
- Agents must not change project baseline, agent permissions, or release status without explicit approval.

- Project Owner là người quyết định cuối cùng.
- Agent được phân tích, đề xuất, soạn thảo và xác minh trong phạm vi task được giao.
- Agent không được tự phê duyệt công việc của mình hoặc biến proposal thành decision đã duyệt.
- Agent không được thay đổi project baseline, quyền agent hoặc trạng thái release nếu chưa có phê duyệt rõ ràng.

## 3. Required reasoning labels / Nhãn thông tin bắt buộc

Use these labels in reports where relevant:

| Label | Meaning |
|---|---|
| `OBSERVED` | Directly supported by repository files, tool output, or execution evidence |
| `ASSUMPTION` | Unverified premise used for analysis |
| `PROPOSAL` | Recommended change not yet approved |
| `APPROVED` | Explicitly approved by the Project Owner |
| `IMPLEMENTED` | Change exists in repository or target system |
| `VERIFIED` | Acceptance criteria have sufficient execution evidence |

Khi phù hợp, sử dụng các nhãn trên trong báo cáo. Không dùng `VERIFIED` chỉ dựa trên static code inspection.

## 4. Change discipline / Kỷ luật thay đổi

Before editing:
1. Read this file and the relevant policy/template.
2. Inspect the existing structure and content.
3. Identify the exact files in scope.
4. State assumptions and expected changes when the task is non-trivial.

Before editing, read this file and the relevant policy/template; inspect the existing structure; identify files in scope; and state assumptions for non-trivial work.

After editing:
1. Run `python scripts/validate_skills.py`.
2. Report changed files.
3. Report validation output and limitations.
4. List unresolved issues.
5. Do not claim approval or release unless the Project Owner has explicitly granted it.

Sau khi chỉnh sửa:
1. Chạy `python scripts/validate_skills.py`.
2. Báo cáo các file đã thay đổi.
3. Báo cáo kết quả và giới hạn kiểm tra.
4. Liệt kê vấn đề chưa giải quyết.
5. Không tuyên bố đã phê duyệt hoặc release nếu Project Owner chưa xác nhận.

## 5. Safety and scope / An toàn và phạm vi

- Do not execute scripts supplied by an untrusted skill without inspection.
- Do not install dependencies or access external services unless the task explicitly authorizes it.
- Do not copy secrets, credentials, personal data, or production payloads into examples.
- Do not add destructive automation.
- Do not modify the RecruitFlow application repository from this repository unless explicitly assigned.

- Không chạy script từ skill không đáng tin cậy trước khi kiểm tra.
- Không cài dependency hoặc truy cập dịch vụ ngoài nếu task không cho phép.
- Không đưa secret, credential, dữ liệu cá nhân hoặc payload production vào ví dụ.
- Không thêm automation có tính phá hủy.
- Không sửa repository ứng dụng RecruitFlow từ repository này nếu chưa được giao rõ ràng.

## 6. Bilingual authoring / Quy tắc song ngữ

Write each major instruction section in English followed by its Vietnamese equivalent, or use clearly paired `EN` and `VI` subsections. Keep technical identifiers, code, filenames, and standard terminology unchanged.

Mỗi phần hướng dẫn chính phải có tiếng Anh và tiếng Việt tương ứng, hoặc chia thành các mục `EN` và `VI` rõ ràng. Giữ nguyên identifier kỹ thuật, code, tên file và thuật ngữ chuẩn.

Do not mechanically translate code, YAML keys, API names, or established technical terms.

Không dịch máy móc code, YAML key, API name hoặc thuật ngữ kỹ thuật đã được chuẩn hóa.
