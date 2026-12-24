> **Liên kết ngữ cảnh:** [Ghi chú bản thử](./release-notes.md) · [Video](../07-showcase/demo.mp4) · [Ảnh](./screenshots/) · [Kịch bản nghiệm thu](./uat-plan.md)

# Dùng TrekMate cho chuyến đi nhóm

**Từ viết tắt trong file:** OTP (mã xác minh dùng một lần), AI (trí tuệ nhân tạo), QR (mã quét), UAT (nghiệm thu với người dùng).

TrekMate giúp cả nhóm xem lịch và phân công việc theo từng chuyến. Bạn có thể lập lịch thủ công hoặc nhờ AI gợi ý. Cuối chuyến, cả nhóm có thể kiểm tra phần chi phí mỗi người cần chịu.

Ảnh dưới đây lấy từ ứng dụng chạy trên Cloud với dữ liệu minh họa, không dùng tài khoản thực. [Video 47 giây](../07-showcase/demo.mp4) đi từ tổng quan đến quyết toán. Hướng dẫn dành cho mã c0e7be7.

## 1. Bắt đầu và cập nhật thông tin · UAT-01, 11–13

1. Ở trang giới thiệu, chọn **Bắt đầu ngay**. Điền tên, email có thể nhận thư, mật khẩu và xác nhận mật khẩu.
2. Chọn **Đăng ký và nhận mã**. Nhập sáu số trong email, chọn **Xác thực**. Mã có hiệu lực 10 phút.
3. Sau khi vào được danh sách chuyến, bạn có thể **Đăng xuất** rồi **Đăng nhập** lại bằng email và mật khẩu.
4. Vào **Sở thích**, chọn nội dung bạn thích rồi **Lưu sở thích**. Đây cũng là nơi vào **Sửa hồ sơ** để cập nhật thông tin và **Lưu hồ sơ**.

<img src="./screenshots/AUTH-02-mobile.png" width="260" alt="Biểu mẫu đăng ký trống trên điện thoại">

## 2. Tạo chuyến · UAT-02

1. Ở danh sách chuyến, chọn **＋ Tạo chuyến**.
2. Điền tên, nơi đến, ngày đi, ngày về và số người. Ví dụ nhóm hai người đi Huế từ 15 đến 18 tháng 5.
3. Chọn **Tạo chuyến**. Kiểm tra **Tổng quan** để xác nhận ngày và vai trò. Lần sau mở lại từ danh sách chuyến của bạn.

Lưu ý nhóm tối đa 20 người. Khai số người dự kiến vẫn cần gửi lời mời cho từng thành viên.

![Biểu mẫu tạo chuyến Khám phá Huế](./screenshots/USER-02-desktop.png)

[Xem tổng quan trên máy tính](./screenshots/TRIP-01-desktop.png) · [Trên điện thoại](./screenshots/TRIP-01-mobile.png)

## 3. Lên lịch và xem tuyến · UAT-03 đến 05

1. Người tổ chức mở **Lịch trình**. Để tự ghi lịch, chọn **＋ Thêm hoạt động**, nhập giờ và nội dung rồi **Lưu hoạt động**.
2. Để lấy đề xuất, chọn **✦ Tạo lịch bằng AI**, kiểm tra sở thích, ngân sách và nhịp độ rồi chọn **Tạo gợi ý**.
3. Đọc từng ngày trong bản xem trước. Nếu muốn dùng, chọn **Áp dụng**. Chỉ xác nhận thay lịch cũ sau khi kiểm tra.
4. Chọn ngày cần xem. Ví dụ chọn **Xem bản đồ ngày 1** rồi **Đề xuất tuyến** để tham khảo thứ tự ghé thăm.
5. Khi bản đồ không tải, chọn **Danh sách**. Kiểm tra địa điểm chưa xác minh và thời gian di chuyển thực tế bằng dịch vụ bản đồ trước khi đi.

Lưu ý hạn mức mặc định năm lượt tạo lịch mỗi ngày có thể thay đổi theo cấu hình. Khoảng cách hiển thị là ước tính theo đường thẳng. Chi phí ước tính của hoạt động được tách riêng với khoản đã chi.

![Danh sách hoạt động được sắp theo ngày](./screenshots/TRIP-04-desktop.png)

[Nhập tay](./screenshots/TRIP-05-desktop.png) · [Yêu cầu AI](./screenshots/TRIP-02-desktop.png) · [Tuyến trong ngày](./screenshots/TRIP-06-desktop.png)

## 4. Mời bạn cùng đi · UAT-06

1. Người tổ chức mở **Thành viên** rồi chọn **Tạo link mời**.
2. Chia sẻ riêng liên kết hoặc mã QR với người cần mời. Kiểm tra thời hạn trước khi gửi.
3. Người nhận mở liên kết, đăng nhập nếu cần, kiểm tra tên chuyến và bấm **Tham gia**.
4. Mở lại **Thành viên** để kiểm tra vai trò. Nếu liên kết hết hạn, nhờ người tổ chức tạo lại.

<img src="./screenshots/USER-03-mobile.png" width="260" alt="Màn xác nhận tham gia chuyến Huế trên điện thoại">

