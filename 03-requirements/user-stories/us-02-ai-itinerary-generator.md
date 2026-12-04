---
topic: User Stories – Scope 2a Chuyến đi & Lịch trình AI
status: DRAFT
sources: [03-requirements/prd.md, 02-design-system/prototype-screens.md, 00-ai-harness/skill.md, 01-discovery/05-mvp-moscow.md, 01-discovery/personas/persona-01-student.md, 01-discovery/personas/persona-02-working-pro.md]
updated: 04/12/2026
---

> **Liên kết ngữ cảnh:** [PRD](../prd.md) | [Product Backlog](../product-backlog.md) | [Open Decisions](../open-decisions.md) | [Bản đồ & tuyến](./us-03-interactive-map-routing.md) | [Prototype Screens](../../02-design-system/prototype-screens.md) | [Requirements Contract](../../00-ai-harness/requirements-contract.md) | [Glossary](../../00-ai-harness/glossary.md)

# User Stories — Scope 2a: Chuyến đi & Lịch trình AI

**Từ viết tắt trong file:** US, AC, FR, BR, NFR, AI (mô hình Gemini), POI (địa điểm), E-TRIP / E-PLAN (epic), A-n, OPEN-nn. Nghĩa đầy đủ ở [glossary.md](../../00-ai-harness/glossary.md).

## TL;DR

- 6 story: tạo, xem danh sách, xem tổng quan chuyến (E-TRIP), tạo lịch AI và chỉnh lịch trình theo ngày (E-PLAN); US-TRIP-04 (trang giới thiệu) để Sau MVP.
- Đây là **luồng trái tim** của sản phẩm (FLOW-02): tạo chuyến → nhập yêu cầu → xem trước → áp dụng → chỉnh tay.
- Hợp đồng AI chưa chốt (OPEN-06). Story dùng giả định A-6: AI trả các ngày, mỗi ngày có danh sách hoạt động; server đối chiếu từng địa điểm với Google Places để lấy toạ độ.

## Tổng quan

| ID | Story (tóm tắt) | FR | Màn hình | MoSCoW | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|---|---|
| US-TRIP-01 | Xem các chuyến của tôi | FR-12 | USER-01 | Must | 2 | Sprint 2 | Ready |
| US-TRIP-02 | Tạo chuyến | FR-11 | USER-02 | Must | 3 | Sprint 2 | Chờ OPEN-03 |
| US-TRIP-03 | Xem tổng quan chuyến | FR-13 | TRIP-01 | Must | 3 | Sprint 2 | Chờ OPEN-01 |
| US-TRIP-04 | Trang giới thiệu | FR-32 | PUB-01 | Could | 1 | Sau MVP | — |
| US-PLAN-01 | Tạo và xem trước lịch trình AI | FR-14, FR-15 | TRIP-02, TRIP-03 | Must | 8 | Sprint 2 | Chờ OPEN-06 |
| US-PLAN-02 | Xem và chỉnh lịch trình theo ngày | FR-16, FR-17 | TRIP-04, TRIP-05 | Must | 5 | Sprint 2 | Chờ OPEN-07 |

```mermaid
flowchart LR
    T2["US-TRIP-02 Tao chuyen"] --> T3["US-TRIP-03 Tong quan"]
    T1["US-TRIP-01 Danh sach"] --> T3
    T3 --> P1["US-PLAN-01 Lich AI"] --> P2["US-PLAN-02 Timeline"]
    T3 --> P2
    P2 --> P3["US-PLAN-03 Ban do (us-03)"]
```

## E-TRIP: Chuyến đi

### US-TRIP-01: Xem các chuyến của tôi
**Là** User, **tôi muốn** xem các chuyến của tôi tại một nơi, **để** mở đúng chuyến hoặc tạo chuyến mới. [DOC: USER-01]

- **Truy vết:** FR-12 · F-S2-01
- **Màn hình:** USER-01 (`/app/trips`) · AC màn hình: USER-01-AC01…03
- **Thực thể:** đọc Trip, TripMember
- **Quyền:** chỉ chuyến mình là thành viên
- **Phụ thuộc:** US-AUTH-01
- **Điểm:** 2 [PROP]

