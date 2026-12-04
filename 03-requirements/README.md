> **Liên kết ngữ cảnh:** [Requirements Skill](../00-ai-harness/requirements-skill.md) | [PRD](./prd.md) | [Product Backlog](./product-backlog.md) | [Open Decisions](./open-decisions.md) | [MVP MoSCoW](../01-discovery/05-mvp-moscow.md) | [Prototype Screens](../02-design-system/prototype-screens.md)

# 03. Requirements — Mục lục giai đoạn

**Từ viết tắt trong file:** GĐ (giai đoạn), PRD, US (User Story), FR (yêu cầu chức năng). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

Kết quả chạy [requirements-skill.md](../00-ai-harness/requirements-skill.md) lần 1 (V1) ngày 04/12/2026. Mọi file đang `DRAFT`, chờ PO review.

```mermaid
flowchart LR
    MOSCOW["05-mvp-moscow"] --> PRD["prd.md"]
    SCREENS["prototype-screens"] --> US["user-stories/"]
    PRD --> US --> BL["product-backlog.md"]
    PRD -.-> OD["open-decisions.md"]
    US -.-> OD
```

## Đầu vào đã dùng

| Đầu vào | Trạng thái | Ghi chú |
|---|---|---|
| `00-ai-harness/skill.md` §2–3 | Nguồn quyết định gốc | 3 Scope, KPI, 4 luật |
| `01-discovery/05-mvp-moscow.md` | DRAFT (không ghi trạng thái duyệt) | Gốc của 16 mã F-Sn-nn |
| `01-discovery/03-product-vision.md` | DRAFT | O1–O5 → NFR |
| `01-discovery/personas/*.md` | DRAFT | P1, P2 |
| `02-design-system/prototype-screens.md` | DRAFT (v2.0, 21/11/2026) | 32 Screen ID, story ID, 13 OPEN-xx |
| `00-ai-harness/decision-log.md` | Chưa có | Đề xuất tạo khi PO trả lời câu hỏi đầu tiên |

## Bảng độ phủ

| Chủ đề | File | Trạng thái | Mức tin cậy | Khoảng trống lớn nhất |
|---|---|---|---|---|
| PRD | [prd.md](./prd.md) | DRAFT | trung bình | OPEN-01 quyền trong chuyến |
| User Stories Scope 1 | [us-01-auth-and-profile.md](./user-stories/us-01-auth-and-profile.md) | DRAFT | trung bình | OPEN-02, REQ-OPEN-01 |
| User Stories Lịch trình AI | [us-02-ai-itinerary-generator.md](./user-stories/us-02-ai-itinerary-generator.md) | DRAFT | trung bình | OPEN-06 hợp đồng AI |
| User Stories Bản đồ | [us-03-interactive-map-routing.md](./user-stories/us-03-interactive-map-routing.md) | DRAFT | trung bình | OPEN-08 tiêu chí tuyến |
| User Stories Checklist | [us-04-group-task-checklist.md](./user-stories/us-04-group-task-checklist.md) | DRAFT | trung bình | OPEN-01, OPEN-04 |
| User Stories Ngân sách | [us-05-budget-expense-vietqr.md](./user-stories/us-05-budget-expense-vietqr.md) | DRAFT | trung bình | OPEN-11 cách chia |
| Product Backlog | [product-backlog.md](./product-backlog.md) | DRAFT | thấp (điểm chưa có vận tốc thật) | REQ-OPEN-04 |
| Câu hỏi mở | [open-decisions.md](./open-decisions.md) | DRAFT | — | 3 câu gửi PO |
