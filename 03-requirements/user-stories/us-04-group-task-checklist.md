---
topic: User Stories – Scope 2c Mời nhóm & Checklist công việc
status: DRAFT
sources: [03-requirements/prd.md, 02-design-system/prototype-screens.md, 00-ai-harness/skill.md, 01-discovery/05-mvp-moscow.md]
updated: 04/12/2026
---

> **Liên kết ngữ cảnh:** [PRD](../prd.md) | [Product Backlog](../product-backlog.md) | [Open Decisions](../open-decisions.md) | [Prototype Screens](../../02-design-system/prototype-screens.md) | [Requirements Contract](../../00-ai-harness/requirements-contract.md) | [Glossary](../../00-ai-harness/glossary.md)

# User Stories — Scope 2c: Mời nhóm & Checklist công việc Realtime

**Từ viết tắt trong file:** US, AC, FR, BR, NFR, QR (mã QR), E-COLLAB (epic), A-n, OPEN-nn. Nghĩa đầy đủ ở [glossary.md](../../00-ai-harness/glossary.md).

## TL;DR

- 4 story theo FLOW-03: tạo lời mời → tham gia → xem thành viên → giao và cập nhật task.
- "Realtime" được đo bằng NFR-09: thay đổi hiển thị cho thành viên khác trong ≤ 5 giây.
- Quyền trong chuyến chưa chốt (OPEN-01), lời mời chưa chốt (OPEN-04). Story dùng A-1 và A-4: link mời hết hạn sau 7 ngày, Organizer thu hồi được, chuyến tối đa 20 người.

## Tổng quan

| ID | Story (tóm tắt) | FR | Màn hình | MoSCoW | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|---|---|
| US-COLLAB-01 | Mời qua link/QR và tham gia | FR-20, FR-21 | TRIP-07, USER-03 | Must | 5 | Sprint 3 | Chờ OPEN-04 |
| US-COLLAB-02 | Xem thành viên chuyến | FR-22 | TRIP-08 | Should | 2 | Sprint 3 nếu kịp | Chờ OPEN-01 |
| US-COLLAB-03 | Xem checklist và tiến độ realtime | FR-24 | TRIP-09 | Must | 5 | Sprint 3 | Chờ OPEN-01 |
| US-COLLAB-04 | Tạo, giao, cập nhật task | FR-23 | TRIP-10 | Must | 3 | Sprint 3 | Chờ OPEN-01 |

```mermaid
flowchart LR
    C1["US-COLLAB-01 Moi & tham gia"] --> C2["US-COLLAB-02 Thanh vien"]
    C1 --> C4["US-COLLAB-04 Tao, giao task"] --> C3["US-COLLAB-03 Checklist realtime"]
```

## E-COLLAB: Cộng tác nhóm

### US-COLLAB-01: Mời qua link/QR và tham gia
**Là** Trip Organizer (P1 Bạn An), **tôi muốn** chia sẻ link hoặc QR mời để bạn bè xem và chấp nhận, **để** cả nhóm tham gia đúng chuyến đi được chia sẻ. [DOC: TRIP-07, USER-03]

- **Truy vết:** FR-20, FR-21 · F-S2-03
- **Màn hình:** TRIP-07 (dialog), USER-03 (`/invite/:token`) · AC màn hình: TRIP-07-AC01…03, USER-03-AC01…03 · AS-06
- **Thực thể:** ghi Invite; đọc Invite; ghi TripMember
- **Quyền:** chỉ Organizer tạo, thu hồi lời mời; Guest phải đăng nhập để tham gia
- **Câu hỏi mở / giả định:** OPEN-04 → A-4
- **Phụ thuộc:** US-TRIP-03, US-AUTH-01
- **Điểm:** 5 [PROP]

**Acceptance Criteria**
- **US-COLLAB-01-AC01** (đường chính) — Given Organizer mở TRIP-07 When bấm Tạo link Then thấy link, nút Sao chép và mã QR dẫn tới cùng một lời mời, kèm hạn dùng 7 ngày (TRIP-07-AC02).
- **US-COLLAB-01-AC02** (đường chính) — Given User chưa là thành viên mở link hợp lệ When bấm Tham gia Then trở thành Trip Member và tới TRIP-01 của đúng chuyến (AS-06).
- **US-COLLAB-01-AC03** (biên) — Given Guest mở link When bấm Tham gia Then được đưa tới AUTH-01, đăng nhập xong quay lại USER-03 của đúng lời mời (USER-03-AC02).
- **US-COLLAB-01-AC04** (biên) — Given đã là thành viên When mở link lần nữa Then vào thẳng chuyến, không tạo bản ghi thành viên thứ hai (USER-03-AC03).
- **US-COLLAB-01-AC05** (lỗi) — Given link quá 7 ngày hoặc đã bị thu hồi When mở Then thấy thông báo lời mời không còn hiệu lực, không vào được chuyến (USER-03-AC01, TRIP-07-AC03).
- **US-COLLAB-01-AC06** (biên) — Given chuyến đã có 20 thành viên When người thứ 21 bấm Tham gia Then bị từ chối với thông báo chuyến đã đủ người (A-4).
- **US-COLLAB-01-AC07** (quyền) — Given Trip Member không phải Organizer When mở TRIP-07 Then không thấy nút tạo hoặc thu hồi; API trả 403.
- **US-COLLAB-01-AC08** (bảo mật) — Mã mời không hiện thẳng trên giao diện ngoài link; mã đủ dài để không đoán được [PROP: ≥ 128 bit ngẫu nhiên].

