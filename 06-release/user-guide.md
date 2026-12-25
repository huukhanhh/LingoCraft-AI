> **Liên kết ngữ cảnh:** [Release Notes](./release-notes.md) | [Kịch bản UAT](./uat-plan.md) | [Module Guide](../00-ai-harness/release-guide.md) | [Ảnh màn hình](./screenshots/) | [Glossary](../00-ai-harness/glossary.md)

# Hướng dẫn sử dụng TrekMate v1.0.0

**Từ viết tắt trong file:** AI (Artificial Intelligence, trí tuệ nhân tạo), OTP (One-Time Password, mã dùng một lần gửi qua email), QR (mã vuông quét bằng điện thoại), FAQ (câu hỏi thường gặp), UAT (nghiệm thu với người dùng).

## TrekMate là gì

TrekMate là trang web giúp nhóm bạn tự lên kế hoạch chuyến đi trong một chỗ. Cả nhóm cùng xem lịch trình, chia việc chuẩn bị và ghi chi tiêu. Cuối chuyến, TrekMate tính ai cần chuyển cho ai bao nhiêu.

Mở [trekmate-web-chi.vercel.app](https://trekmate-web-chi.vercel.app) trên điện thoại hoặc máy tính. Ảnh dưới đây dùng dữ liệu minh hoạ.

## Bắt đầu

Bạn cần một tài khoản để tạo hoặc tham gia chuyến đi (UAT-01).

1. Ở trang giới thiệu, bấm **Bắt đầu ngay**.
2. Điền tên, email và mật khẩu từ 8 ký tự, rồi bấm **Đăng ký**.
3. Mở email, lấy mã 6 số và nhập vào ô mã.
4. Bấm **Xác thực**.
5. Ở danh sách chuyến, bấm **Chọn sở thích du lịch →**, chọn rồi bấm **Lưu sở thích**. Bước này không bắt buộc, bạn có thể bấm **Bỏ qua**.

Lần sau, mở trang đăng nhập, nhập email và mật khẩu rồi bấm **Đăng nhập**.

Có tài khoản Google thì nhanh hơn: ở trang đăng ký hoặc đăng nhập, bấm **Tiếp tục với Google** và chọn tài khoản. Bạn không cần nhập mã. Nếu email đó đã có tài khoản TrekMate, bạn vào đúng tài khoản cũ.

<img src="./screenshots/AUTH-02-mobile.png" width="260" alt="Màn đăng ký với ô tên, email, mật khẩu và nút Đăng ký"> <img src="./screenshots/AUTH-03-mobile.png" width="260" alt="Màn nhập mã xác minh gồm 6 ô số và nút Xác thực">

Lưu ý: mã có hiệu lực 10 phút và nhập sai tối đa 5 lần. Muốn nhận mã khác, chờ 60 giây rồi bấm **Gửi lại mã**.

Trong một chuyến, các mục **Tổng quan**, **Lịch trình**, **Công việc**, **Thành viên**, **Ngân sách** nằm ở thanh dưới đáy trên điện thoại và ở đầu trang trên máy tính.

## Tạo chuyến đi

Người tạo chuyến là người tổ chức của chuyến đó (UAT-02).

1. Ở danh sách chuyến, bấm **＋ Tạo chuyến**.
2. Điền tên chuyến, điểm đến, ngày đi, ngày về và số người.
3. Bấm **Tạo chuyến**.

<img src="./screenshots/USER-02-mobile.png" width="260" alt="Form tạo chuyến với tên, điểm đến, ngày đi, ngày về, số người"> <img src="./screenshots/TRIP-01-mobile.png" width="260" alt="Màn tổng quan chuyến với các tab và tóm tắt lịch trình, công việc, ngân sách">

Lưu ý: số người từ 1 đến 20. Số này để tính ngân sách; bạn vẫn cần gửi link mời cho từng người.

## Lên lịch trình

### Nhờ AI gợi ý

Dùng khi bạn muốn có sẵn khung lịch để chỉnh lại (UAT-03). Chỉ người tổ chức làm được.

1. Mở tab **Lịch trình**, bấm **✦ Tạo lịch bằng AI**.
2. Chọn sở thích, ngân sách và nhịp độ.
3. Bấm **Tạo gợi ý** và chờ kết quả.
4. Xem từng ngày. Bấm **Áp dụng** nếu muốn dùng, hoặc **Sửa yêu cầu** để thử lại.

<img src="./screenshots/TRIP-02-mobile.png" width="260" alt="Form yêu cầu lịch AI với sở thích, ngân sách và nhịp độ"> <img src="./screenshots/TRIP-03-mobile.png" width="260" alt="Bản xem trước lịch AI theo ngày với nút Áp dụng">

Muốn xem lại lịch đã tạo trước đó, mở **Lịch đã tạo** ở đầu màn này, bấm **Xem** rồi **Áp dụng**. Việc này không tốn lượt, kể cả khi bạn đã hết lượt trong ngày.

Nếu đã có người tạo lịch cho cùng điểm đến và số ngày, mục **Lịch mẫu** hiện ngay trong màn này. Bấm **Xem** để mở, không tốn lượt.

Lịch bạn tạo mà không ghi chú và không nhập ngân sách có thể thành lịch mẫu cho người khác, không kèm tên bạn.

Lưu ý: mỗi người có 5 lượt mỗi ngày, cho chuyến dài tối đa 7 ngày. Lịch trình của chuyến chỉ thay đổi khi bạn bấm **Áp dụng**. Danh sách giữ 10 lịch gần nhất và ẩn các lịch không còn khớp điểm đến, số ngày hoặc số người. Kiểm tra lại giờ mở cửa và giá trước khi đi.

### Tự thêm hoạt động

Dùng khi bạn đã biết mình muốn đi đâu (UAT-04). Chỉ người tổ chức làm được.

1. Mở tab **Lịch trình**, chọn ngày.
2. Bấm **＋ Thêm hoạt động**.
3. Điền tên, địa điểm, giờ và chi phí ước tính.
4. Bấm **Lưu hoạt động**.

Muốn sửa, xoá hoặc đổi thứ tự, bấm nút **⋯** ở góc thẻ hoạt động rồi chọn **Sửa**, **Xoá**, **Đưa lên** hoặc **Đưa xuống**.

<img src="./screenshots/TRIP-04-mobile.png" width="260" alt="Lịch trình một ngày, các hoạt động xếp theo giờ">

### Tìm địa điểm

Dùng khi bạn chưa biết đi đâu, ăn gì. Chỉ người tổ chức làm được, và không tốn lượt AI.

1. Mở tab **Lịch trình**, bấm **Tìm địa điểm**.
2. Chọn ngày muốn thêm, rồi chọn **Tham quan**, **Ăn uống**, **Cà phê** hoặc **Lưu trú**.
3. Đổi **Khu vực** nếu chuyến đi qua nhiều nơi. Gõ tên hoặc tên đường để lọc.
4. Bấm **＋ Thêm**. Hoạt động nằm trong lịch của ngày đó, bạn vào **Sửa** để đặt giờ.

Danh sách chưa có giá và giờ mở cửa, và vài nơi ít tên tuổi có thể ghim lệch chỗ, nên kiểm tra lại trước khi đi.

### Xem bản đồ và thứ tự đi

Vị trí các địa điểm do AI gợi ý hiện dần sau khi tạo lịch, khoảng 1 giây một nơi. Bạn vẫn xem và áp dụng lịch được trong lúc chờ.

Để tìm vị trí, TrekMate gửi tên địa điểm và điểm đến của chuyến tới dịch vụ bản đồ OpenStreetMap, không kèm tên hay email của bạn. Khi sửa tên địa điểm của một hoạt động do AI gợi ý, tên mới cũng được gửi đi, nên đừng ghi địa chỉ nhà riêng ở đó.

Dùng để biết các điểm trong ngày nằm ở đâu và đi theo thứ tự nào cho gần (UAT-05).

1. Trong tab **Lịch trình**, bấm **Xem bản đồ ngày 1** (số đổi theo ngày bạn đang chọn).
2. Người tổ chức bấm **Đề xuất tuyến** để xem thứ tự ngắn hơn.
3. Bấm **Áp dụng** nếu đồng ý, rồi kiểm tra lại giờ các hoạt động.

<img src="./screenshots/TRIP-06-mobile.png" width="260" alt="Màn bản đồ một ngày kèm danh sách địa điểm">

Lưu ý: cần ít nhất 3 địa điểm đã xác minh. Quãng đường tính theo đường thẳng, không phải đường đi thực tế.

## Mời bạn cùng đi

Người tổ chức gửi một link hoặc mã QR cho cả nhóm (UAT-06).

1. Mở tab **Thành viên**, bấm **Tạo link mời**.
2. Bấm **Sao chép** rồi gửi link, hoặc cho bạn quét mã QR.
3. Người được mời mở link, đăng nhập, kiểm tra tên chuyến và bấm **Tham gia**.

<img src="./screenshots/TRIP-07-mobile.png" width="260" alt="Tab Thành viên với link mời, mã QR và danh sách thành viên"> <img src="./screenshots/USER-03-mobile.png" width="260" alt="Màn lời mời hiện tên chuyến và nút Tham gia">

Lưu ý: link có hiệu lực 7 ngày, chuyến có tối đa 20 thành viên. Gửi nhầm người thì bấm **Thu hồi**.

### Cho người ngoài xem lịch trình

Muốn gia đình hay bạn bè biết nhóm đi đâu mà không cần tham gia, dùng link chỉ để xem.

1. Mở tab **Thành viên**, tìm mục **Link chỉ để xem** và bấm **Tạo link chia sẻ**.
2. Bấm **Sao chép link** rồi gửi đi. Người nhận mở được ngay, không cần tài khoản.

Người có link thấy tên chuyến, ngày đi và lịch trình, không thấy thành viên, công việc hay chi phí. Link không tự hết hạn; muốn dừng thì bấm **Tắt link**.

## Chia việc

Mọi thành viên đều tạo được việc, và thấy thay đổi của nhau ngay khi đang mở trang (UAT-07).

1. Mở tab **Công việc**, bấm **＋ Tạo việc**.
2. Điền tên việc, chọn người phụ trách và hạn.
3. Bấm **Lưu công việc**.
4. Khi làm, đổi trạng thái từ **Cần làm** sang **Đang làm**, xong thì chọn **Hoàn thành**.

<img src="./screenshots/TRIP-09-mobile.png" width="260" alt="Danh sách công việc với người phụ trách, hạn và trạng thái">

Muốn sửa hoặc xoá việc, bấm nút **⋯** ở góc thẻ. Việc quá hạn mà chưa xong có chữ **Quá hạn** màu đỏ.

Lưu ý: việc có nhãn "Chưa lưu" là do mất mạng. Có mạng lại thì kiểm tra và lưu lại.

## Theo dõi ngân sách

### Đặt hạn mức

Người tổ chức đặt tổng tiền cho cả chuyến (UAT-08).

1. Mở tab **Ngân sách**, bấm **Đặt hạn mức**.
2. Nhập tổng tiền. TrekMate chia sẵn 30%, 30%, 25%, 15% cho bốn hạng mục; bạn sửa được, miễn tổng đủ 100%.
3. Bấm **Lưu hạn mức**.

<img src="./screenshots/BUD-01-mobile.png" width="260" alt="Form đặt tổng hạn mức và tỷ lệ bốn hạng mục"> <img src="./screenshots/BUD-02-mobile.png" width="260" alt="Ngân sách theo hạng mục với số đã chi và số còn lại">

Lưu ý: hạng mục chuyển vàng khi đã chi từ 80% và chuyển đỏ khi quá 90%.

### Ghi khoản chi

Ghi ngay khi ai đó trả tiền cho nhóm (UAT-09). Mọi thành viên đều làm được.

1. Trong tab **Ngân sách**, mở **Khoản chi** rồi bấm **Thêm khoản chi**.
2. Điền số tiền, nội dung, ngày và hạng mục.
3. Chọn người trả và những người cùng chịu.
4. Bấm **Lưu khoản chi**.

Sửa hoặc xoá bằng nút **⋯** ở cuối dòng.

<img src="./screenshots/BUD-04-mobile.png" width="260" alt="Form thêm khoản chi với người trả và người cùng chịu">

## Quyết toán

TrekMate cộng các khoản chi và tính ai chuyển cho ai (UAT-09, UAT-10).

1. Trong tab **Ngân sách**, mở **Quyết toán** rồi bấm **Tính quyết toán**.
2. Người nhận tiền mở **Thông tin nhận tiền của tôi**, điền ngân hàng và bấm **Lưu thông tin nhận tiền**.
3. Người chuyển bấm **Xem VietQR** và quét bằng ứng dụng ngân hàng.
4. Kiểm tra tên người nhận và số tiền trong ứng dụng ngân hàng trước khi chuyển.

<img src="./screenshots/BUD-05-mobile.png" width="260" alt="Kết quả quyết toán với các khoản cần chuyển"> <img src="./screenshots/BUD-06-mobile.png" width="260" alt="Mã VietQR với tên người nhận và số tiền">

Lưu ý: TrekMate không chuyển tiền và không biết bạn đã chuyển hay chưa. Sửa khoản chi thì phải tính lại.

## Sửa hồ sơ

Đổi tên, số điện thoại hoặc ảnh đại diện mà cả nhóm nhìn thấy (UAT-11).

1. Bấm **Sở thích** ở đầu trang, rồi bấm **Sửa hồ sơ**.
2. Sửa thông tin hoặc bấm **Chọn ảnh đại diện**.
3. Bấm **Lưu hồ sơ**.

Lưu ý: ảnh JPG, PNG hoặc WebP, tối đa 2 MB. Email không đổi được.

## Vai trò trong chuyến

| Việc | Người tổ chức | Thành viên |
|---|---|---|
| Xem lịch trình, công việc, ngân sách, thành viên | Có | Có |
| Tạo, sửa lịch trình; áp dụng lịch AI | Có | Không |
| Tạo, thu hồi link mời | Có | Không |
| Đặt hạn mức | Có | Không |
| Tạo công việc | Có | Có |
| Sửa công việc | Mọi việc | Việc mình tạo hoặc được giao |
| Xoá công việc | Mọi việc | Việc mình tạo |
| Ghi khoản chi | Có | Có |
| Sửa, xoá khoản chi | Mọi khoản | Khoản mình ghi |

Quản trị viên hệ thống thấy thêm mục **Quản trị** để khoá, mở khoá tài khoản. Vai trò này không cho phép xem chuyến đi của người khác.

## Câu hỏi thường gặp

Chưa có câu hỏi từ người dùng; nhóm sẽ bổ sung sau UAT.

| Câu hỏi | Trả lời |
|---|---|
| Tôi không nhận được mã? | Xem thư mục thư rác. Sau 60 giây, bấm **Gửi lại mã** và dùng mã mới nhất. |
| Tôi quên mật khẩu? | Ở trang đăng nhập, bấm **Quên mật khẩu?** và làm theo email. |
| Tôi hết lượt tạo lịch AI? | Lượt mới có từ 0 giờ hôm sau. Trong lúc chờ, tự thêm hoạt động. |
| Có link chỉ để xem, không cần tham gia? | Có. Người tổ chức tạo ở mục **Thành viên**, phần **Link chỉ để xem**. |
| Bấm **Tiếp tục với Google** mà không thấy gì? | Cho phép trình duyệt mở cửa sổ bật lên rồi bấm lại. Nếu đang mở link trong Zalo hay Facebook, hãy mở bằng Chrome hoặc Safari. |

## Khi gặp lỗi

| Bạn thấy | Làm gì |
|---|---|
| "Dịch vụ AI chưa sẵn sàng. Bạn có thể tự thêm hoạt động." | Tự thêm hoạt động, thử AI lại sau. Lần này không tính lượt. |
| "Tạo lịch quá thời gian. Vui lòng thử lại." | Thử lại. Lần này có tính lượt. |
| "Bản đồ tạm thời không khả dụng." | Xem danh sách địa điểm; trên điện thoại, bấm **Danh sách**. |
| Lời mời đã hết hạn hoặc đã bị thu hồi | Xin người tổ chức link mới. |
| "Chuyến đi đã đủ 20 thành viên." | Báo người tổ chức; chuyến không nhận thêm được. |
| "Cần tính lại quyết toán." | Khoản chi đã đổi. Mở **Quyết toán** và bấm **Tính quyết toán**. |
| "Mất kết nối mạng. Dữ liệu đang nhập vẫn được giữ lại." | Đừng đóng trang. Có mạng lại thì bấm lưu lần nữa. |
| Tài khoản đã bị khoá | [TBD: kênh hỗ trợ, chờ PO chọn] |

Khi báo lỗi cho nhóm, ghi tên màn hình, giờ gặp lỗi và việc bạn đang làm. Che email, link mời, số tài khoản và mã OTP trong ảnh chụp.
