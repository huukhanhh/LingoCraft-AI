---
topic: User Stories – Scope 2b Bản đồ & Tuyến đường
status: DRAFT
sources: [03-requirements/prd.md, 02-design-system/prototype-screens.md, 00-ai-harness/skill.md, 00-ai-harness/ui-ux-skill.md]
updated: 04/12/2026
---

> **Liên kết ngữ cảnh:** [PRD](../prd.md) | [Product Backlog](../product-backlog.md) | [Open Decisions](../open-decisions.md) | [Lịch trình AI](./us-02-ai-itinerary-generator.md) | [Prototype Screens](../../02-design-system/prototype-screens.md) | [Requirements Contract](../../00-ai-harness/requirements-contract.md) | [Glossary](../../00-ai-harness/glossary.md)

# User Stories — Scope 2b: Bản đồ tương tác & Tuyến đường

**Từ viết tắt trong file:** US, AC, FR, BR, NFR, POI (địa điểm), E-PLAN (epic), A-n, OPEN-nn. Nghĩa đầy đủ ở [glossary.md](../../00-ai-harness/glossary.md).

## TL;DR

- 1 story lớn (8 điểm) cho màn TRIP-06: xem địa điểm trên bản đồ đồng bộ với timeline, và đề xuất thứ tự tham quan ngắn nhất trong ngày.
- Tiêu chí "ngắn nhất" chưa chốt (OPEN-08). Story dùng A-8: tối thiểu tổng quãng đường trong một ngày, giữ nguyên điểm đầu tiên.
- Nếu Sprint 3 quá tải, có thể tách AC05–AC07 (đề xuất tuyến) thành story mới US-PLAN-04.

## Tổng quan

| ID | Story (tóm tắt) | FR | Màn hình | MoSCoW | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|---|---|
| US-PLAN-03 | Bản đồ và đề xuất tuyến trong ngày | FR-18, FR-19 | TRIP-06 | Must | 8 | Sprint 3 | Chờ OPEN-08 |

```mermaid
flowchart LR
    TL["TRIP-04 Timeline"] -- "chon hoat dong" --> MAP["TRIP-06 Ban do"]
    MAP -- "chon marker" --> TL
    MAP --> SUG["De xuat thu tu ngan nhat"] --> PRE["Xem truoc"] --> APP{"Ap dung?"}
    APP -- "Co" --> SAVE["Luu thu tu moi"]
    APP -- "Huy" --> MAP
```

## E-PLAN: Bản đồ

### US-PLAN-03: Bản đồ và đề xuất tuyến trong ngày
**Là** Trip Member (P1 Bạn An, sợ đi ngược đường), **tôi muốn** xem các địa điểm và tuyến đường trên bản đồ và nhận đề xuất thứ tự đi hợp lý, **để** đối chiếu lịch trình với đường di chuyển và không mất thời gian chạy ngược. [DOC: TRIP-06], [DOC: 02-problem-statement §1]

- **Truy vết:** FR-18, FR-19 · BR-11 · NFR-03 · F-S2-02
- **Màn hình:** TRIP-06 (`/app/trips/:tripId/map`) · AC màn hình: TRIP-06-AC01…03 · AS-04 · Component: `InteractiveMapBox`
- **Thực thể:** đọc ItineraryItem (toạ độ, thứ tự); ghi ItineraryItem (thứ tự) khi Áp dụng
- **Quyền:** Member xem; chỉ Organizer áp dụng thứ tự mới (A-1)
- **Câu hỏi mở / giả định:** OPEN-08 → A-8
- **Phụ thuộc:** US-PLAN-02
- **Điểm:** 8 [PROP]

**Acceptance Criteria**
- **US-PLAN-03-AC01** (đường chính) — Given ngày 2 có 5 hoạt động, 4 có toạ độ When mở TRIP-06 ngày 2 Then bản đồ có 4 marker đánh số theo thứ tự và đường nối theo thứ tự đó; hoạt động thứ 5 nằm trong danh sách với nhãn "Chưa có vị trí", không có marker.
- **US-PLAN-03-AC02** (đồng bộ) — Given đang ở TRIP-04 When chọn một hoạt động có toạ độ Then TRIP-06 làm nổi bật đúng marker đó; chọn marker thì danh sách làm nổi bật đúng hoạt động (AS-04).
- **US-PLAN-03-AC03** (lỗi) — Given Google Maps không tải được hoặc hết quota When mở TRIP-06 Then danh sách địa điểm dạng chữ vẫn đọc được, có thông báo bản đồ tạm lỗi (TRIP-06-AC03).
- **US-PLAN-03-AC04** (độ tin cậy) — Mọi marker có toạ độ lấy từ Google Places / Geocoding, không có marker từ toạ độ do AI tự sinh (NFR-03).
- **US-PLAN-03-AC05** (đường chính) — Given ngày có ít nhất 3 hoạt động có toạ độ When Organizer bấm Đề xuất tuyến Then hiện thứ tự mới, tổng quãng đường cũ và mới (km), điểm đầu giữ nguyên (A-8).
- **US-PLAN-03-AC06** — Given đang xem đề xuất When bấm Áp dụng Then thứ tự mới được lưu và TRIP-04 hiển thị theo thứ tự này; bấm Huỷ thì không đổi gì (TRIP-06-AC02).
- **US-PLAN-03-AC07** (biên) — Given không tính được tuyến (dịch vụ lỗi hoặc ít hơn 3 điểm có toạ độ) When bấm Đề xuất tuyến Then giải thích lý do, không ghi "đã tối ưu".
- **US-PLAN-03-AC08** (quyền) — Given Trip Member không phải Organizer When mở TRIP-06 Then xem được bản đồ nhưng không thấy nút Đề xuất tuyến / Áp dụng.
- **US-PLAN-03-AC09** (mobile) — Ở chiều rộng 360px, TRIP-06 chuyển giữa tab Bản đồ và Danh sách, bản đồ không che nút điều khiển.

**Ngoài phạm vi story:** chỉ đường từng bước, tính tuyến nhiều ngày, phương tiện công cộng.
**Ghi chú cho giai đoạn code:** khoá Maps phía server cho Places / Directions; khoá phía trình duyệt (nếu dùng Maps JavaScript) phải giới hạn theo domain.

## Bàn giao

- **04-architecture:** cách gọi Directions / Distance Matrix phía server, cách lưu toạ độ và nguồn toạ độ.
- **Vibe Code:** Sprint 3.
