> **Liên kết ngữ cảnh:** [Skill Discovery (SSOT)](./skill.md) | [Requirements Skill](./requirements-skill.md) | [Requirements Contract](./requirements-contract.md)

# Thuật ngữ và từ viết tắt

Giải nghĩa từ viết tắt và mã dùng trong vault. Mỗi file chỉ giải nghĩa ngắn ở dòng "Từ viết tắt trong file"; nghĩa đầy đủ ở đây. Thêm từ mới vào đây trước khi dùng.

```mermaid
flowchart LR
    G1["GĐ1 Discovery (T1)"] --> G2["GĐ2 Design System (T2)"] --> G3["GĐ3 Requirements + Architecture (T2)"] --> G4["GĐ4 Vibe Code (T3-T4)"] --> G5["GĐ5 Release & Showcase (T5-T6)"]
```

## 1. Quy trình và sản phẩm

| Viết tắt | Viết đầy đủ | Nghĩa trong dự án |
|---|---|---|
| GĐ | Giai đoạn | GĐ1 Discovery, GĐ2 Design System, GĐ3 Requirements (gồm phần Architecture cuối T2), GĐ4 Vibe Code, GĐ5 Release & Showcase |
| PO | Product Owner | Người quyết định phạm vi và duyệt tài liệu |
| PM | Project Manager | Trưởng dự án |
| T1–T6 | Tuần 1–6 | 6 tuần của đề cương học phần: T1 Discovery, T2 Define & Design, T3 Develop I, T4 Develop II, T5 Verify & Release, T6 Validate & Showcase |
| MVP | Minimum Viable Product | Bản nhỏ nhất đủ dùng, làm trong 4 tuần |
| OSM | OpenStreetMap | Bản đồ mở do cộng đồng vẽ. TrekMate dùng ảnh bản đồ (hiện bằng thư viện Leaflet) và Nominatim (dịch vụ tìm vị trí theo tên) của OSM (DEC-15) |
| Scope 1/2/3 | — | 3 phân hệ: Tài khoản & phân quyền; Lịch trình & công việc; Ngân sách & chi phí |
| PRD | Product Requirements Document | Tài liệu yêu cầu sản phẩm |
| OKR, KR | Objectives and Key Results, Key Result | Mục tiêu và kết quả then chốt (O1–O5) |
| KPI | Key Performance Indicator | Chỉ số đo kết quả |
| AC | Acceptance Criteria | Tiêu chí để kiểm tra một câu chuyện người dùng |
| UAT-Pn | UAT participant | Mã ẩn danh của một người trong vòng nghiệm thu, tách khỏi mã persona |
| TC-Rnnn | Release test case | Ca kiểm tay đề xuất cho một AC ở bản ứng viên |
| p95 | 95th percentile | Phân vị thứ 95 của các giá trị đo trong mẫu |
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
| `DEC-nn` | Quyết định đã chốt | DEC-03 | `00-ai-harness/decision-log.md` |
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
| FE / BE | Frontend / Backend | Phần chạy trên trình duyệt (`apps/web`) / phần chạy trên server (`apps/api`) |
| DB | Database | Cơ sở dữ liệu; ở đây là Cloud Firestore |
| REST | Representational State Transfer | Kiểu thiết kế API theo tài nguyên và phương thức HTTP |
| HTTP | Hypertext Transfer Protocol | Giao thức web; mã 4xx là lỗi phía người gọi, 5xx là lỗi phía server |
| JSON | JavaScript Object Notation | Định dạng dữ liệu API và đầu ra AI |
| JSON Schema | — | Khuôn mô tả cấu trúc JSON; dùng để buộc Gemini trả đúng dạng |
| SDK | Software Development Kit | Thư viện gọi dịch vụ (Firebase JS SDK, Firebase Admin SDK) |
| ID token | — | Token đăng nhập Firebase gửi kèm mỗi request API |
| Custom claim | — | Thông tin (`role`, `status`) gắn vào ID token, chỉ server đặt |
| Security Rules | — | Quy tắc Firestore quyết định client được đọc, ghi gì |
| Emulator | Firebase Local Emulator Suite | Chạy Auth, Firestore trên máy để test, không đụng dữ liệu thật |
| Zod | — | Thư viện kiểm dữ liệu đầu vào cho TypeScript |
| SMTP | Simple Mail Transfer Protocol | Giao thức gửi email (OTP, thông báo khoá) |
| C4 | Context, Container, Component, Code | Cách vẽ kiến trúc theo 4 mức chi tiết |
| ADR | Architecture Decision Record | Ghi chép một quyết định kiến trúc: bối cảnh, lựa chọn, phương án loại, hệ quả |
| CI | Continuous Integration | Tự chạy lint, test khi mở PR |
| PR | Pull Request | Yêu cầu gộp code vào nhánh chính, kèm review |
| TC | Test Case | Một trường hợp kiểm thử, mã `TC-<EPIC>-nn-mm`, truy về một AC |
| DoD | Definition of Done | Điều kiện để một story được coi là xong (`build-skill.md` §5) |
| ESM | ECMAScript Modules | Chuẩn `import`/`export` của JavaScript; repo dùng ESM |
| Monorepo, npm workspaces | — | Một repo chứa nhiều package (`apps/web`, `apps/api`, `packages/shared`) cài và chạy chung bằng npm |
| Vitest | — | Công cụ chạy unit test, component test cho TypeScript |
| Supertest | — | Thư viện gọi thử endpoint Express trong test integration |
| jsdom | — | Mô phỏng trình duyệt trong Node để test component React |
| ESLint, Prettier | — | Công cụ kiểm lỗi code (lint) và định dạng code tự động |
| Vercel | — | Nền tảng deploy web tĩnh và function Node.js của nhóm |
| Conventional Commits | — | Quy ước viết commit `loại(phạm vi): mô tả`, ví dụ `feat(api): …` |
| Squash merge | — | Gộp mọi commit của PR thành một commit khi merge vào `main` |
| Velocity | — | Số điểm story nhóm làm xong trong một sprint; dùng để lên kế hoạch sprint sau |
| Guard | — | Bộ middleware kiểm quyền ghép sẵn theo cột Quyền của `api-spec.md` §3 (`apps/api/src/middleware/guards.ts`) |
| QA | Quality Assurance | Hoạt động kiểm thử, đảm bảo chất lượng trước khi phát hành |
| UAT | User Acceptance Testing | Người dùng thật thử theo kịch bản để PO quyết định chấp nhận bản phát hành |
| Defect Log, DEF-nn | — | Danh sách lỗi: mã, mức độ (Critical, High, Medium, Low), AC bị vi phạm, PR sửa |
| Release Notes | — | Ghi chú phát hành: tính năng mới, lỗi đã sửa, lỗi còn biết (Known Issues) |
| SemVer | Semantic Versioning | Đánh số phiên bản `MAJOR.MINOR.PATCH`; MVP là `v1.0.0` |
| Smoke test | — | Kiểm nhanh vài luồng chính ngay sau deploy |
| Rollback | — | Quay về bản deploy trước khi bản mới lỗi |
| FAQ | Frequently Asked Questions | Câu hỏi thường gặp trong hướng dẫn sử dụng |
| SDLC | Software Development Life Cycle | Vòng đời phát triển phần mềm; hồ sơ SDLC nối đầu ra T1–T6 |
| Retrospective | — | Buổi nhóm nhìn lại cách làm (Start / Stop / Continue) để cải tiến |
| AI Skills Kit | — | Bộ skill trong `00-ai-harness/` đóng gói để dùng lại, kèm cơ chế kiểm soát AI |