**Acceptance Criteria**
- **US-TRIP-01-AC01** (đường chính) — Given tôi thuộc 3 chuyến When mở USER-01 Then thấy 3 card, mỗi card có tên, ngày đi – ngày về, vai trò của tôi; chia "sắp diễn ra" và "đã qua" theo ngày về so với hôm nay (giờ Việt Nam).
- **US-TRIP-01-AC02** (rỗng) — Given tôi chưa thuộc chuyến nào When mở USER-01 Then thấy "Bạn chưa có chuyến nào" và nút Tạo chuyến [DOC: FLOW-01].
- **US-TRIP-01-AC03** (quyền) — Given có chuyến của người khác mà tôi không thuộc When mở USER-01 Then chuyến đó không xuất hiện (USER-01-AC02).
- **US-TRIP-01-AC04** (lỗi) — Given tải danh sách lỗi When mở USER-01 Then hiện thông báo lỗi có nút Thử lại, không hiện màn rỗng.

### US-TRIP-02: Tạo chuyến
**Là** User (P1 Bạn An), **tôi muốn** tạo chuyến đi với thông tin cơ bản, **để** bắt đầu lập kế hoạch cùng các thành viên. [DOC: USER-02]

- **Truy vết:** FR-11 · BR-08 · F-S2-01
- **Màn hình:** USER-02 (`/app/trips/new`) · AC màn hình: USER-02-AC01…03 · AS-01
- **Thực thể:** ghi Trip, TripMember (người tạo là Trip Organizer)
- **Câu hỏi mở / giả định:** OPEN-03 → A-3 (bắt buộc: tên, điểm đến, ngày đi, ngày về, số người 1–20)
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-TRIP-02-AC01** (đường chính) — Given nhập "Hà Nội 4 ngày 3 đêm", điểm đến Hà Nội, 4 ngày, 4 người When bấm Tạo chuyến Then chuyến được tạo một lần, tôi là Trip Organizer và được chuyển tới TRIP-01 của chuyến đó.
- **US-TRIP-02-AC02** (lỗi) — Given ngày về trước ngày đi When bấm Tạo chuyến Then lỗi hiện tại vùng chọn ngày và không tạo dữ liệu (AS-01).
- **US-TRIP-02-AC03** (biên) — Given số người là 0, 21 hoặc số lẻ When bấm Tạo chuyến Then báo lỗi tại trường số người.
- **US-TRIP-02-AC04** (lỗi) — Given lưu thất bại When bấm Tạo chuyến Then dữ liệu đã nhập vẫn còn (USER-02-AC02).
- **US-TRIP-02-AC05** (biên) — Given bấm Tạo chuyến hai lần liên tiếp When đang gửi Then chỉ một chuyến được tạo.

### US-TRIP-03: Xem tổng quan chuyến
**Là** Trip Member, **tôi muốn** xem tổng quan của một chuyến, **để** định hướng công việc tiếp theo trong nhóm. [DOC: TRIP-01]

- **Truy vết:** FR-13 · F-S2-01, F-S2-03, F-S3-02
- **Màn hình:** TRIP-01 (`/app/trips/:tripId`) · AC màn hình: TRIP-01-AC01…03
- **Thực thể:** đọc Trip, TripMember, ItineraryItem (đếm), Task (đếm chưa xong), Budget, Expense (tổng)
- **Quyền:** thành viên chuyến
- **Câu hỏi mở / giả định:** OPEN-01 → A-1
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-TRIP-03-AC01** (đường chính) — Given chuyến có lịch trình 4 ngày, 3 task chưa xong, ngân sách đã đặt When mở TRIP-01 Then thấy tên, ngày, số thành viên, "Lịch trình: 4 ngày", "3 việc còn lại", đã chi / hạn mức.
- **US-TRIP-03-AC02** (rỗng) — Given chuyến chưa có lịch trình When mở TRIP-01 Then có nút dẫn tới TRIP-02 (tạo bằng AI) và TRIP-04 (tự thêm).
- **US-TRIP-03-AC03** (lỗi) — Given phần ngân sách tải lỗi When mở TRIP-01 Then chỉ vùng ngân sách báo lỗi, các vùng khác vẫn hiển thị.
- **US-TRIP-03-AC04** (quyền) — Given tôi không thuộc chuyến When mở link chuyến Then thấy trạng thái không có quyền, không thấy tên chuyến (AS-05).

