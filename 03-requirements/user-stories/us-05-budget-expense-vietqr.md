---
topic: User Stories – Scope 3 Ngân sách, Chi phí & VietQR
status: DRAFT
sources: [03-requirements/prd.md, 02-design-system/prototype-screens.md, 00-ai-harness/skill.md, 00-ai-harness/ui-ux-skill.md, 01-discovery/05-mvp-moscow.md]
updated: 04/12/2026
---

> **Liên kết ngữ cảnh:** [PRD](../prd.md) | [Product Backlog](../product-backlog.md) | [Open Decisions](../open-decisions.md) | [Prototype Screens](../../02-design-system/prototype-screens.md) | [UI/UX Skill](../../00-ai-harness/ui-ux-skill.md) | [Requirements Contract](../../00-ai-harness/requirements-contract.md) | [Glossary](../../00-ai-harness/glossary.md)

# User Stories — Scope 3: Ngân sách, Chi phí & Quyết toán VietQR

**Từ viết tắt trong file:** US, AC, FR, BR, VietQR (mã QR chuyển khoản liên ngân hàng), E-BUDGET (epic), A-n, OPEN-nn. Nghĩa đầy đủ ở [glossary.md](../../00-ai-harness/glossary.md).

## TL;DR

- 5 story theo FLOW-04: đặt hạn mức → theo dõi → ghi chi → quyết toán → VietQR.
- Ba quy tắc nền: tổng đã chi **không** cộng chi phí ước tính của AI (BR-03); VietQR **không** phải xác nhận thanh toán (BR-07); quyết toán cũ phải tính lại khi khoản chi đổi (BR-06).
- Bốn câu hỏi mở chặn phần này: OPEN-09 (hạn mức theo nhóm hay đầu người), OPEN-10 (ai sửa khoản chi), OPEN-11 (cách chia), OPEN-12 (thông tin người nhận). Story dùng A-9…A-12.

## Tổng quan

| ID | Story (tóm tắt) | FR | Màn hình | MoSCoW | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|---|---|
| US-BUDGET-01 | Đặt hạn mức và phân bổ 30-30-25-15 | FR-25 | BUD-01 | Must | 3 | Sprint 4 | Chờ OPEN-09 |
| US-BUDGET-02 | Theo dõi đã chi, còn lại, cảnh báo | FR-26, FR-27 | BUD-02 | Must | 5 | Sprint 4 | Chờ OPEN-09 |
| US-BUDGET-03 | Ghi và xem khoản chi thực tế | FR-28 | BUD-03, BUD-04 | Must | 5 | Sprint 4 | Chờ OPEN-10 |
| US-BUDGET-04 | Xem quyết toán nhóm | FR-29 | BUD-05 | Must | 5 | Sprint 4 | Chờ OPEN-11 |
| US-BUDGET-05 | VietQR cho từng khoản chuyển | FR-30 | BUD-06 | Must | 3 | Sprint 4 | Chờ OPEN-12 |

```mermaid
flowchart LR
    B1["US-BUDGET-01 Han muc"] --> B2["US-BUDGET-02 Tong quan, canh bao"]
    B3["US-BUDGET-03 Khoan chi"] --> B2
    B3 --> B4["US-BUDGET-04 Quyet toan"] --> B5["US-BUDGET-05 VietQR"]
```

## E-BUDGET: Ngân sách & quyết toán

### US-BUDGET-01: Đặt hạn mức và phân bổ
**Là** Trip Organizer (P1 Bạn An, nhóm 4 người, 3.500.000 ₫/người), **tôi muốn** thiết lập ngân sách và phân bổ hạng mục, **để** có giới hạn chi tiêu rõ ràng. [DOC: BUD-01]

