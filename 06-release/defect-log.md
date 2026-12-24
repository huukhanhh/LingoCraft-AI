> **Liên kết ngữ cảnh:** [Báo cáo QA](./test-report.md) · [Ca kiểm thử](../05-development/test-cases.md) · [PRD](../03-requirements/prd.md) · [Phân loại](../00-ai-harness/release-qa.md) · [Ghi chú phát hành](./release-notes.md)

# Nhật ký lỗi TrekMate

**Từ viết tắt trong file:** DEF (lỗi), AC (tiêu chí chấp nhận), NFR (yêu cầu phi chức năng), PR (yêu cầu gộp), TC (ca kiểm thử), QA (kiểm thử), UAT (nghiệm thu người dùng).

Đối chiếu ngày 24/12/2026 tại [c0e7be7](https://github.com/huukhanhh/LingoCraft-AI/commit/c0e7be7). Đây là mã và phân loại hồi cứu dựa trên thay đổi có thật, do vai trò Tester tổng hợp. Không suy ra rằng Production đã chạy lại. Bảng §4 của hồ sơ phát triển chưa có dòng lỗi tồn đọng. Chưa có dữ liệu UAT.

| Mã | Hành vi | Truy về | Mức | Trạng thái | Nguồn phát hiện |
|---|---|---|---|---|---|
| DEF-01 | API đóng gói sai điểm khởi động, trả 500 | US-SETUP-01-AC01 | Critical | Fixed, chờ kiểm lại URL thật | Developer, [PR #12](https://github.com/huukhanhh/LingoCraft-AI/pull/12) |
| DEF-02 | Thiếu cấu hình nhưng vẫn khởi động app dự phòng | US-SETUP-01-AC03 | High | Verified trong bộ build | Review kỹ thuật, [nhận xét #12](https://github.com/huukhanhh/LingoCraft-AI/pull/12#issuecomment-7993783328) |
| DEF-03 | Mở lại lịch đã áp dụng bị tính lượt | US-SETUP-03-AC03 | Medium | Verified trên Emulator | Developer, [PR #13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) |
| DEF-04 | Thiếu bản ghi riêng cho từng yêu cầu Places | NFR-12 | Medium | Open, chờ sửa và kiểm lại | Tester, rà mã c0e7be7 |

## Tái hiện và kiểm tra lại

**DEF-01 · 23/12/2026.** Bản trước sửa [8e6ff6e](https://github.com/huukhanhh/LingoCraft-AI/tree/8e6ff6e), Vercel Express, không phụ thuộc trình duyệt. URL lịch sử cụ thể [TBD]. Tên miền API trong [cấu hình web](../apps/web/vercel.json) chỉ là đích tham chiếu.

1. Đóng gói API từ mã cũ bằng bộ dựng Express với cấu hình thử hợp lệ.
2. Kiểm tra điểm khởi động và gọi `GET /api/v1/health`. Kỳ vọng HTTP 200. Theo PR, hệ thống chọn nhầm `src/app.ts`, gây lỗi 500.
3. [PR #12](https://github.com/huukhanhh/LingoCraft-AI/pull/12) tách hàm tạo app và giữ import Express. [TC-SETUP-01-13, 14](../apps/api/test/entry.test.ts) và bộ dựng trên Cloud chọn đúng `src/index.ts`, trả 200. Chỉ chuyển Verified sau TC-SETUP-01-10 trên URL triển khai.

**DEF-02 · 23/12/2026.** [2f039b1](https://github.com/huukhanhh/LingoCraft-AI/commit/2f039b1), kiểm khởi động trên Node, không cần URL hay trình duyệt.

1. Trong cấu hình kiểm thử production, lần lượt bỏ `SMTP_HOST` và dùng JSON service account sai định dạng.
2. Kỳ vọng dừng khởi động và chỉ ghi tên biến. Bản được review vẫn xuất app dự phòng khi cấu hình lỗi.
3. [Bản sửa d257d92](https://github.com/huukhanhh/LingoCraft-AI/commit/d257d92) trong PR #12. [TC-SETUP-01-11, 12](../apps/api/test/entry.test.ts) đã xác nhận cả hai lỗi cấu hình.

**DEF-03 · 24/12/2026.** Nhánh tích hợp PR #13 trước khi chốt f118282, nền f8c7e45. Supertest nội bộ, Chromium 1280 px trên `http://127.0.0.1:5173` và Firebase Emulator.

1. Giới hạn một lượt trong môi trường test. Tạo chuyến 4 ngày, sinh một lịch bằng dữ liệu giả và áp dụng.
2. Yêu cầu lại cùng đầu vào trong 24 giờ. Kỳ vọng bản xem trước miễn lượt. Trước sửa nhận HTTP 429.
3. [PR #13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) giữ mốc cache gốc. [TC-ITEM, TC-PLAN-01 T6](../apps/api/test/emulator/mvp.emulator.test.ts) xác nhận không gọi dịch vụ thêm, yêu cầu xác nhận trước khi ghi đè. Chromium kiểm tra hủy thay lịch.

**DEF-04 · 24/12/2026.** [c0e7be7](https://github.com/huukhanhh/LingoCraft-AI/tree/c0e7be7), rà soát tĩnh phía máy chủ. Chưa có PR sửa. Mức Medium vì ảnh hưởng khả năng theo dõi thời gian và lỗi của từng địa điểm.

1. Đối chiếu [NFR-12](../03-requirements/prd.md) với [verifyPlaces](../apps/api/src/services/gemini.ts) và [nhật ký tạo lịch](../apps/api/src/services/plans.ts).
2. Cần ghi thời gian, kết quả và loại lỗi cho mỗi lần gọi. Hiện có nhật ký tổng cho lịch AI, còn nhánh Places trả về khi HTTP lỗi hoặc bỏ qua ngoại lệ mà không ghi từng lần gọi.
3. TC đề xuất **TC-OBS-01**. Mô phỏng một kết quả hợp lệ, một lỗi HTTP và một lần quá giờ. Kiểm tra ba bản ghi với thời gian, kết quả, mã liên kết và không có khóa, token, OTP hay nội dung người dùng. Chưa chạy ca này.

## Quy tắc cập nhật

Tester mở mã tiếp theo từ DEF-05, ghi ngày, bản, URL, kích thước, vai trò, bước và kết quả. Dùng Open → In progress → Fixed khi có PR → Verified sau khi kiểm lại đúng môi trường. Mọi quyết định không sửa cần lý do và xác nhận PO. Không đưa email thật, mã mời hoặc dữ liệu ngân hàng vào ảnh lỗi.
