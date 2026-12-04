---
topic: Open Decisions – GĐ3
status: DRAFT
sources: [03-requirements/prd.md, 02-design-system/prototype-screens.md, 01-discovery/05-mvp-moscow.md, 00-ai-harness/skill.md]
updated: 04/12/2026
---

> **Liên kết ngữ cảnh:** [PRD](./prd.md) | [Product Backlog](./product-backlog.md) | [Prototype Screens §9](../02-design-system/prototype-screens.md) | [Requirements Skill](../00-ai-harness/requirements-skill.md) | [Requirements Contract](../00-ai-harness/requirements-contract.md)

# Câu hỏi mở và giả định — GĐ3 (Open Decisions)

**Từ viết tắt trong file:** OPEN-nn (câu hỏi mở GĐ2), REQ-OPEN-nn (câu hỏi mở GĐ3), A-n (giả định), R-n (lỗi báo lại cho giai đoạn trước), PO (Product Owner). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- **3 câu cần PO trả lời trước** (ảnh hưởng nhiều story nhất): OPEN-01 quyền trong chuyến, OPEN-11 cách chia tiền, REQ-OPEN-01 hồ sơ cá nhân là Must hay P1.
- 13 câu `OPEN-xx` của GĐ2 vẫn mở; GĐ3 không tạo câu trùng mà gắn giả định A-1…A-13. GĐ3 thêm 4 câu mới `REQ-OPEN-01…04`.
- 3 lỗi báo lại cho GĐ1, GĐ2 (R-1…R-3). GĐ3 không tự sửa file của giai đoạn trước.

```mermaid
flowchart LR
    Q["Cau hoi mo"] --> A["Gia dinh A-n"] --> US["Story viet du AC"]
    Q --> PO{"PO tra loi"}
    PO --> UPD["Sua story bi anh huong + ghi decision-log"]
```

## 1. Ba câu hỏi gửi PO đợt này

| # | Câu hỏi | Phương án | Khuyến nghị | Ảnh hưởng |
|---|---|---|---|---|
| OPEN-01 | Trip Member được sửa những gì trong chuyến? | (a) Chỉ xem, mọi thay đổi do Organizer; (b) Thêm khoản chi, tạo và cập nhật task của mình, không sửa lịch trình; (c) Sửa mọi thứ trừ xoá chuyến | **(b)**: cả nhóm cùng ghi chi và làm việc, nhưng lịch trình có một người chịu trách nhiệm | US-TRIP-03, US-PLAN-01/02/03, US-COLLAB-03/04, US-BUDGET-01/03 |
| OPEN-11 | Chia một khoản chi thế nào? | (a) Chỉ chia đều cho người cùng chịu; (b) Chia đều mặc định, cho sửa số tiền từng người | **(a)** cho MVP, (b) để sau: đơn giản, đủ cho case study nhóm 4 người | US-BUDGET-03, US-BUDGET-04 |
| REQ-OPEN-01 | Hồ sơ cá nhân và sở thích (F-S1-02) là Must như MoSCoW hay P1 như màn USER-04/05? | (a) Must, làm trong Sprint 1–2; (b) P1, làm nếu còn thời gian | **(a)**: sở thích là đầu vào của lịch AI (F-S2-01 "theo gu đi") | US-AUTH-06, US-AUTH-07, US-PLAN-01 |

## 2. Toàn bộ câu hỏi mở và giả định đang dùng