[Vị trí tạo lời mời](./screenshots/TRIP-07-desktop.png)

## 5. Giao và nhận việc · UAT-07

1. Trong **Công việc**, chọn **＋ Tạo việc**. Nhập “Thuê xe máy”, chọn Bình và đặt hạn trước ngày đi hai ngày.
2. Chọn **Lưu công việc**. Người nhận kiểm tra tên mình và hạn hoàn thành.
3. Khi bắt đầu, đổi **Cần làm** thành **Đang làm**. Khi xong, chọn **Hoàn thành**. Nhờ bạn cùng chuyến kiểm tra tiến độ trên máy của họ.

Lưu ý khi mất mạng, kiểm tra lại trạng thái sau khi kết nối trở lại. Nếu còn nội dung trong biểu mẫu, chỉ gửi lại sau khi xác nhận việc chưa được tạo.

<img src="./screenshots/TRIP-09-mobile.png" width="260" alt="Bảng việc trên điện thoại sau khi thành viên báo xong">

[Biểu mẫu giao việc](./screenshots/TRIP-10-desktop.png) · [Bảng công việc trên máy tính](./screenshots/TRIP-09-desktop.png)

## 6. Theo dõi quỹ chung · UAT-08 và 09

1. Người tổ chức vào **Ngân sách** → **Đặt hạn mức**. Nhập tổng quỹ và chia bốn hạng mục sao cho đủ 100%, chọn **Lưu hạn mức**.
2. Khi có chi phí thực, vào **Khoản chi** → **Thêm khoản chi**. Ghi mô tả, số tiền, ngày, hạng mục, người trả và người cùng chịu.
3. Chọn **Lưu khoản chi** rồi quay lại **Ngân sách**. Với hạn mức 1.000.000 đồng và một khoản đi chợ 120.000 đồng, quỹ còn 880.000 đồng.

![Tổng hợp hạn mức và số đã chi theo hạng mục](./screenshots/BUD-02-desktop.png)

[Đặt hạn mức](./screenshots/BUD-01-desktop.png) · [Nhập chi phí](./screenshots/BUD-04-desktop.png)

## 7. Chốt khoản cần hoàn · UAT-09 và 10

1. Mở **Ngân sách** → **Quyết toán** → **Tính quyết toán**. Kiểm tra số đã trả và phần phải chịu.
2. Nếu An trả 120.000 đồng cho hai người, mỗi người chịu 60.000 đồng. Bình cần hoàn An 60.000 đồng.
3. Khi muốn nhận bằng QR, người nhận mở **Thông tin nhận tiền của tôi**, điền đúng thông tin rồi chọn **Lưu thông tin nhận tiền**. Người chuyển và người tổ chức có thể xem trong chuyến.
4. Người chuyển chọn **Xem VietQR**. Nếu khoản chi đã thay đổi, tính lại trước khi mở mã mới.

**Kiểm tra tên, số tài khoản và số tiền ở ứng dụng ngân hàng.** TrekMate không tự chuyển tiền. Khi dùng bản thử, dừng trước giao dịch.

![Quyết toán cho hai người trong chuyến demo](./screenshots/BUD-05-desktop.png)

## Vai trò và trợ giúp

Người tổ chức quản lý lịch, lời mời, hạn mức và các việc trong chuyến. Thành viên xem lịch, tạo việc, cập nhật việc trong quyền của mình và ghi chi phí. Quyền quản trị hệ thống được cấp riêng. Trong **Quản trị**, quản trị viên chỉ **Khoá** hoặc **Mở khoá** đúng tài khoản sau khi kiểm tra lý do, xác nhận và xem lại **Nhật ký quản trị**.

Các câu hỏi dưới đây dựa trên hành vi hiện có của ứng dụng. Chưa có phản hồi UAT.

| Tình huống | Cách xử lý |
|---|---|
| Không nhận mã hoặc mã hết hạn | Kiểm tra email và thư rác. Đợi hết đếm ngược, chọn **Gửi lại mã** rồi dùng mã mới nhất. |
| Quên mật khẩu | Chọn **Quên mật khẩu?** trên trang đăng nhập. Kiểm tra hộp thư đã đăng ký. Thông báo chung bảo vệ thông tin tài khoản. |
| Phiên hết hạn hoặc tài khoản bị khóa | Đăng nhập lại khi phiên hết hạn. Nếu bị khóa, liên hệ người quản trị của nhóm. |
| Không vào được chuyến | Kiểm tra tài khoản và lời mời với người tổ chức. Một liên kết đến màn chuyến chưa cấp quyền tham gia. |
| Không tạo được gợi ý | Kiểm tra kết nối và số lượt còn lại. Dùng lịch thủ công trong lúc chờ. |
| Dữ liệu quyết toán cũ | Mở lại khoản chi mới nhất, tính lại quyết toán và bỏ mã cũ. |

Khi cần hỗ trợ, gửi cho người phụ trách bản thử tên màn, thời điểm và bước gặp lỗi. Che email, liên kết mời, số tài khoản, OTP và mật khẩu trước khi gửi ảnh.
