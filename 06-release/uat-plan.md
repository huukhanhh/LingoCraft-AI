> **Liên kết ngữ cảnh:** [Quy tắc UAT](../00-ai-harness/release-uat.md) · [Hành trình](../01-discovery/07-user-journey-map.md) · [AC](../03-requirements/user-stories/) · [Kết quả](./uat-result.md) · [Phiếu nhập](../07-showcase/phieu-nhom.xlsx)

# Kế hoạch nghiệm thu với người dùng

**Từ viết tắt trong file:** UAT (nghiệm thu người dùng), AC (tiêu chí chấp nhận), P1 (sinh viên), P2 (người đi làm), CSAT (mức hài lòng). Xem [thuật ngữ](../00-ai-harness/glossary.md).

**Đề xuất, chưa tổ chức.** Dự kiến kiểm ứng viên v1.0.0. Gợi ý mời 10 người, cân bằng [P1](../01-discovery/personas/persona-01-student.md) và [P2](../01-discovery/personas/persona-02-working-pro.md), ghép thành năm cặp. PO chốt mẫu, lịch và ngưỡng trước buổi thử. Dành 45–60 phút mỗi cặp. Các ca 14–15 dành riêng cho người có quyền trên môi trường thử.

## 1. Người tham gia

Sau khi xin phép, cấp mã UAT-P1, UAT-P2… theo thứ tự tham gia, ghi riêng persona, vai trò và loại thiết bị tại trang CSAT. Một người một mã trong mỗi vòng. Không lưu thông tin liên hệ, mật khẩu, mã xác minh hay tài khoản ngân hàng. Có thể dừng bất kỳ lúc nào.

## 2. Môi trường

