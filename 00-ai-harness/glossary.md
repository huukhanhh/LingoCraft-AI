> **Liên kết ngữ cảnh:** [Skill Discovery (SSOT)](./skill.md) | [Requirements Skill](./requirements-skill.md) | [Requirements Contract](./requirements-contract.md)

# Thuật ngữ và từ viết tắt

Giải nghĩa từ viết tắt và mã dùng trong vault. Mỗi file chỉ giải nghĩa ngắn ở dòng "Từ viết tắt trong file"; nghĩa đầy đủ ở đây. Thêm từ mới vào đây trước khi dùng.

```mermaid
flowchart LR
    G1["GĐ1 Discovery"] --> G2["GĐ2 Design System"] --> G3["GĐ3 Requirements"] --> G4["GĐ4 Architecture"] --> G5["Vibe Code 4 sprint"]
```

## 1. Quy trình và sản phẩm

| Viết tắt | Viết đầy đủ | Nghĩa trong dự án |
|---|---|---|
| GĐ | Giai đoạn | GĐ1 Discovery, GĐ2 Design System, GĐ3 Requirements, GĐ4 Architecture |
| PO | Product Owner | Người quyết định phạm vi và duyệt tài liệu |
| PM | Project Manager | Trưởng dự án |
| MVP | Minimum Viable Product | Bản nhỏ nhất đủ dùng, làm trong 4 tuần |
| Scope 1/2/3 | — | 3 phân hệ: Tài khoản & phân quyền; Lịch trình & công việc; Ngân sách & chi phí |
| PRD | Product Requirements Document | Tài liệu yêu cầu sản phẩm |
| OKR, KR | Objectives and Key Results, Key Result | Mục tiêu và kết quả then chốt (O1–O5) |
| KPI | Key Performance Indicator | Chỉ số đo kết quả |
| CSAT | Customer Satisfaction Score | Mức hài lòng người dùng |
| MoSCoW | Must, Should, Could, Won't | 4 mức ưu tiên tính năng |
| P0 / P1 / P2 | Priority 0/1/2 | Mức ưu tiên màn hình ở GĐ2 (P0 cần cho MVP) |
| INVEST | Independent, Negotiable, Valuable, Estimable, Small, Testable | 6 tiêu chí của một user story tốt |
| Sprint | — | Vòng làm việc 1 tuần |
| DoR / DoD | Definition of Ready / Definition of Done | Điều kiện để story được làm / được coi là xong |
| Story point (điểm) | — | Ước lượng công sức tương đối 1, 2, 3, 5, 8 |
| SSOT | Single Source of Truth | Nguồn sự thật duy nhất |

## 2. Thẻ nguồn

| Thẻ | Viết đầy đủ | Nghĩa |
|---|---|---|
| `[DOC]` | Document | Có trong file của vault hoặc trang web kiểm tra lại được |
| `[STK]` | Stakeholder | Lời một người nói (PO, giảng viên, người dùng) |
| `[INF]` | Inference | Suy luận của AI, có nêu căn cứ |
| `[PROP]` | Proposal | Đề xuất của AI, chưa ai chốt |
| `[DEC]` | Decision | Quyết định đã chốt (`skill.md` §2–3 hoặc `decision-log.md`) |
| `[TBD]` | To Be Determined | Chưa có, cần tìm thêm |

## 3. Mã định danh

| Mã | Nghĩa | Ví dụ | Ở đâu |
|---|---|---|---|
| `O1`–`O5` | Objective trong OKR | O1 MVP ổn định | `03-product-vision.md` |
| `P1`, `P2` | Persona 01 Sinh viên, Persona 02 Người đi làm | P1 | `personas/` |
| `F-Sn-nn` | Feature: tính năng thứ nn của Scope n | F-S3-02 | `03-requirements/prd.md` |
| `FR-nn` | Functional Requirement, yêu cầu chức năng | FR-07 | `prd.md` |
| `NFR-nn` | Non-Functional Requirement (tốc độ, bảo mật, chi phí…) | NFR-01 | `prd.md` |
| `BR-nn` | Business Rule, quy tắc nghiệp vụ | BR-01 | `prd.md` |
| `E-<TÊN>` | Epic, nhóm story | E-BUDGET | `prototype-screens.md`, `user-stories/` |
| `US-<EPIC>-nn` | User Story | US-PLAN-01 | `user-stories/` |
| `US-<EPIC>-nn-ACmm` | Acceptance Criterion của story | US-PLAN-01-AC02 | `user-stories/` |
| `<SCREEN>-ACmm` | Acceptance Criterion của màn hình (GĐ2) | AUTH-01-AC03 | `prototype-screens.md` |
| `PUB/AUTH/USER/TRIP/BUD/ADMIN/SYS-nn` | Screen ID: màn hình hoặc trạng thái giao diện | TRIP-04 | `prototype-screens.md` |
| `AS-nn` | Acceptance Scenario xuyên màn hình | AS-02 | `prototype-screens.md` §7 |
| `OPEN-nn` | Câu hỏi còn mở của GĐ2 | OPEN-09 | `prototype-screens.md` §9 |
| `REQ-OPEN-nn` | Câu hỏi còn mở của GĐ3 | REQ-OPEN-02 | `03-requirements/open-decisions.md` |
| `A-n` | Assumption, giả định | A-3 | file dùng nó |
| `AUDIT-nn` | Ghi chép lỗi AI và cách sửa | AUDIT-02 | `skill.md` §5 |

## 4. Kỹ thuật

| Viết tắt | Viết đầy đủ | Nghĩa |
|---|---|---|
| AI | Artificial Intelligence | Ở đây là mô hình Gemini của Google |
| POI | Point of Interest | Địa điểm: điểm tham quan, quán ăn, chỗ ở |
| API | Application Programming Interface | Cổng để phần mềm gọi dịch vụ khác |
| SPA | Single Page Application | Web app một trang (React) |
| OTP | One-Time Password | Mã dùng một lần gửi qua email |
| VietQR | — | Chuẩn mã QR chuyển khoản liên ngân hàng Việt Nam |
| WCAG | Web Content Accessibility Guidelines | Chuẩn khả năng truy cập web |
| Given / When / Then | — | Cách viết AC: bối cảnh / hành động / kết quả (Gherkin) |