### US-TRIP-04: Trang giới thiệu (Sau MVP)
**Là** Guest, **tôi muốn** xem nhanh ứng dụng hỗ trợ những gì, **để** quyết định có nên bắt đầu sử dụng. [DOC: PUB-01]

- **Truy vết:** FR-32 · **Màn hình:** PUB-01 · AC màn hình: PUB-01-AC01…03 · **Điểm:** 1 [PROP]

**Acceptance Criteria**
- **US-TRIP-04-AC01** — Given chưa đăng nhập When bấm Bắt đầu Then tới AUTH-02; đã đăng nhập thì tới USER-01.

## E-PLAN: Lịch trình

### US-PLAN-01: Tạo và xem trước lịch trình AI
**Là** Trip Organizer (P1 Bạn An, lập kế hoạch 4 ngày cho 4 người), **tôi muốn** cung cấp thông tin cho công cụ tạo lịch trình và xem trước gợi ý, **để** nhận được gợi ý gần với nhu cầu của tôi mà không phải chấp nhận kết quả chưa kiểm tra. [DOC: TRIP-02, TRIP-03]

- **Truy vết:** FR-14, FR-15 · BR-11 · NFR-01, NFR-03, NFR-06 · F-S2-01
- **Màn hình:** TRIP-02 (`/app/trips/:tripId/ai`), TRIP-03 (trạng thái trong TRIP-02) · AC màn hình: TRIP-02-AC01…03, TRIP-03-AC01…03 · AS-02, AS-03
- **Thực thể:** đọc Trip, UserProfile (sở thích); ghi AiPlanRequest; ghi ItineraryItem khi Áp dụng
- **Quyền:** chỉ Trip Organizer (A-1)
- **Câu hỏi mở / giả định:** OPEN-06 → A-6; REQ-OPEN-03 → A-14
- **Phụ thuộc:** US-TRIP-03, US-SETUP-03, US-AUTH-07
- **Điểm:** 8 [PROP]

**Acceptance Criteria**
- **US-PLAN-01-AC01** (đường chính) — Given chuyến Hà Nội 4 ngày, 4 người, ngân sách 3.500.000 ₫/người, sở thích ẩm thực When bấm Tạo gợi ý Then trong < 30 giây TRIP-03 hiện lịch trình 4 ngày, mỗi hoạt động có khung giờ, tên địa điểm, chi phí ước tính, nhãn "Gợi ý AI".
- **US-PLAN-01-AC02** (đường chính) — Given đang xem trước kết quả hợp lệ When bấm Áp dụng Then lịch trình được lưu đúng một lần và chuyển tới TRIP-04 (AS-02).
- **US-PLAN-01-AC03** (độ tin cậy) — Given AI trả một địa điểm không tìm thấy trên Google Places When hiển thị xem trước Then hoạt động đó có nhãn "Chưa có vị trí", không có toạ độ (BR-11, NFR-03).
- **US-PLAN-01-AC04** (lỗi) — Given AI lỗi, quá 30 giây hoặc trả dữ liệu sai cấu trúc When đang tạo Then báo không thể tạo lịch trình lần này, có nút Thử lại và Tự thêm hoạt động; nút Áp dụng bị vô hiệu (AS-03, TRIP-03-AC01).
- **US-PLAN-01-AC05** (biên) — Given đã dùng hết 5 lượt trong ngày When bấm Tạo gợi ý Then báo hết lượt kèm thời điểm được dùng lại và gợi ý tự thêm hoạt động `[chữ: chờ GĐ2]`.
- **US-PLAN-01-AC06** (biên) — Given chuyến đã có lịch trình When áp dụng kết quả AI mới Then hỏi xác nhận thay thế toàn bộ hay huỷ [PROP], không ghi đè âm thầm.
- **US-PLAN-01-AC07** (quyền) — Given tôi là Trip Member không phải Organizer When mở TRIP-02 Then không thấy nút Tạo gợi ý và API từ chối 403.
- **US-PLAN-01-AC08** — Bấm Tạo gợi ý nhiều lần liên tiếp chỉ tạo một yêu cầu (TRIP-02-AC02); màn hình nhắc "Đề xuất có thể cần xác minh".