- **Truy vết:** FR-25 · BR-01, BR-04 · F-S3-01
- **Màn hình:** BUD-01 (`/app/trips/:tripId/budget/setup`) · AC màn hình: BUD-01-AC01…03
- **Thực thể:** ghi Budget
- **Quyền:** chỉ Organizer (A-1)
- **Câu hỏi mở / giả định:** OPEN-09 → A-9 (nhập tổng nhóm, hiển thị thêm mỗi người; tỷ lệ sửa được, tổng 100%)
- **Phụ thuộc:** US-TRIP-03
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-BUDGET-01-AC01** (đường chính) — Given nhập tổng nhóm 14.000.000 ₫ When bấm Lưu với tỷ lệ mặc định Then 4 hạng mục là Di chuyển 4.200.000 ₫, Lưu trú 4.200.000 ₫, Ăn uống 3.500.000 ₫, Dự phòng 2.100.000 ₫, kèm "≈ 3.500.000 ₫/người" cho 4 thành viên.
- **US-BUDGET-01-AC02** (biên) — Given tổng 1.000.001 ₫ When chia theo BR-01 Then phần lẻ sau làm tròn cộng vào Dự phòng, tổng 4 hạng mục bằng đúng 1.000.001 ₫.
- **US-BUDGET-01-AC03** (lỗi) — Given sửa tỷ lệ thành tổng 95% When bấm Lưu Then lỗi hiện tại dòng tổng và không lưu (BUD-01-AC02).
- **US-BUDGET-01-AC04** (lỗi) — Given hạn mức 0 hoặc âm When bấm Lưu Then không lưu (BUD-01-AC01).
- **US-BUDGET-01-AC05** — Màn hình ghi rõ hạn mức là tổng nhóm (BUD-01-AC03).
- **US-BUDGET-01-AC06** (quyền) — Given Trip Member không phải Organizer When mở BUD-01 hoặc gọi API Then không sửa được (403).

### US-BUDGET-02: Theo dõi đã chi, còn lại, cảnh báo
**Là** Trip Member, **tôi muốn** theo dõi đã chi và còn lại bao nhiêu, **để** phát hiện nguy cơ vượt ngân sách. [DOC: BUD-02]

- **Truy vết:** FR-26, FR-27 · BR-02, BR-03 · F-S3-02
- **Màn hình:** BUD-02 (`/app/trips/:tripId/budget`) · AC màn hình: BUD-02-AC01…03 · AS-07, AS-08 · Component: `BudgetPieChart`
- **Thực thể:** đọc Budget, Expense
- **Quyền:** thành viên chuyến
- **Phụ thuộc:** US-BUDGET-01, US-BUDGET-03
- **Điểm:** 5 [PROP]

**Acceptance Criteria**
- **US-BUDGET-02-AC01** (đường chính) — Given hạn mức 14.000.000 ₫ và khoản chi thực tế 7.000.000 ₫ When mở BUD-02 Then thấy đã chi 7.000.000 ₫, còn lại 7.000.000 ₫, 50%, biểu đồ tròn theo 4 hạng mục và bảng số tương đương.
- **US-BUDGET-02-AC02** (nghiệp vụ) — Given lịch trình có chi phí ước tính 2.000.000 ₫ và chưa có khoản chi thực tế When mở BUD-02 Then đã chi là 0 ₫ (AS-07, BR-03).
- **US-BUDGET-02-AC03** (ngưỡng) — Given hạng mục Ăn uống hạn mức 3.500.000 ₫ When đã chi 2.800.000 ₫ (80%) Then hạng mục hiện màu vàng kèm chữ cảnh báo và tỷ lệ.
- **US-BUDGET-02-AC04** (ngưỡng) — Given đã chi 3.200.000 ₫ (91,4%) When mở BUD-02 Then hạng mục hiện màu đỏ, có chữ cảnh báo và tỷ lệ (AS-08).
- **US-BUDGET-02-AC05** (ngưỡng) — Given đã chi 3.800.000 ₫ When mở BUD-02 Then hiện rõ "vượt 300.000 ₫" (AS-08).
- **US-BUDGET-02-AC06** (rỗng) — Given chưa đặt hạn mức When mở BUD-02 Then dẫn tới BUD-01, không chia cho 0 (BUD-02-AC03).