### US-COLLAB-02: Xem thành viên chuyến (Should)
**Là** Trip Member, **tôi muốn** xem thành viên và trạng thái tham gia, **để** biết ai đang đồng hành trong nhóm. [DOC: TRIP-08]

- **Truy vết:** FR-22 · F-S2-03
- **Màn hình:** TRIP-08 (`/app/trips/:tripId/members`) · AC màn hình: TRIP-08-AC01…03
- **Thực thể:** đọc TripMember, Invite, UserProfile (tên, avatar)
- **Điểm:** 2 [PROP]

**Acceptance Criteria**
- **US-COLLAB-02-AC01** — Given chuyến có 4 thành viên và 1 lời mời đang hiệu lực When mở TRIP-08 Then thấy 4 người với vai trò và nhãn lời mời đang chờ.
- **US-COLLAB-02-AC02** (quyền) — Thành viên thường không có thao tác đổi quyền (TRIP-08-AC02); chỉ thấy thành viên của đúng chuyến (TRIP-08-AC01).

### US-COLLAB-03: Xem checklist và tiến độ realtime
**Là** Trip Member (P2 Anh Tuấn, cần biết ai làm việc gì), **tôi muốn** xem các công việc và tiến độ nhóm cập nhật tức thời, **để** biết việc nào còn cần thực hiện mà không phải hỏi trong nhóm chat. [DOC: TRIP-09]

- **Truy vết:** FR-24 · NFR-09 · F-S2-03
- **Màn hình:** TRIP-09 (`/app/trips/:tripId/tasks`) · AC màn hình: TRIP-09-AC01…03 · Component: `GroupTaskChecklist`
- **Thực thể:** đọc Task, TripMember
- **Quyền:** thành viên chuyến
- **Câu hỏi mở / giả định:** OPEN-01 → A-1
- **Phụ thuộc:** US-COLLAB-04
- **Điểm:** 5 [PROP]

**Acceptance Criteria**
- **US-COLLAB-03-AC01** (đường chính) — Given chuyến có task ở 3 trạng thái When mở TRIP-09 Then thấy 3 nhóm To do / In progress / Done, mỗi task có tên, người phụ trách, hạn.
- **US-COLLAB-03-AC02** (realtime) — Given hai thành viên cùng mở TRIP-09 When thành viên A chuyển một task sang Done Then thành viên B thấy thay đổi trong ≤ 5 giây mà không tải lại trang (NFR-09, TRIP-09-AC01).
- **US-COLLAB-03-AC03** (lỗi) — Given mất kết nối khi đổi trạng thái When thao tác Then task hiện nhãn "chưa lưu", không hiển thị như đã đồng bộ (TRIP-09-AC03).
- **US-COLLAB-03-AC04** (xung đột) — Given hai người đổi trạng thái cùng một task gần như cùng lúc When cả hai lưu Then trạng thái cuối cùng là của lần lưu sau, người còn lại được báo task vừa được người khác cập nhật.
- **US-COLLAB-03-AC05** (rỗng) — Given chưa có task When mở TRIP-09 Then có nút Tạo việc.
- **US-COLLAB-03-AC06** (mobile) — Ở 360px, ba nhóm chuyển thành một danh sách có bộ chọn trạng thái, không ép ba cột.

### US-COLLAB-04: Tạo, giao, cập nhật task
**Là** Trip Member, **tôi muốn** tạo và cập nhật công việc được giao, **để** phối hợp chuẩn bị chuyến đi (thuê xe, đặt homestay, mua vé). [DOC: TRIP-10], [DOC: ui-ux-skill §4]

- **Truy vết:** FR-23 · BR-09 · F-S2-03
- **Màn hình:** TRIP-10 (dialog trong TRIP-09) · AC màn hình: TRIP-10-AC01…03
- **Thực thể:** ghi Task
- **Quyền (A-1):** mọi thành viên tạo task; sửa, đổi trạng thái task mình tạo hoặc được giao; Organizer sửa, xoá mọi task
- **Câu hỏi mở / giả định:** OPEN-01 → A-1
- **Phụ thuộc:** US-COLLAB-01
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-COLLAB-04-AC01** (đường chính) — Given ở TRIP-10 When nhập tiêu đề "Thuê xe máy", giao cho Bình, hạn trước ngày đi 2 ngày và bấm Lưu Then task xuất hiện ở To do của đúng chuyến (TRIP-10-AC01).
- **US-COLLAB-04-AC02** (lỗi) — Given tiêu đề trống When bấm Lưu Then không lưu, báo lỗi tại trường.
- **US-COLLAB-04-AC03** (quyền) — Given chọn người phụ trách không thuộc chuyến (qua API) When lưu Then server từ chối (BR-09, TRIP-10-AC02).
- **US-COLLAB-04-AC04** (quyền) — Given Trip Member không phải người tạo, không được giao và không phải Organizer When mở task Then chỉ xem, không có nút sửa / xoá; API sửa trả 403.
- **US-COLLAB-04-AC05** (lỗi) — Given lưu thất bại When bấm Lưu Then nội dung đang nhập vẫn còn (TRIP-10-AC03).
- **US-COLLAB-04-AC06** — Xoá task cần xác nhận; chỉ Organizer hoặc người tạo được xoá.

## Bàn giao

- **04-architecture:** Invite, TripMember, Task; cơ chế đẩy thay đổi realtime (Firestore listener hoặc tương đương) và kiểm quyền khi đọc realtime.
- **Vibe Code:** Sprint 3.
