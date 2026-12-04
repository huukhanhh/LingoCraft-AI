---
topic: Product Backlog
status: DRAFT
sources: [03-requirements/prd.md, 03-requirements/user-stories/*.md, 01-discovery/05-mvp-moscow.md, 02-design-system/prototype-screens.md]
updated: 04/12/2026
---

> **Liên kết ngữ cảnh:** [PRD](./prd.md) | [Open Decisions](./open-decisions.md) | [US Scope 1](./user-stories/us-01-auth-and-profile.md) | [US Lịch trình AI](./user-stories/us-02-ai-itinerary-generator.md) | [US Bản đồ](./user-stories/us-03-interactive-map-routing.md) | [US Checklist](./user-stories/us-04-group-task-checklist.md) | [US Ngân sách](./user-stories/us-05-budget-expense-vietqr.md) | [MVP MoSCoW](../01-discovery/05-mvp-moscow.md) | [Requirements Contract](../00-ai-harness/requirements-contract.md)

# Product Backlog — TrekMate MVP

**Từ viết tắt trong file:** US (User Story), FR (yêu cầu chức năng), F-Sn-nn (tính năng), Sprint Goal (mục tiêu sprint), DoR / DoD (điều kiện sẵn sàng / hoàn thành), điểm (story point). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- **29 story**, trong đó **25 Must** (95 điểm) xếp vào 4 sprint 1 tuần: 24 / 24 / 21 / 26 điểm. 4 story còn lại là Should / Could (US-AUTH-04, US-ADMIN-02, US-COLLAB-02, US-TRIP-04).
- Điểm là ước lượng của AI `[PROP]`. Đội chưa có vận tốc (velocity) thực tế `[TBD]`; sửa điểm ở buổi Sprint Planning đầu tiên.
- Lệch so với kế hoạch trong `05-mvp-moscow.md` §1: phần Admin khoá tài khoản chuyển từ Sprint 2 sang Sprint 4 để Sprint 2 tập trung vào luồng lịch trình AI. Cần PO xác nhận (REQ-OPEN-04).

## 1. Bảng tổng

| ID | Story | Scope | FR | MoSCoW | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|---|---|
| US-SETUP-01 | Khởi tạo dự án, deploy Vercel | — | NFR-02, NFR-07 | Must | 3 | 1 | Ready |
| US-SETUP-02 | Xác thực phiên, vai trò phía server | 1 | FR-04 | Must | 3 | 1 | Ready |
| US-SETUP-03 | Log, giới hạn lượt, secret | — | NFR-06, NFR-12 | Must | 2 | 1 | Chờ REQ-OPEN-03 |
| US-AUTH-01 | Đăng nhập | 1 | FR-03 | Must | 2 | 1 | Ready |
| US-AUTH-02 | Đăng ký | 1 | FR-01 | Must | 3 | 1 | Chờ OPEN-02 |
| US-AUTH-03 | Xác minh OTP | 1 | FR-02 | Must | 5 | 1 | Chờ OPEN-02 |
| US-AUTH-05 | Trạng thái khoá / hết phiên | 1 | FR-04 | Must | 2 | 1 | Ready |
| US-AUTH-07 | Sở thích du lịch | 1 | FR-06 | Must | 2 | 1 | Chờ REQ-OPEN-01 |
| US-SYSTEM-01 | Trang lỗi chung | — | FR-31 | Must | 2 | 1 | Ready |
| US-AUTH-06 | Hồ sơ cá nhân | 1 | FR-05 | Must | 3 | 2 | Chờ REQ-OPEN-01 |
| US-TRIP-01 | Danh sách chuyến | 2 | FR-12 | Must | 2 | 2 | Ready |
| US-TRIP-02 | Tạo chuyến | 2 | FR-11 | Must | 3 | 2 | Chờ OPEN-03 |
| US-TRIP-03 | Tổng quan chuyến | 2 | FR-13 | Must | 3 | 2 | Chờ OPEN-01 |
| US-PLAN-01 | Lịch trình AI + xem trước | 2 | FR-14, FR-15 | Must | 8 | 2 | Chờ OPEN-06 |
| US-PLAN-02 | Timeline theo ngày, chỉnh tay | 2 | FR-16, FR-17 | Must | 5 | 2 | Chờ OPEN-07 |
| US-PLAN-03 | Bản đồ, đề xuất tuyến | 2 | FR-18, FR-19 | Must | 8 | 3 | Chờ OPEN-08 |
| US-COLLAB-01 | Mời link/QR, tham gia | 2 | FR-20, FR-21 | Must | 5 | 3 | Chờ OPEN-04 |
| US-COLLAB-02 | Danh sách thành viên | 2 | FR-22 | Should | 2 | 3 nếu kịp | Chờ OPEN-01 |
| US-COLLAB-03 | Checklist realtime | 2 | FR-24 | Must | 5 | 3 | Chờ OPEN-01 |
| US-COLLAB-04 | Tạo, giao task | 2 | FR-23 | Must | 3 | 3 | Chờ OPEN-01 |
| US-BUDGET-01 | Hạn mức 30-30-25-15 | 3 | FR-25 | Must | 3 | 4 | Chờ OPEN-09 |
| US-BUDGET-02 | Tổng quan, cảnh báo | 3 | FR-26, FR-27 | Must | 5 | 4 | Chờ OPEN-09 |
| US-BUDGET-03 | Khoản chi thực tế | 3 | FR-28 | Must | 5 | 4 | Chờ OPEN-10 |
| US-BUDGET-04 | Quyết toán | 3 | FR-29 | Must | 5 | 4 | Chờ OPEN-11 |
| US-BUDGET-05 | VietQR | 3 | FR-30 | Must | 3 | 4 | Chờ OPEN-12 |
| US-ADMIN-01 | Khoá / mở khoá + email | 1 | FR-07, FR-08, FR-09 | Must | 5 | 4 | Chờ OPEN-13 |
| US-ADMIN-02 | Tổng quan quản trị, nhật ký | 1 | FR-36 | Should | 3 | 4 nếu kịp | Chờ OPEN-13 |
| US-AUTH-04 | Khôi phục mật khẩu | 1 | FR-10 | Should | 2 | Sau MVP | Chờ REQ-OPEN-02 |
| US-TRIP-04 | Trang giới thiệu | — | FR-32 | Could | 1 | Sau MVP | — |

"Chờ OPEN-xx" nghĩa là story đã viết đủ AC theo giả định A-n; vẫn đưa vào sprint được, nhưng PO nên chốt câu hỏi trước Sprint Planning của sprint đó.

## 2. Kế hoạch 4 sprint

| Sprint | Sprint Goal | Story | Điểm |
|---|---|---|---|
| Sprint 1 | Người dùng đăng ký, xác minh OTP, đăng nhập trên bản deploy thật | US-SETUP-01/02/03, US-AUTH-01/02/03/05/07, US-SYSTEM-01 | 24 |
| Sprint 2 | Tạo chuyến và có lịch trình dùng được, dù AI thành công hay lỗi (FLOW-02) | US-AUTH-06, US-TRIP-01/02/03, US-PLAN-01/02 | 24 |
| Sprint 3 | Lịch trình hiện trên bản đồ; nhóm được mời và chia việc realtime (FLOW-03) | US-PLAN-03, US-COLLAB-01/03/04 (+ COLLAB-02 nếu kịp) | 21 (+2) |
| Sprint 4 | Nhóm ghi chi, thấy cảnh báo, quyết toán qua VietQR; Admin khoá được tài khoản (FLOW-04, FLOW-05) | US-BUDGET-01…05, US-ADMIN-01 (+ ADMIN-02 nếu kịp) | 26 (+3) |

```mermaid
gantt
    title Ke hoach 4 sprint MVP (de xuat)
    dateFormat  X
    axisFormat  Tuan %s
    section Sprint 1
    Nen tang + Auth OTP          :s1, 0, 1
    section Sprint 2
    Chuyen di + Lich AI + Timeline :s2, 1, 2
    section Sprint 3
    Ban do + Moi nhom + Checklist  :s3, 2, 3
    section Sprint 4
    Ngan sach + VietQR + Admin     :s4, 3, 4
```

Nếu sprint trễ, thứ tự cắt đề xuất `[PROP]`: US-COLLAB-02 → US-ADMIN-02 → tách phần đề xuất tuyến khỏi US-PLAN-03 → US-AUTH-06 (hỏi PO trước, vì F-S1-02 là Must).

## 3. Ma trận truy vết

| Tính năng | FR | User Story | Màn hình | Sprint |
|---|---|---|---|---|
| F-S1-01 OTP | FR-01, FR-02, FR-03 | US-AUTH-02, US-AUTH-03, US-AUTH-01 | AUTH-02, AUTH-03, AUTH-01 | 1 |
| F-S1-02 Hồ sơ, gu | FR-05, FR-06 | US-AUTH-06, US-AUTH-07 | USER-04, USER-05 | 2, 1 |
| F-S1-03 Admin khoá | FR-04, FR-07, FR-08, FR-09, FR-36 | US-SETUP-02, US-AUTH-05, US-ADMIN-01, US-ADMIN-02 | AUTH-05, ADMIN-01…04 | 1, 4 |
| F-S2-01 Lịch AI | FR-11…FR-17 | US-TRIP-01/02/03, US-PLAN-01, US-PLAN-02 | USER-01, USER-02, TRIP-01…05 | 2 |
| F-S2-02 Bản đồ | FR-17, FR-18, FR-19 | US-PLAN-02, US-PLAN-03 | TRIP-04, TRIP-06 | 2, 3 |
| F-S2-03 Checklist nhóm | FR-20…FR-24 | US-COLLAB-01…04 | TRIP-07…10, USER-03 | 3 |
| F-S3-01 Hạn mức | FR-25 | US-BUDGET-01 | BUD-01 | 4 |
| F-S3-02 Chi phí, cảnh báo | FR-26, FR-27, FR-28 | US-BUDGET-02, US-BUDGET-03 | BUD-02, BUD-03, BUD-04 | 4 |
| F-S3-03 Quyết toán, VietQR | FR-29, FR-30 | US-BUDGET-04, US-BUDGET-05 | BUD-05, BUD-06 | 4 |
| (không có F) Lỗi hệ thống | FR-31 | US-SYSTEM-01 | SYS-01 | 1 |
| (không có F) Khôi phục mật khẩu | FR-10 | US-AUTH-04 | AUTH-04 | Sau MVP, REQ-OPEN-02 |
| (không có F) Trang giới thiệu | FR-32 | US-TRIP-04 | PUB-01 | Sau MVP |
| F-S1-04, F-S2-04…08, F-S3-04 | FR-33…35 hoặc chưa có | — | — | Sau MVP |

Kiểm tra: 32 Screen ID của GĐ2 đều có story; mọi FR Must có ít nhất một story; mọi story truy về ít nhất một FR hoặc NFR.

## 4. Definition of Ready / Done

**Ready:** có FR, Screen ID, AC Given / When / Then, thực thể nghiệp vụ; không còn câu hỏi mở chặn story hoặc đã có giả định A-n; ≤ 8 điểm và vừa một sprint 1 tuần.

**Done:** code đã merge; test cho mọi AC chạy xanh; quyền được kiểm phía server; giao diện khớp Screen ID và AC màn hình GĐ2; nếu AI sinh sai thì đã ghi vào Audit Log ([skill.md](../00-ai-harness/skill.md) §5).

## Bàn giao

- **Sprint Planning:** dùng §2 làm đề xuất, sửa điểm theo vận tốc thật.
- **04-architecture:** dùng §3 để biết thực thể nào cần trước (Sprint 1–2: UserAccount, UserProfile, Trip, TripMember, ItineraryItem, AiPlanRequest).