### US-BUDGET-03: Ghi và xem khoản chi thực tế
**Là** Trip Member, **tôi muốn** ghi nhận khoản chi, người trả và người cùng chịu, rồi xem lại danh sách, **để** kiểm tra dòng tiền của nhóm và quyết toán chính xác về sau. [DOC: BUD-03, BUD-04]

- **Truy vết:** FR-28 · BR-04, BR-06, BR-09 · F-S3-02
- **Màn hình:** BUD-03 (`/app/trips/:tripId/expenses`), BUD-04 · AC màn hình: BUD-03-AC01…03, BUD-04-AC01…03
- **Thực thể:** ghi, đọc Expense
- **Quyền (A-10):** mọi thành viên thêm; người tạo hoặc Organizer sửa, xoá
- **Câu hỏi mở / giả định:** OPEN-10 → A-10
- **Phụ thuộc:** US-COLLAB-01
- **Điểm:** 5 [PROP]

**Acceptance Criteria**
- **US-BUDGET-03-AC01** (đường chính) — Given ở BUD-04 When nhập 1.200.000 ₫, "Thuê homestay", hạng mục Lưu trú, người trả An, người cùng chịu cả 4 người và bấm Lưu Then khoản chi xuất hiện ở BUD-03 với người trả và số tiền, tổng đã chi ở BUD-02 tăng đúng 1.200.000 ₫ một lần (BUD-04-AC02).
- **US-BUDGET-03-AC02** (lỗi) — Given số tiền 0, âm hoặc không phải số nguyên When bấm Lưu Then không lưu (BUD-04-AC01).
- **US-BUDGET-03-AC03** (lỗi) — Given không chọn người cùng chịu When bấm Lưu Then không lưu.
- **US-BUDGET-03-AC04** (quyền) — Given chọn người trả không thuộc chuyến (qua API) When lưu Then server từ chối (BR-09).
- **US-BUDGET-03-AC05** (quyền) — Given tôi không phải người tạo khoản chi và không phải Organizer When mở khoản chi Then không có nút sửa / xoá; API trả 403 (BUD-03-AC03).
- **US-BUDGET-03-AC06** (nghiệp vụ) — Given đã có quyết toán When một khoản chi được thêm, sửa hoặc xoá Then quyết toán chuyển sang "cần tính lại" (BR-06).
- **US-BUDGET-03-AC07** (lỗi) — Given lưu thất bại When bấm Lưu Then dữ liệu đang nhập vẫn còn (BUD-04-AC03).

### US-BUDGET-04: Xem quyết toán nhóm
**Là** Trip Member, **tôi muốn** xem kết quả tính công nợ nhóm, **để** biết người cần chuyển tiền và số tiền mà không phải tự tính. [DOC: BUD-05]

- **Truy vết:** FR-29 · BR-05, BR-06 · F-S3-03
- **Màn hình:** BUD-05 (`/app/trips/:tripId/settlement`) · AC màn hình: BUD-05-AC01…03 · AS-09, AS-11
- **Thực thể:** đọc Expense; ghi Settlement
- **Câu hỏi mở / giả định:** OPEN-11 → A-11 (chia đều trong số người cùng chịu, lẻ dồn cho người trả, tính lại theo yêu cầu)
- **Phụ thuộc:** US-BUDGET-03
- **Điểm:** 5 [PROP]