Hiện nhóm chỉ có bản [Production](https://trekmate-web-chi.vercel.app), chưa có Preview tách dữ liệu. Tech Lead chọn: dựng Preview với Firebase riêng, hoặc thử trên Production bằng tài khoản và chuyến riêng cho UAT rồi dọn sau buổi thử. Ghi URL và commit đã chọn ở [sổ phát hành](./README.md). Dùng hai thiết bị, ưu tiên điện thoại và máy tính. Cấp hai hộp thư thử cho ca đăng ký và hai tài khoản dự phòng đã xác minh. Tách chuyến trống, chuyến đã có lịch, nhóm bốn người, dữ liệu chi phí và tài khoản kiểm quản trị. Đặt lại dữ liệu giữa các lượt. Không cho người thử xem hướng dẫn trước khi thực hiện.

### Chuẩn bị trước buổi thử

| Xong | Việc | Dùng cho |
|---|---|---|
| ☐ | Mở [`/api/v1/health`](https://trekmate-eight.vercel.app/api/v1/health) thấy `ok`, ghi commit đang chạy | Mọi ca |
| ☐ | Hai hộp thư thử nhận được thư, chưa đăng ký TrekMate | UAT-01, 12 |
| ☐ | Hai tài khoản dự phòng đã xác minh, còn đủ 5 lượt AI trong ngày | UAT-03 |
| ☐ | Một chuyến có lịch AI, thêm tay một hoạt động để có điểm thiếu vị trí | UAT-05 |
| ☐ | Một chuyến bốn thành viên, chưa có khoản chi | UAT-08, 09, 10 |
| ☐ | Thông tin nhận tiền của Tester để vai An nhập, không dùng tài khoản ngân hàng của người thử | UAT-10 |
| ☐ | Tài khoản Admin ([cách đặt](../05-development/deploy-vercel.md#đặt-admin-đầu-tiên)) và một tài khoản phụ để khoá | UAT-14 |
| ☐ | Một bản sao của [phiếu nhập](../07-showcase/phieu-nhom.xlsx) cho vòng này | Ghi kết quả |

## 3. Kịch bản

UAT-03 chạy được với khoá Gemini hiện có. UAT-05 dùng bản đồ OpenStreetMap, không cần khoá; tạo lịch và chờ hết chữ "Đang tìm vị trí" trước buổi thử. UAT-12 và UAT-13 thuộc story "Sau MVP" nên không tính vào điều kiện phát hành.

Chỉ đọc bối cảnh và nhiệm vụ cho người tham gia. Giao mọi ca Must cho cả hai người, đổi vai ở ca 06–07. Kịch bản thực hành có thể dùng dữ liệu tương đương. Nếu kiểm AC chính thức, dùng đúng bộ dữ liệu tại trang **Ma trận AC**. Mỗi US có ít nhất một AC tham chiếu.

| Mã | Mức | Bối cảnh | Nhiệm vụ | AC | Kết quả mong đợi |
|---|---|---|---|---|---|
| UAT-01 | Must | P1 và P2 mới biết TrekMate | Tạo tài khoản, xác minh email rồi đăng nhập lại để tìm chuyến của mình. | US-AUTH-02-AC01, US-AUTH-03-AC01, US-AUTH-01-AC01 | Tài khoản hoạt động, vào được danh sách cá nhân. |
| UAT-02 | Must | P1 chuẩn bị đi bốn ngày | Tổ chức chuyến Hà Nội cho bốn người, tìm lại chuyến và cho biết ai đang tổ chức. | US-TRIP-02-AC01, US-TRIP-01-AC01, US-TRIP-03-AC01 | Chuyến được lưu, thấy đúng lịch và vai trò. Kiểm thêm danh sách có ba chuyến và tổng quan đã có việc. |
| UAT-03 | Must | P2 muốn tiết kiệm thời gian | Lập lịch bốn ngày theo sở thích ẩm thực với 3,5 triệu đồng mỗi người. Yêu cầu lại cùng dữ liệu. | US-PLAN-01-AC01, US-SETUP-03-AC03 | Có bản xem trước. Lần lặp trong 24 giờ không mất lượt. Người dùng chủ động áp dụng. |
| UAT-04 | Must | P1 muốn thay giờ | Trong ngày thứ hai, bổ sung một hoạt động rồi quay lại kiểm tra các mốc giờ. | US-PLAN-02-AC01 | Chỉ thấy hoạt động ngày được chọn, theo thứ tự giờ. |
| UAT-05 | Should | P2 cân nhắc di chuyển | Với năm hoạt động, một điểm thiếu tọa độ, hãy xác định nơi có thể xem trên bản đồ và cân nhắc đổi thứ tự. | US-PLAN-03-AC01, US-PLAN-03-AC04 | Bốn điểm đã xác minh hiện đúng thứ tự. Không vẽ điểm còn thiếu. |
| UAT-06 | Must | P1 làm việc theo cặp | Mời bạn vào chuyến, để bạn tham gia rồi kiểm tra danh sách và vai trò. Đổi vai với dữ liệu mới. | US-COLLAB-01-AC01, US-COLLAB-02-AC01 | Lời mời đưa tới đúng chuyến. Đủ bốn người sau khi tham gia, có vai trò và thông tin mời. |
| UAT-07 | Must | P1 và P2 mở hai thiết bị | Nhờ bạn thuê xe máy trước ngày đi hai ngày. Để bạn báo xong rồi tự xác nhận tiến độ. | US-COLLAB-04-AC01, US-COLLAB-03-AC02 | Đúng hạn, người phụ trách và trạng thái. Phiên kia đổi trong tối đa 5 giây. |
| UAT-08 | Should | P1 giữ quỹ | Chia hạn mức 14 triệu đồng và xác định còn bao nhiêu khi nhóm đã chi 7 triệu. | US-BUDGET-01-AC01, US-BUDGET-02-AC01 | Tổng phân bổ khớp, còn 7 triệu đồng. |
| UAT-09 | Should | P2 ứng tiền | Trên chuyến riêng, ghi An trả 1,2 triệu tiền ở và Bình trả 400 nghìn, chia đều bốn người. Chốt khoản cần hoàn. | US-BUDGET-03-AC01, US-BUDGET-04-AC01 | Mỗi người chịu 400 nghìn. Hai người còn lại hoàn An mỗi người 400 nghìn. |
| UAT-10 | Should | P2 cần hoàn tiền | Tiếp nối UAT-09 trên hai thiết bị: An nhập thông tin nhận tiền, Chi mở VietQR của khoản cần hoàn và quét bằng ứng dụng ngân hàng. Dừng trước giao dịch. | US-BUDGET-05-AC01 | Đúng người nhận, đúng 400 nghìn đồng. Không chuyển tiền. |
| UAT-11 | Should | P2 lập kế hoạch thường xuyên | Đổi tên, lưu sở thích rồi mở lại tài khoản. | US-AUTH-06-AC01, US-AUTH-07-AC01 | Thông tin được lưu và dùng lại được. |
| UAT-12 | Tuỳ chọn | P1 quên mật khẩu | Yêu cầu lấy lại mật khẩu bằng hộp thư thử. | US-AUTH-04-AC01 | Thông báo chung, không tiết lộ email đã đăng ký hay chưa. |
| UAT-13 | Tuỳ chọn | Khách mới đến từ một đường dẫn cũ | Tìm cách bắt đầu từ trang giới thiệu, sau đó quay về nơi an toàn từ đường dẫn sai. | US-TRIP-04-AC01, US-SYSTEM-01-AC01 | Đi đến trang phù hợp trạng thái đăng nhập và thoát được trang 404. |
| UAT-14 | Should | Quản trị viên và tài khoản phụ | Để tài khoản thử đăng nhập sẵn trên máy thứ hai. Tạm khóa tài khoản đó với lý do, thử tiếp tục dùng trên máy thứ hai, kiểm tra nhật ký rồi mở khóa. | US-ADMIN-01-AC01, US-ADMIN-02-AC01, US-AUTH-05-AC01 | Thấy lý do và thời điểm trong nhật ký. Tài khoản bị chặn, sau mở khóa đăng nhập lại được. |
| UAT-15 | Should | Đại diện vận hành trên bản thử | Xác nhận trang chủ và dịch vụ hoạt động, kiểm tra phản hồi khi chưa có phiên và đối chiếu log lịch thử. | US-SETUP-01-AC01, US-SETUP-02-AC01, US-SETUP-03-AC01 | Trang và API hoạt động. Yêu cầu riêng trả 401, log có thời gian và kết quả, không có dữ liệu nhạy cảm. |

## 4. Tiêu chí chấp nhận

- Đề xuất mỗi ca Must có ít nhất 80% người được giao hoàn thành độc lập, không phát sinh lỗi Critical hoặc High. Ghi nhận người dự trước khi chạy. Chỉ tính khi đã có kết quả cho toàn bộ người được giao. Người bỏ qua do lỗi hệ thống ghi Không đạt kèm DEF. Trường hợp rút đồng thuận loại khỏi mẫu và ghi lại thay đổi số lượng.
- Kết quả có hỗ trợ được thống kê riêng. Đo giây từ lúc giao nhiệm vụ tới khi hoàn tất hoặc dừng, ghi lại gợi ý. Mọi lỗi chuyển [nhật ký](./defect-log.md). Yêu cầu mới chuyển backlog.
- CSAT mục tiêu ≥85% theo NFR-05. Báo riêng mức hài lòng, chỉ dùng làm điều kiện phát hành khi PO xác nhận. PO quyết định kết quả cuối cùng.

## 5. Phiếu cuối buổi

1. Bạn hài lòng với TrekMate ở mức nào, từ 1 rất không hài lòng đến 5 rất hài lòng?
2. Điều gì hữu ích nhất trong chuyến của bạn?
3. Việc gì khó thực hiện nhất và vì sao?
4. Bạn có dùng TrekMate cho chuyến thật không? Vì sao?

## 6. Lịch và trách nhiệm

Ngày thử: [TBD: PO chốt]. Tester chuẩn bị dữ liệu, xin phép và đọc nhiệm vụ. Người ghi chép nhập kết quả từng người, không gợi ý trước. Dành 5 phút giới thiệu, 30–45 phút thực hành, 10 phút phản hồi. Developer kiểm lại lỗi, PO xét kết quả. Dùng một bản phiếu riêng cho mỗi vòng và lưu nội bộ.
