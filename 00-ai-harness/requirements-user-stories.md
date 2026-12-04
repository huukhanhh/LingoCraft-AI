> **Liên kết ngữ cảnh:** [Requirements Skill](./requirements-skill.md) | [Requirements Contract](./requirements-contract.md) | [Module PRD](./requirements-prd.md) | [Persona Student](../01-discovery/personas/persona-01-student.md) | [Persona Working Pro](../01-discovery/personas/persona-02-working-pro.md) | [Prototype Screens](../02-design-system/prototype-screens.md) | [Component Library](../02-design-system/component-library-v2.md)

# Module: User Stories + Acceptance Criteria + Product Backlog

**Từ viết tắt trong file:** US, AC, FR, INVEST, DoR, DoD, P1/P2 (persona). Nghĩa đầy đủ ở [glossary.md](./glossary.md).

Module chia PRD thành **story vừa một sprint 1 tuần**, mỗi story có AC kiểm thử được, rồi xếp vào 4 sprint trong `product-backlog.md`. Story là đơn vị công việc agent code nhận ở giai đoạn sau.

## Mục tiêu

Mỗi story đủ để agent code làm một mình: ai, muốn gì, trên màn nào, đụng thực thể nào, quyền nào, và khi nào thì xong. Không phải mở lại Discovery hay Design để đoán.

## Đầu vào

- `03-requirements/prd.md` (FR, BR, NFR, vai trò, thực thể nghiệp vụ).
- `02-design-system/prototype-screens.md`: §2.1 story map (epic, US ID), §2.2 delivery slice, §3.3 bảng màn hình, §5 đặc tả từng màn (user story GĐ2, AC màn hình, trạng thái), §6 hành trình, §7 kịch bản Given/When/Then, §9 `OPEN-xx`.
- `02-design-system/component-library-v2.md` (tên component).
- `01-discovery/personas/*.md`.
- `01-discovery/05-mvp-moscow.md` §1 (kế hoạch Sprint 1–4).

## Đầu ra

Theo cây thư mục trong `README.md` của vault. Nhóm story theo Scope `[PROP]`:

| File | Epic GĐ2 | Story |
|---|---|---|
| `user-stories/us-01-auth-and-profile.md` | E-AUTH (+ Admin, System) | US-AUTH-01…07, US-ADMIN-01, US-SYSTEM-01 |
| `user-stories/us-02-ai-itinerary-generator.md` | E-TRIP, E-PLAN (AI, timeline) | US-TRIP-01…04, US-PLAN-01, US-PLAN-02 |
| `user-stories/us-03-interactive-map-routing.md` | E-PLAN (bản đồ) | US-PLAN-03 |
| `user-stories/us-04-group-task-checklist.md` | E-COLLAB | US-COLLAB-01…04 |
| `user-stories/us-05-budget-expense-vietqr.md` | E-BUDGET | US-BUDGET-01…05 |
| `product-backlog.md` | Tất cả | Bảng tổng, sprint, ma trận truy vết |

Nếu PO muốn chia khác, ghi `REQ-OPEN-nn`; không đổi ID story khi đổi file.

### Mẫu một file `us-0x-*.md`

````markdown
---
topic: User Stories – Scope n
status: DRAFT
sources: [...]
updated: dd/mm/yyyy
---

> **Liên kết ngữ cảnh:** [PRD](../prd.md) | [Product Backlog](../product-backlog.md) | [Prototype Screens](../../02-design-system/prototype-screens.md) | ...

# User Stories — <Tên Scope>

**Từ viết tắt trong file:** ...

## TL;DR

## Tổng quan
| ID | Story (tóm tắt) | FR | Màn hình | MoSCoW | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|---|---|
| US-AUTH-01 | Đăng nhập | FR-02 | AUTH-01 | Must | 3 | Sprint 1 | Ready / Chờ OPEN-02 |

```mermaid
flowchart LR
  (thứ tự phụ thuộc giữa các story trong file)
```

## US-<EPIC>-nn: <Tên ngắn>
**Là** <vai trò / P1 / P2>, **tôi muốn** <việc>, **để** <kết quả>.
(Giữ nguyên câu của GĐ2 nếu đã có; chỉ làm rõ thêm, ghi nguồn.)

- **Truy vết:** FR-… · F-Sn-nn
- **Màn hình:** AUTH-01 (`/auth/login`) · AC màn hình: AUTH-01-AC01…03 · Component: …
- **Thực thể:** đọc …, ghi … (tên theo PRD §3b)
- **Quyền:** vai trò được làm / bị từ chối
- **Phụ thuộc:** US-… phải xong trước
- **Câu hỏi mở / giả định:** OPEN-nn → A-n
- **Điểm:** 1 / 2 / 3 / 5 / 8 [PROP]

**Acceptance Criteria**

- **US-<EPIC>-nn-AC01** (đường chính)
  ```gherkin
  Given … When … Then …
  ```
- **US-<EPIC>-nn-AC02** (lỗi/biên) — … Then hiện `<chữ nguyên văn từ prototype-screens>`
- **US-<EPIC>-nn-AC03** (quyền) — Given người dùng không phải Trip Organizer When … Then bị từ chối …

