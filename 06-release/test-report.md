> **Liên kết ngữ cảnh:** [Defect Log](./defect-log.md) | [Test Cases](../05-development/test-cases.md) | [PRD §6](../03-requirements/prd.md) | [Kế hoạch UAT](./uat-plan.md) | [Module QA](../00-ai-harness/release-qa.md) | [Glossary](../00-ai-harness/glossary.md)

# Báo cáo kiểm thử TrekMate v1.0.0

**Từ viết tắt trong file:** AC (Acceptance Criteria), TC (Test Case), US (User Story), NFR (Non-functional Requirement), DEF (Defect), UAT (User Acceptance Testing), CI (Continuous Integration), CSAT (Customer Satisfaction Score), OTP (One-Time Password), PO (Product Owner). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- **Chưa đủ điều kiện phát hành v1.0.0.** Chưa chạy UAT.
- Lịch AI đã chạy với Gemini thật: 8 lịch từ 2 đến 7 ngày, mỗi lịch mất 2,8–10,9 giây.
- Bản kiểm: commit [cf9c9e4](https://github.com/huukhanhh/LingoCraft-AI/commit/cf9c9e4), ngày 25/12/2026.
- Test tự động: 296/296 đạt, thêm 57/57 trên Firebase Emulator.
- 136/137 AC trong phạm vi đạt trên môi trường giả lập. AC còn lại chờ PO chọn kênh hỗ trợ.
- 37 lỗi đã ghi nhận, 35 đã sửa và kiểm lại, DEF-37 đã sửa và chờ kiểm lại. Còn mở DEF-36 (Low).

## 1. Phạm vi

- **Kiểm:** 27 story, 137 AC trong [bảng story](../05-development/README.md).
- **Không đối chiếu:** US-AUTH-04 (quên mật khẩu) và US-TRIP-04 (trang giới thiệu), 3 AC. Hai story này xếp "Sau MVP" nhưng màn hình đã có trên web.
- **Còn In review:** không có story nào trong phạm vi MVP.

## 2. Môi trường

| Môi trường | Dùng để kiểm | Ghi chú |
|---|---|---|
| CI trên GitHub | Test tự động, quét secret trong bundle | Cả Firebase Emulator |
| Máy kiểm thử, 24/12/2026 | Đối chiếu AC, đo giao diện | Chromium, 360, 390 và 1280 px; Firebase Emulator; AI, dịch vụ bản đồ, email là bản giả |
| Web thật [trekmate-web-chi.vercel.app](https://trekmate-web-chi.vercel.app), API [trekmate-eight.vercel.app](https://trekmate-eight.vercel.app/api/v1/health) | Health, bundle, form hồ sơ khi đã đăng nhập (commit 884bfd8); lịch AI với Gemini thật (commit 91b3c97, acb271d); sửa thông tin chuyến, dùng lại lịch AI đã tạo (commit fd555c4); mở tổng quan, lịch trình, công việc với giao diện mới (commit 68bcdb3); tìm vị trí, bản đồ OpenStreetMap, tốc độ mở chuyến (commit c244228, ea8e825); lịch AI với prompt hiện tại, danh sách lịch đã tạo (commit ea8e825, 6450582); đăng nhập Google, link chỉ để xem, tìm địa điểm, in lịch trình, bình luận (commit bb83a79, dbad984, e4134bb, 3ed59ca) | Chrome. Đăng ký nhận OTP và đăng nhập đã chạy với hộp thư thật ở bản trước PR #16, chưa thử lại trên bản hiện tại |

Vai trò người kiểm: Tester. Các đợt đối chiếu AC chạy trên commit 97f1e39, 2a89575 và 1aa8ec0; phần sửa sau đó được kiểm lại theo từng lỗi, không đi lại toàn bộ AC trên commit cf9c9e4. Đợt kiểm bổ sung trên commit 0113515 đi thử bằng trình duyệt US-AUTH-03-AC03…05, US-BUDGET-01-AC02, US-BUDGET-05-AC05, US-COLLAB-01-AC05 và AC06.

## 3. Kết quả tự động

| Phần | Số test | Đạt | Lỗi |
|---|---:|---:|---:|
| `packages/shared` | 16 | 16 | 0 |
| `apps/api` | 139 | 139 | 0 |
| `apps/web` | 141 | 141 | 0 |
| **Tổng** | **296** | **296** | **0** |
| Firebase Emulator | 57 | 57 | 0 |

CI: [lần chạy trên cf9c9e4](https://github.com/huukhanhh/LingoCraft-AI/actions/runs/51800904981).

## 4. Phủ AC

"Đạt" nghĩa là Tester đi thử trên môi trường giả lập hoặc có test tự động, và lỗi tìm ra đã sửa xong. 12 AC là yêu cầu phía máy chủ, không đi thử bằng trình duyệt mà kiểm qua API, test tự động hoặc đọc code; cột cuối ghi rõ AC nào. Chưa phải kết quả nghiệm thu của người dùng.

| US | Số AC | AC đạt | Giới hạn của lần kiểm |
|---|---:|---:|---|
| US-SETUP-01 | 3 | 3 | AC02, AC03 kiểm qua test tự động |
| US-SETUP-02 | 4 | 4 | AC01, AC03 kiểm qua API |
| US-SETUP-03 | 3 | 3 | AI, dịch vụ bản đồ giả; cả 3 AC kiểm qua API. Trên web thật: hết lượt bị chặn, sau 0 giờ Việt Nam tạo lại được |
| US-AUTH-01 | 4 | 4 | — |
| US-AUTH-02 | 4 | 4 | AC04 kiểm qua API |
| US-AUTH-03 | 5 | 5 | — |
| US-AUTH-05 | 3 | 2 | AC01 thiếu kênh liên hệ hỗ trợ, chờ PO chọn |
| US-AUTH-06 | 5 | 5 | AC04 kiểm qua API |
| US-AUTH-07 | 3 | 3 | — |
| US-ADMIN-01 | 6 | 6 | Web thật (e1882fd, 25/12/2026): khoá rồi mở khoá một tài khoản, trạng thái đổi đúng, cả hai email tới hộp thư; tài khoản thường bị chặn khỏi trang Quản trị. AC01 phần thu hồi phiên cũ mới đạt trên Emulator |
| US-ADMIN-02 | 3 | 3 | Web thật: nhật ký có đủ hai lần khoá, mở khoá với giờ, người làm, đối tượng, lý do, kết quả gửi email |
| US-SYSTEM-01 | 4 | 4 | — |
| US-TRIP-01 | 4 | 4 | — |
| US-TRIP-02 | 5 | 5 | — |
| US-TRIP-03 | 4 | 4 | — |
| US-PLAN-01 | 8 | 8 | Dịch vụ bản đồ giả. Gemini thật: tạo, áp dụng, dùng lại kết quả, chặn lượt thứ 6 và xem lại lịch đã tạo đều đạt |
| US-PLAN-02 | 8 | 8 | Dịch vụ bản đồ giả |
| US-PLAN-03 | 9 | 9 | Dịch vụ bản đồ giả. Trên web thật: ảnh bản đồ, ghim và Đề xuất tuyến chạy với OpenStreetMap |
| US-COLLAB-01 | 8 | 8 | AC08 kiểm bằng đọc code |
| US-COLLAB-02 | 2 | 2 | — |
| US-COLLAB-03 | 6 | 6 | — |
| US-COLLAB-04 | 6 | 6 | AC03 kiểm qua API |
| US-BUDGET-01 | 6 | 6 | — |
| US-BUDGET-02 | 6 | 6 | — |
| US-BUDGET-03 | 7 | 7 | AC04 kiểm qua API |
| US-BUDGET-04 | 5 | 5 | — |
| US-BUDGET-05 | 6 | 6 | AC01, AC02 đạt trên web thật (25/12/2026): mã 10.000 ₫ từ quyết toán của hai thành viên, ứng dụng ngân hàng quét được. Mở mã từ phiên Organizer, chưa thử từ phiên người chuyển |
| **Tổng** | **137** | **136 (99,3%)** | |

## 5. Kiểm theo luồng

Luồng lấy từ [prototype-screens.md](../02-design-system/prototype-screens.md).

| Luồng | Kết quả trên môi trường giả lập | Lỗi đã gặp | Còn kiểm trên web thật |
|---|---|---|---|
| FLOW-01 Đăng ký, xác minh, đăng nhập | Đạt | DEF-07 | Đi lại với hộp thư thật; lần chạy được gần nhất là bản trước PR #16 |
| FLOW-02 Tạo chuyến, lịch trình, bản đồ | Đạt với AI và bản đồ giả | DEF-04, 05, 09, 10, 12, 19, 20, 26 | Lịch AI, tìm vị trí và bản đồ đã chạy; còn đi lại trọn luồng ở UAT |
| FLOW-03 Mời bạn, chia việc | Đạt với hai phiên | DEF-11, 13, 14, 15 | Hai thiết bị khác mạng |
| FLOW-04 Ngân sách, quyết toán | Đạt | DEF-03, 16, 17, 21, 23, 24, 25 | Đã chạy khoản chi, quyết toán, mở và quét VietQR từ phiên Organizer trên một máy, không chuyển tiền. Còn thử từ phiên người chuyển trên hai thiết bị (UAT-09, UAT-10) |
| FLOW-05 Khoá tài khoản | Đạt | DEF-27 | Đã khoá, mở khoá và nhận email trên web thật. Còn xem phiên đang mở trên máy khác có bị chặn không (UAT-14) |

## 6. NFR

| Mã | Ngưỡng | Giá trị đo | Cách đo | Đạt? |
|---|---|---|---|---|
| NFR-01 | 95% yêu cầu lịch AI trả kết quả hoặc lỗi trong 30 giây | Web thật, 24–25/12/2026: 11/11 yêu cầu trả lời trong 30 giây. Flash-Lite 8 lịch trong 2,8–10,9 giây; Flash dòng 3.8 cả 3 lần báo lỗi sau 2,9–21 giây. [TBD: thêm mẫu để kết luận 95%] | Log `ai-plan` | Đạt trên 11 mẫu |
| NFR-02 | Uptime ≥ 99,5% | [TBD: đo ở dịch vụ giám sát, chưa cài] | Gọi trang chủ và API mỗi 5 phút | Chưa đo |
| NFR-03 | 100% marker có toạ độ từ dịch vụ bản đồ | Web thật, 25/12/2026, 2 chuyến Đà Nẵng: 17 địa điểm, 13 nơi có toạ độ, tất cả lấy từ OpenStreetMap. 12 nơi đối chiếu đúng chỗ, 1 nơi chưa xác minh được. 4 nơi không thấy nên không có ghim. [TBD: đủ 10 chuyến mẫu] | Đi tay, TC-PLAN-01 T1, T2 | Đạt trên 2 chuyến |
| NFR-04 | Chênh lệch dự toán và thực chi ≤ 10% | [TBD: đo ở chuyến thử có ghi đủ chi phí] | So sánh theo chuyến | Chưa đo |
| NFR-05 | CSAT ≥ 85% | [TBD: đo ở UAT] | [Phiếu cuối buổi](./uat-plan.md) | Chưa đo |
| NFR-06 | ≤ 1.800.000 VNĐ; 5 lượt AI mỗi người mỗi ngày | Hạn mức lượt và dùng lại kết quả trong 24 giờ đạt trên Emulator. Chi phí [TBD: đo ở hoá đơn Google Cloud] | Test Emulator | Một phần |
| NFR-07 | Secret chỉ ở server; API kiểm tra tư cách thành viên | CI không thấy secret trong bundle; người ngoài chuyến nhận 403. Web thật (fd555c4, 25/12/2026): không có token nhận 401 ở `/me`, `/trips`, `/trips/:id`, `/admin/users`; mã chuyến không tồn tại nhận 403; đọc thẳng Firestore khi chưa đăng nhập nhận 403 ở 6 collection; 5 file JS không có secret. Tài khoản thật ngoài chuyến mở link quyết toán của một chuyến có thật nhận 403, không lộ dữ liệu | CI, test Emulator, Chrome | Đạt |
| NFR-08 | Tài khoản bị khoá bị từ chối ngay ở mọi API | Token cũ nhận 403. [TBD: xem trên máy thứ hai ở UAT-14] | Test Emulator | Đạt trên Emulator |
| NFR-09 | Đồng bộ công việc ≤ 5 giây | 44–101 ms trên Emulator. Firebase thật (fd555c4, 25/12/2026): 1,08–1,16 giây trong 4 lần đổi trạng thái giữa hai tab cùng tài khoản. Sau khi chuyển API sang Singapore (c244228): 440–563 ms | Hai trình duyệt, hai tab Chrome | Đạt |
| NFR-10 | Dùng được ở 360 px, zoom 200%, trên Chrome, Edge, Safari | 21 màn không tràn ngang ở 360 px, 640 px (tương đương zoom 200% trên màn 1280 px) và 1280 px. [TBD: Edge, Safari] | Playwright, Chromium | Một phần |
| NFR-11 | Tương phản WCAG AA; dialog dùng được bằng bàn phím | axe-core không báo vi phạm A, AA nào trên 21 màn. Quyết toán và màn tài khoản bị khoá: 0 vi phạm ở 360 và 1280 px; 3 dòng chữ trên ảnh nền axe không tự tính được, đo tay ở 1024, 1280 và 1920 px đều từ 6,4:1 trở lên. Chỉ dùng bàn phím (Chromium 1280 px, 25/12/2026): làm được 21 thao tác, hộp xác nhận mở 5 lần, đồng ý 4 và huỷ 1 đều đúng. Quyết toán, nhập thông tin nhận tiền, VietQR với 5 nút sao chép, Quản trị và màn bị khoá cũng dùng được, viền focus đủ. | axe-core 4.14.1, đi tay | Đạt |
| NFR-12 | Log mỗi lần gọi AI, Maps và thao tác Admin; không có dữ liệu nhạy cảm | Có log cho lịch AI, từng lần tìm vị trí, thao tác Admin; Tester đã rà log của API chạy thử với dịch vụ giả; test xác nhận không có mật khẩu, OTP. Log `ai-plan` trên web thật không có ghi chú, tên địa điểm hay email. Log `geocode` trên web thật (10 dòng) chỉ có mã chuyến, thời gian, trạng thái. Thao tác Admin được lưu ở `adminAuditLogs` trong Firestore, web thật có đủ 2 dòng; Vercel Logs chỉ có dòng khi gửi email lỗi | Test, rà mã, Vercel Logs | Đạt |

## 7. Lỗi

| Mức độ | Đã ghi nhận | Đã sửa và kiểm lại | Còn mở |
|---|---:|---:|---:|
| Critical | 1 | 1 | 0 |
| High | 4 | 4 | 0 |
| Medium | 16 | 16 | 0 |
| Low | 15 | 14 | 1 |
| **Tổng** | **36** | **35** | **1** |

Chi tiết: [Defect Log](./defect-log.md).

## 8. Kết luận và đề xuất

Đối chiếu [tiêu chí phát hành](../00-ai-harness/release-skill.md) §5: không còn lỗi Critical hay High, CI xanh. Còn thiếu:

1. PO chọn kênh hỗ trợ cho màn tài khoản bị khoá.
2. Nhóm chạy [UAT](./uat-plan.md), PO ghi quyết định vào [uat-result.md](./uat-result.md).
3. Tester kiểm NFR-08 trên web thật ở UAT-14.
