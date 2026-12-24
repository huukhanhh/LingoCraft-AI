> **Liên kết ngữ cảnh:** [Hướng dẫn](./user-guide.md) · [Kiểm thử](./test-report.md) · [Nhật ký lỗi](./defect-log.md) · [Phạm vi](../05-development/README.md) · [Triển khai](./deploy-checklist.md)

# TrekMate · Ghi chú bản đề xuất v1.0.0

**Từ viết tắt trong file:** US (câu chuyện người dùng), DEF (lỗi), OTP (mã dùng một lần), AI (trí tuệ nhân tạo), MVP (sản phẩm khả dụng tối thiểu).

**Bản thử c0e7be7 ngày 24/12/2026, chưa công bố phát hành.** Một nhóm bạn có thể lên lịch, chia việc và theo dõi tiền chung trong cùng chuyến đi. Người tổ chức có thể xem trước gợi ý và chỉnh lại từng ngày. Khi kết thúc chuyến, các thành viên xem ai cần hoàn tiền cho ai.

## Có gì trong bản thử

| Nhóm | Việc có thể làm | Truy vết US |
|---|---|---|
| Tài khoản | Đăng ký, xác minh bằng mã sáu số, đăng nhập, khôi phục mật khẩu, lưu hồ sơ và sở thích | US-AUTH-01…07 |
| Quản trị | Khóa, mở khóa kèm lý do và kiểm tra nhật ký | US-ADMIN-01…02 |
| Chuyến đi | Xem trang giới thiệu, tạo và mở chuyến, theo dõi tổng quan | US-TRIP-01…04 |
| Lịch trình | Nhập tay hoặc xem trước lịch AI, sửa hoạt động và tham khảo thứ tự điểm đến trong ngày | US-PLAN-01…03 |
| Cộng tác | Mời bằng liên kết hoặc QR, xem thành viên, giao việc và cập nhật tiến độ trực tuyến | US-COLLAB-01…04 |
| Ngân sách | Phân bổ hạn mức, ghi chi thực, tính phần phải hoàn và xem VietQR | US-BUDGET-01…05 |
| Nền tảng | Kiểm tra phiên và quyền truy cập, báo lỗi chung, quản lý lượt tạo lịch | US-SETUP-01…03, US-SYSTEM-01 |

## Sửa lỗi và giới hạn

- [PR #12](https://github.com/huukhanhh/LingoCraft-AI/pull/12) sửa lỗi khởi động trên Vercel (DEF-01, còn chờ kiểm trên URL triển khai) và dừng an toàn khi cấu hình sai (DEF-02).
- [PR #13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) sửa lỗi mất lượt khi mở lại cùng đề xuất đã áp dụng trong vòng 24 giờ (DEF-03).
- DEF-04 còn mở. Nhóm vận hành mới thấy kết quả tổng của yêu cầu tạo lịch. Khi báo lỗi, ghi thời điểm, mã yêu cầu nếu có và bước gặp lỗi. Chưa thể xác định đầy đủ thời gian của từng lần tra địa điểm.
- Chất lượng lịch phụ thuộc dịch vụ bên ngoài. Kiểm tra địa điểm và giờ mở cửa trước khi đi. Khoảng cách là ước tính đường thẳng, chưa hỗ trợ chỉ đường ngắn nhất theo giao thông. Có thể dùng danh sách và nhập tay khi thiếu dịch vụ.
- VietQR hỗ trợ đối chiếu. Ứng dụng không tự chuyển tiền hay xác nhận đã thanh toán. Liên kết chỉ đọc và lọc địa điểm theo chi phí nằm sau MVP theo [PRD](../03-requirements/prd.md).

## Ghi chú cho nhóm phát triển

So với phần tài khoản ban đầu, cần thêm cấu hình dịch vụ lịch, Places và Maps, kiểm tra Rules và index cho phần cộng tác và tài chính. Đối chiếu [cấu hình phát hành](./deploy-checklist.md) theo từng môi trường. Chưa xác nhận có dữ liệu cũ cần chuyển đổi. Kiểm tra [lược đồ dữ liệu](../04-architecture/db-schema.md) trước khi áp dụng trên dự án đã có dữ liệu.