| Câu hỏi | Nội dung | Giả định đang dùng | Nếu sai thì | Story bị ảnh hưởng |
|---|---|---|---|---|
| OPEN-01 | Quyền Organizer / Member | **A-1:** Organizer toàn quyền chuyến. Member xem mọi phần; tạo task, sửa task mình tạo hoặc được giao; thêm khoản chi, sửa / xoá khoản chi mình tạo. Chỉ Organizer sửa lịch trình, ngân sách, lời mời | Sửa AC quyền ở các story liệt kê | US-TRIP-03, US-PLAN-01…03, US-COLLAB-01…04, US-BUDGET-01, US-BUDGET-03 |
| OPEN-02 | Quy tắc OTP, khôi phục mật khẩu | **A-2:** mã 6 chữ số, hết hạn 10 phút, sai 5 lần phải gửi mã mới, gửi lại sau 60 giây `[PROP]` | Sửa US-AUTH-03-AC02…05 | US-AUTH-02, US-AUTH-03 |
| OPEN-03 | Trường bắt buộc khi tạo chuyến | **A-3:** tên, điểm đến, ngày đi, ngày về, số người 1–20 | Sửa US-TRIP-02, BR-08 | US-TRIP-02 |
| OPEN-04 | Lời mời: hạn, giới hạn, thu hồi | **A-4:** hạn 7 ngày, Organizer thu hồi được, chuyến tối đa 20 người `[PROP]` | Sửa US-COLLAB-01-AC01, AC05, AC06 | US-COLLAB-01 |
| OPEN-05 | Trường hồ sơ, sở thích | **A-5:** hồ sơ có tên hiển thị, avatar, số điện thoại tuỳ chọn; sở thích phượt, nghỉ dưỡng, ẩm thực, văn hoá (theo skill.md §2); nhịp độ thư thả, vừa phải, dày đặc | Sửa US-AUTH-06, US-AUTH-07 | US-AUTH-06, US-AUTH-07 |
| OPEN-06 | Đầu vào / đầu ra của AI | **A-6:** đầu vào là điểm đến, số ngày, số người, ngân sách, sở thích, nhịp độ; đầu ra là các ngày, mỗi ngày có hoạt động (khung giờ, tên, tên địa điểm, chi phí ước tính); server đối chiếu địa điểm với Google Places | Sửa US-PLAN-01, thực thể ItineraryItem | US-PLAN-01 |
| OPEN-07 | Đổi thứ tự, trùng giờ | **A-7:** kéo thả hoặc nút lên / xuống; trùng giờ chỉ cảnh báo, vẫn cho lưu | Sửa US-PLAN-02-AC03, AC05 | US-PLAN-02 |
| OPEN-08 | Tiêu chí tuyến ngắn nhất | **A-8:** tối thiểu tổng quãng đường trong một ngày, giữ nguyên điểm đầu | Sửa US-PLAN-03-AC05…07 | US-PLAN-03 |
| OPEN-09 | Ngân sách theo nhóm hay đầu người; sửa tỷ lệ | **A-9:** nhập tổng nhóm, hiển thị thêm mỗi người; Organizer sửa tỷ lệ, tổng phải 100% | Sửa US-BUDGET-01, US-BUDGET-02 | US-BUDGET-01, US-BUDGET-02 |
| OPEN-10 | Ai sửa khoản chi | **A-10:** mọi thành viên thêm; người tạo hoặc Organizer sửa, xoá | Sửa US-BUDGET-03-AC05 | US-BUDGET-03 |
| OPEN-11 | Cách chia, snapshot quyết toán | **A-11:** chia đều trong số người cùng chịu, phần lẻ dồn cho người trả; tính lại theo yêu cầu, kết quả cũ đánh dấu cần tính lại | Sửa BR-05, US-BUDGET-04 | US-BUDGET-03, US-BUDGET-04 |
| OPEN-12 | Thông tin người nhận VietQR, xác nhận giao dịch | **A-12:** người nhận tự nhập ngân hàng, số tài khoản, tên; không xác nhận giao dịch trong MVP | Sửa US-BUDGET-05 | US-BUDGET-05 |
| OPEN-13 | Chính sách khoá, email, nhật ký | **A-13:** lý do bắt buộc ≥ 10 ký tự; khoá thu hồi phiên ngay; gửi email cả khi khoá và mở khoá; ghi nhật ký mọi thao tác | Sửa US-ADMIN-01, US-ADMIN-02 | US-ADMIN-01, US-ADMIN-02 |
| REQ-OPEN-01 | F-S1-02 là Must (MoSCoW) nhưng USER-04/05 là P1 | Giữ Must | Chuyển US-AUTH-06/07 sang Should, bỏ sở thích khỏi đầu vào AI | US-AUTH-06, US-AUTH-07, US-PLAN-01 |
| REQ-OPEN-02 | Khôi phục mật khẩu (AUTH-04, P1) không có trong MoSCoW | Để Sau MVP | Nếu PO muốn có: thêm US-AUTH-04 (2 điểm) vào Sprint 1 | US-AUTH-04 |
| REQ-OPEN-03 | Mỗi người được tạo lịch AI bao nhiêu lần mỗi ngày (O4 chi phí) | **A-14:** 5 lần / người / ngày `[PROP]` | Sửa US-SETUP-03-AC02, US-PLAN-01-AC05, NFR-06 | US-SETUP-03, US-PLAN-01 |
| REQ-OPEN-04 | Chuyển phần Admin khoá tài khoản từ Sprint 2 (theo 05-mvp-moscow) sang Sprint 4 | Chuyển sang Sprint 4 | Đưa US-ADMIN-01 về Sprint 2, dời US-PLAN-02 sang Sprint 3 | US-ADMIN-01, US-PLAN-02 |

## 3. Báo lại cho giai đoạn trước

GĐ3 không sửa các file này; đội GĐ1 / GĐ2 quyết định.

| ID | File | Vấn đề | Đề xuất |
|---|---|---|---|
| R-1 | `01-discovery/01-market-and-needs.md`, `00-ai-harness/skill.md` §2 | KPI "AI < 30s" mâu thuẫn với case study "45 giây" và "30 đến 45 giây" | Ghi rõ 45 giây là kết quả case study cũ, KPI mới là < 30 giây |
| R-2 | `02-design-system/design-tokens-v2.md`, `component-library-v2.md` | Tiêu đề ghi "SmartTrip Web"; link tới `design-tokens.md`, `component-library.md`, `persona-01-trip-planner.md`, `03-requirements/product-backlog.md` không đúng tên file | Đổi thành TrekMate, sửa link theo tên file thật |
| R-3 | `01-discovery/05-mvp-moscow.md`, `README.md`, `skill.md` | Ghim tên model "Gemini 1.5 Flash" | Ghi "mô hình Gemini (chốt khi tích hợp)" vì model cụ thể có thể bị ngừng |

## 4. Đã trả lời

(Chưa có. Khi PO trả lời: ghi câu trả lời kèm ngày `[STK: PO, dd/mm/yyyy]`, chuyển câu hỏi xuống đây, sửa các story bị ảnh hưởng, và đề xuất ghi vào `decision-log.md`.)