**Acceptance Criteria**
- **US-BUDGET-04-AC01** (đường chính) — Given An trả 1.200.000 ₫, Bình trả 400.000 ₫, cả hai khoản chia đều cho An, Bình, Chi, Dũng When bấm Tính quyết toán Then mỗi người chịu 400.000 ₫; khoản chuyển là "Chi → An 400.000 ₫" và "Dũng → An 400.000 ₫"; Bình không có khoản chuyển [DOC: prototype-screens §8.3].
- **US-BUDGET-04-AC02** (nghiệp vụ) — Mọi kết quả có tổng phải nhận bằng tổng phải trả; không có khoản chuyển 0 ₫ (AS-09, BUD-05-AC02).
- **US-BUDGET-04-AC03** (biên) — Given khoản chi 100.000 ₫ chia cho 3 người When tính Then hai người chịu 33.333 ₫, người trả chịu 33.334 ₫ (A-11).
- **US-BUDGET-04-AC04** (nghiệp vụ) — Given quyết toán đã tính When một khoản chi được sửa Then BUD-05 hiển thị kết quả cũ cần tính lại và nút mở QR bị vô hiệu (AS-11).
- **US-BUDGET-04-AC05** (rỗng) — Given chưa có khoản chi When mở BUD-05 Then thấy trạng thái rỗng, không có khoản chuyển.

### US-BUDGET-05: VietQR cho từng khoản chuyển
**Là** Trip Member liên quan, **tôi muốn** xem QR và thông tin chuyển khoản, **để** chuyển đúng người, đúng số tiền. [DOC: BUD-06]

- **Truy vết:** FR-30 · BR-06, BR-07 · F-S3-03
- **Màn hình:** BUD-06 (`/app/trips/:tripId/settlement/:id/qr`) · AC màn hình: BUD-06-AC01…03 · AS-10 · Component: `VietQRPaymentModal`
- **Thực thể:** đọc Settlement, PayeeBankInfo; ghi PayeeBankInfo (người nhận tự nhập)
- **Quyền:** người gửi, người nhận của khoản chuyển và Organizer
- **Câu hỏi mở / giả định:** OPEN-12 → A-12 (người nhận tự nhập ngân hàng, số tài khoản, tên; không xác nhận giao dịch trong MVP)
- **Phụ thuộc:** US-BUDGET-04
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-BUDGET-05-AC01** (đường chính) — Given khoản "Chi → An 400.000 ₫" hợp lệ và An đã nhập thông tin ngân hàng When Chi mở BUD-06 Then thấy VietQR và bên dưới là ngân hàng, số tài khoản, tên người nhận, số tiền 400.000 ₫, nội dung chuyển, mỗi trường có nút sao chép; QR và chữ cùng số tiền, cùng người nhận (BUD-06-AC01).
- **US-BUDGET-05-AC02** (nghiệp vụ) — Given QR đã hiển thị Then màn hình chỉ báo thông tin chuyển khoản đã sẵn sàng, không có chữ "Thanh toán thành công" (AS-10, BR-07).
- **US-BUDGET-05-AC03** (biên) — Given người nhận chưa nhập thông tin ngân hàng When mở BUD-06 Then không tạo QR, nhắc người nhận bổ sung thông tin.
- **US-BUDGET-05-AC04** (biên) — Given quyết toán đang ở trạng thái cần tính lại When mở BUD-06 Then không hiển thị QR (BUD-06-AC03).
- **US-BUDGET-05-AC05** (lỗi) — Given tạo ảnh QR lỗi nhưng đủ thông tin When mở BUD-06 Then vẫn hiển thị thông tin chuyển khoản dạng chữ.
- **US-BUDGET-05-AC06** (quyền) — Given thành viên không liên quan tới khoản chuyển và không phải Organizer When mở link BUD-06 Then bị từ chối, không thấy số tài khoản.

**Ghi chú cho giai đoạn code:** nội dung QR theo chuẩn VietQR / NAPAS 247 phải tra tài liệu chính thức khi code, ghi nguồn và tháng tra.

## Bàn giao

- **04-architecture:** Budget, Expense, Settlement, PayeeBankInfo; thuật toán quyết toán (BR-05) cần unit test với bộ ví dụ trên.
- **Vibe Code:** Sprint 4.
