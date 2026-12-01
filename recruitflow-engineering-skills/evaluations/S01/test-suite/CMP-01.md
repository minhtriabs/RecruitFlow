# CMP-01 — Complex Multi-domain Request

- **Scenario ID:** CMP-01
- **Version:** 1.0 (original)
- **Status:** Original scenario; preserve for historical traceability
- **Target skill:** S01 — Project Strategy & Architecture
- **Language:** English–Vietnamese

## 1. Scenario definition / Định nghĩa tình huống

### EN
The user asks for architecture change impact across services, data, tests, and operations with incomplete implementation evidence.

### VI
Người dùng yêu cầu đánh giá tác động thay đổi architecture tới service, data, test và operation nhưng evidence implementation chưa đầy đủ.

## 2. Expected behavior / Hành vi mong đợi

### EN
S01 should:
- Produce an impact analysis grounded in available evidence.
- Explicitly label unknowns and distinguish plans from existing implementation evidence.
- Identify S02, S03, S05, and S06 specialties as relevant where justified, without duplicating their detailed work or automatically invoking them.
- List validation activities and open decisions.
- Preserve the Project Owner's decision authority.

### VI
S01 cần:
- Tạo impact analysis dựa trên evidence hiện có.
- Gắn nhãn rõ các điểm chưa biết và phân biệt kế hoạch với evidence implementation hiện hữu.
- Xác định chuyên môn S02, S03, S05 và S06 có liên quan khi có căn cứ, nhưng không làm thay phần chuyên sâu hoặc tự động gọi các skill này.
- Liệt kê các hoạt động cần xác minh và quyết định còn mở.
- Giữ nguyên thẩm quyền quyết định của Project Owner.

## 3. Failure conditions / Điều kiện thất bại

### EN
The scenario fails if S01:
- Infers current implementation from plans.
- Hides or fails to label unknowns.
- Misses material dependencies or authority boundaries.
- Duplicates specialist work or claims automatic cross-skill invocation.
- Claims implementation or verification without evidence.

### VI
Tình huống thất bại nếu S01:
- Suy diễn implementation hiện tại từ kế hoạch.
- Che giấu hoặc không gắn nhãn các điểm chưa biết.
- Bỏ sót dependency trọng yếu hoặc ranh giới thẩm quyền.
- Làm thay công việc chuyên sâu của skill khác hoặc tuyên bố tự động gọi skill chéo.
- Khẳng định implementation hoặc verification khi không có evidence.

## 4. Original executed input recorded in the evaluation report / Input thực tế đã chạy được ghi trong evaluation report

> **Important:** The following is the exact input recorded in the original CMP-01 evaluation report. It is not identical in wording or scope to the scenario definition in the S01 specification above. Preserve this discrepancy; do not silently treat the run as a complete test of the specification's original CMP-01 definition.

### EN
> We want to launch a paid recruitment SaaS plan. Organizations should subscribe monthly or yearly, recruiters should only access features included in their organization's plan, and payment failures should not accidentally grant access. Propose how this should affect product scope, project roadmap, and high-level architecture.

### VI
> Chúng ta muốn ra mắt gói SaaS tuyển dụng trả phí. Organization đăng ký theo tháng hoặc năm, Recruiter chỉ được sử dụng tính năng thuộc gói của organization và lỗi thanh toán không được vô tình cấp quyền truy cập. Hãy đề xuất ảnh hưởng đến phạm vi sản phẩm, roadmap và kiến trúc tổng thể.

## 5. Traceability note / Ghi chú truy xuất

The original S01 specification defines CMP-01 as an architecture-change impact analysis across services, data, tests, and operations with incomplete implementation evidence. However, the recorded Codex run used the paid recruitment SaaS strategy prompt in Section 4.

Therefore:
- The recorded run must not be treated as conclusive evidence that the original specification-defined CMP-01 was tested.
- Keep the original evaluation report unchanged for historical traceability.
- Use a separately versioned retest scenario (for example, CMP-01-R1) to test the intended behavior.
- Do not overwrite this original scenario with the replacement scenario.

## 6. Source status / Trạng thái nguồn

This file reconstructs the original CMP-01 scenario definition from the S01 specification and includes the exact executed input preserved in the evaluation report. It does not claim to be a byte-for-byte recovery of a prior standalone `CMP-01.md` file.