**Ngoài phạm vi story:** tối ưu tuyến (US-PLAN-03), cache dùng chung giữa các chuyến (F-S2-04, Sau MVP).
**Ghi chú cho giai đoạn code:** test với AI giả lập trả 3 loại: hợp lệ, sai cấu trúc, timeout.

### US-PLAN-02: Xem và chỉnh lịch trình theo ngày
**Là** Trip Member, **tôi muốn** xem lịch trình theo từng ngày và (nếu là Organizer) thêm, sửa, sắp xếp hoạt động, **để** biết các hoạt động và chủ động cập nhật kế hoạch. [DOC: TRIP-04, TRIP-05]

- **Truy vết:** FR-16, FR-17 · BR-03 · F-S2-01, F-S2-02 (kéo thả)
- **Màn hình:** TRIP-04 (`/app/trips/:tripId/itinerary`), TRIP-05 (dialog) · AC màn hình: TRIP-04-AC01…03, TRIP-05-AC01…03 · Component: `ItineraryTimelineCard`
- **Thực thể:** đọc, ghi ItineraryItem
- **Quyền:** Member xem; Organizer thêm, sửa, xoá, sắp xếp (A-1)
- **Câu hỏi mở / giả định:** OPEN-07 → A-7 (kéo thả hoặc nút lên/xuống; trùng giờ chỉ cảnh báo)
- **Phụ thuộc:** US-TRIP-03
- **Điểm:** 5 [PROP]

**Acceptance Criteria**
- **US-PLAN-02-AC01** (đường chính) — Given lịch trình 4 ngày When chọn tab Ngày 2 Then chỉ thấy hoạt động của ngày 2, theo thứ tự giờ (TRIP-04-AC01).
- **US-PLAN-02-AC02** (đường chính) — Given Organizer mở TRIP-05 When nhập tên, ngày, giờ, địa điểm và bấm Lưu Then hoạt động xuất hiện đúng ngày và thứ tự (TRIP-05-AC03).
- **US-PLAN-02-AC03** (đường chính) — Given Organizer kéo hoạt động thứ 3 lên vị trí 1 (hoặc bấm nút Di chuyển lên trên mobile) When thả Then thứ tự mới được lưu và thành viên khác thấy khi tải lại.
- **US-PLAN-02-AC04** (lỗi) — Given tên hoạt động trống When bấm Lưu Then không lưu (TRIP-05-AC01).
- **US-PLAN-02-AC05** (biên) — Given hoạt động mới trùng giờ với hoạt động khác cùng ngày When bấm Lưu Then hiện cảnh báo trùng giờ nhưng vẫn cho lưu (A-7).
- **US-PLAN-02-AC06** (biên) — Given ngày chưa có hoạt động When mở ngày đó Then có nút Thêm hoạt động.
- **US-PLAN-02-AC07** (nghiệp vụ) — Chi phí ước tính của hoạt động không cộng vào tổng đã chi ở BUD-02 (BR-03, TRIP-04-AC03).
- **US-PLAN-02-AC08** (quyền) — Given Trip Member không phải Organizer When mở TRIP-04 Then không thấy nút thêm, sửa, kéo thả; API sửa trả 403.

## Bàn giao

- **04-architecture:** Trip, TripMember, ItineraryItem, AiPlanRequest; hợp đồng đầu vào / đầu ra của AI (A-6) cần chốt thành JSON Schema; bước đối chiếu Places phía server.
- **Vibe Code:** Sprint 2 (xem [product-backlog.md](../product-backlog.md)).
