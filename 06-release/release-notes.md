> **Liên kết ngữ cảnh:** [Hướng dẫn sử dụng](./user-guide.md) | [Báo cáo kiểm thử](./test-report.md) | [Defect Log](./defect-log.md) | [Deploy Checklist](./deploy-checklist.md) | [Glossary](../00-ai-harness/glossary.md)

# TrekMate v1.0.0 — bản nháp, chưa phát hành

**Từ viết tắt trong file:** US (User Story), DEF (Defect), PR (Pull Request), OTP (One-Time Password), QR (Quick Response), MVP (Minimum Viable Product), SMTP (giao thức gửi email). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

Nội dung theo các PR đã merge vào `main` tới 24/12/2026. Ngày phát hành: [TBD: PO chốt sau UAT].

## Điểm nổi bật

Nhóm bạn có thể lên lịch trình, chia việc và theo dõi chi tiêu của một chuyến đi ở cùng một chỗ. Người tổ chức nhờ AI gợi ý lịch rồi chỉnh lại từng ngày. Cuối chuyến, cả nhóm biết ngay ai cần chuyển cho ai bao nhiêu, kèm mã VietQR.

## Tính năng mới

**Tài khoản**
- Đăng ký, xác minh email bằng mã 6 số, đăng nhập (US-AUTH-01, 02, 03)
- Đăng nhập bằng Google, không cần mã xác minh (FR-33)
- Báo rõ khi hết phiên hoặc tài khoản bị khoá (US-AUTH-05)
- Sửa hồ sơ, ảnh đại diện và sở thích du lịch (US-AUTH-06, 07)
- Quản trị viên khoá, mở khoá tài khoản và xem nhật ký (US-ADMIN-01, 02)

**Chuyến đi và lịch trình**
- Tạo chuyến, xem danh sách và tổng quan chuyến (US-TRIP-01, 02, 03)
- Lịch trình do AI gợi ý, xem trước rồi mới áp dụng; xem lại và dùng lại lịch đã tạo (US-PLAN-01)
- Lịch mẫu của người đi trước cùng điểm đến và số ngày, mở không tốn lượt AI (F-S2-04)
- Tự thêm, sửa, xoá, đổi thứ tự hoạt động; nhắc khi trùng giờ (US-PLAN-02)
- Tìm địa điểm tham quan, ăn uống, cà phê, lưu trú ở 79 khu vực rồi thêm vào lịch (FR-35)
- Bản đồ theo ngày và đề xuất thứ tự đi ngắn hơn (US-PLAN-03)
- Mời bạn bằng link hoặc mã QR, xem thành viên (US-COLLAB-01, 02)
- Link chỉ để xem: gửi lịch trình cho người ngoài nhóm, không cần tài khoản (FR-34)
- Giao việc, đặt hạn, thấy thay đổi của nhau ngay (US-COLLAB-03, 04)

**Ngân sách**
- Đặt hạn mức theo bốn hạng mục, cảnh báo khi sắp vượt (US-BUDGET-01, 02)
- Ghi khoản chi, chia cho đúng người cùng chịu (US-BUDGET-03)
- Quyết toán và tạo mã VietQR (US-BUDGET-04, 05)

Trang giới thiệu (US-TRIP-04) và gửi email đặt lại mật khẩu (US-AUTH-04) cũng đã có trên web, nhưng thuộc nhóm "Sau MVP" nên chưa được đối chiếu đầy đủ.

## Sửa lỗi

35 lỗi tìm thấy trước phát hành đã sửa trong code; danh sách ở [Defect Log](./defect-log.md). Đáng chú ý:

- Web không còn trắng trang khi mất mạng (DEF-01)
- Đang nhập mà mất mạng thì phần vừa sửa của chuyến đi, khoản chi không bị bỏ âm thầm (DEF-04, DEF-16)
- Cảnh báo trùng giờ tính đúng ngày và cả khoảng thời gian chồng nhau (DEF-09, DEF-10)
- Các form báo lỗi bằng tiếng Việt ngay dưới ô nhập (DEF-05, DEF-17, DEF-18)
- Thanh ngân sách đổi màu theo mức chi (DEF-21)

## Known Issues

Các giới hạn cần biết:

- Tạo lịch AI có thể báo quá thời gian khi Gemini chậm. Cách vượt: thử lại sau, hoặc tự thêm hoạt động.
- Lịch AI có thể ghi sai tên, sai địa chỉ hoặc gợi ý một nơi hai lần dưới tên khác (DEF-34). Cách vượt: xem lại trước khi bấm Áp dụng.
- Vị trí địa điểm trong lịch AI hiện dần, khoảng 1 giây một nơi. Một số địa điểm nhỏ chưa có trên OpenStreetMap thì ghi "Chưa có vị trí" và không có ghim. Cách vượt: xem danh sách địa điểm.
- Người bị khoá khi đang đăng nhập, tải lại trang thì về màn Đăng nhập mà chưa thấy lý do (DEF-36). Cách vượt: đăng nhập lại để thấy thông báo.
- Màn tài khoản bị khoá chưa ghi kênh liên hệ hỗ trợ.
- VietQR đã quét thử được bằng một ứng dụng ngân hàng, chưa thử với các ứng dụng khác. Kiểm tra kỹ tên và số tiền trước khi chuyển.
- Danh sách ở màn Tìm địa điểm lọc tự động từ dữ liệu mở, chưa có giá và giờ mở cửa; có thể thiếu nơi nổi tiếng hoặc còn nơi đã đóng. Cách vượt: kiểm tra lại trước khi đi, hoặc tự thêm hoạt động.
- Quãng đường trên bản đồ tính theo đường thẳng.

## Chưa có trong bản này

- Lọc địa điểm theo loại hoặc chi phí

## Cho nhóm phát triển

- API cần đủ 7 biến môi trường, thiếu thì dừng khởi động; danh sách ở [software-architecture.md](../04-architecture/software-architecture.md) §7. Tính năng AI cần thêm `GEMINI_API_KEY`, `GEMINI_MODEL` (project API). Bản đồ không cần khoá nhưng phải theo [quy định Nominatim](https://operations.osmfoundation.org/policies/nominatim/).
- `firestore.rules` không tự deploy. Mỗi lần file đổi trên `main` phải đăng lại lên Firebase.
- Bản đầu tiên, không có dữ liệu cũ cần chuyển.