**Ngoài phạm vi story:** (để agent code không làm thừa)
**Ghi chú cho giai đoạn code:** test gợi ý (unit / API / e2e), dữ liệu mẫu cần chuẩn bị.

## Bàn giao
````

### Mẫu `product-backlog.md`

- Bảng tổng mọi story: ID, tóm tắt, Scope, FR, MoSCoW, điểm, sprint, trạng thái.
- Kế hoạch 4 sprint (theo `05-mvp-moscow` §1), mỗi sprint có mục tiêu sprint (Sprint Goal) và tổng điểm; sơ đồ Mermaid `gantt` hoặc `flowchart`.
- **Ma trận truy vết** F-Sn-nn → FR → US → Screen ID → Sprint.
- Definition of Ready / Done (trích `requirements-contract.md` §7).

## Quy tắc

- **Dùng story ID của GĐ2.** `prototype-screens` §2.1 và §3.3 đã cấp `US-AUTH-01`… Giữ nguyên; story mới lấy số tiếp theo trong epic.
- **INVEST:** độc lập nhất có thể, thương lượng được, có giá trị, ước lượng được, nhỏ (≤ 8 điểm, vừa sprint 1 tuần), kiểm thử được. Story > 8 điểm phải chia.
- **Chia theo lát dọc** (giá trị chạy từ giao diện tới dữ liệu), không theo tầng ("làm UI", "làm API" là task). Ngoại lệ: story nền tảng (khởi tạo dự án, Firebase Auth, deploy Vercel, dữ liệu mẫu POI) thuộc epic `E-SETUP`, vai trò "đội phát triển".
- Câu "Là… tôi muốn… để…" dùng actor GĐ2 hoặc persona thật (P1 bạn An, P2 người đi làm). Không viết "Là người dùng, tôi muốn có nút…".
- AC theo `requirements-contract.md` §4. Mỗi trạng thái lỗi, rỗng, không có quyền của màn trong story có AC (hoặc tham chiếu AC màn hình GĐ2).
- Story đụng dữ liệu người khác (chuyến, task, khoản chi, quyết toán, tài khoản) có AC quyền khớp PRD §3.
- Story gọi AI có AC cho: kết quả hợp lệ, địa điểm không có toạ độ thực bị đánh dấu hoặc loại, AI lỗi hoặc quá 30 giây (người dùng vẫn tự lập kế hoạch được, như `prototype-screens` AS-03), hết lượt.
- Story ngân sách và VietQR có AC cho ngưỡng màu (< 80%, 80–90%, > 90% theo `ui-ux-skill.md` Luật 3) và cho việc **tạo QR không đồng nghĩa ngân hàng đã xác nhận** (`prototype-screens` §1.3).
- `OPEN-xx` còn mở: story ghi giả định `A-n`, trạng thái `Chờ OPEN-xx`, vẫn viết đủ AC theo giả định để không chặn sprint.
- Điểm story là ước lượng Fibonacci của agent, gắn `[PROP]`; đội sửa khi Sprint Planning.

## Câu hỏi gợi ý (chỉ để suy nghĩ)

- Story nào phải có trong demo cuối Sprint 2, dù chưa hoàn hảo?
- Nếu sprint trễ, PO sẵn lòng cắt story nào trước?
- Hành vi nào trong AC đang là đoán của agent và cần PO xác nhận trước khi code?

## Viết V1

- Bắt đầu từ luồng trái tim: US-TRIP-01/02 → US-PLAN-01 (AI) → US-PLAN-02 (timeline) → US-PLAN-03 (bản đồ); sau đó E-AUTH, E-COLLAB, E-BUDGET, Admin.
- Thêm `E-SETUP`: khởi tạo React + Express, Firebase Auth, cấu hình secret phía server, deploy Vercel, dữ liệu mẫu.
- Xếp sprint theo `05-mvp-moscow` §1 (Sprint 1 Auth, Sprint 2 Profile + AI, Sprint 3 Maps + Checklist, Sprint 4 Ngân sách + VietQR); phụ thuộc đảo thứ tự thì ghi `REQ-OPEN-nn`.
- Mỗi FR Must ít nhất một story; mỗi story 3–6 AC.

## Kiểm tra trước khi xong

- [ ] Mọi FR Must có ít nhất một US; mọi US có FR.
- [ ] Mọi Screen ID `P0` có trong ít nhất một US; mọi US ID của GĐ2 có mặt với đúng ID.
- [ ] Mỗi US có AC đường chính + lỗi/biên; US đụng dữ liệu người khác có AC quyền.
- [ ] Không AC nào có tính từ mơ hồ; chữ hiển thị lấy nguyên văn từ `prototype-screens.md`.
- [ ] Không US nào > 8 điểm; tổng điểm mỗi sprint được ghi.
- [ ] Ma trận truy vết không còn ô trống chưa giải thích.
- [ ] Có khối Liên kết ngữ cảnh, dòng Từ viết tắt, sơ đồ Mermaid; mọi link mở được.
