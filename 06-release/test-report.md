> **Liên kết ngữ cảnh:** [Ca và dữ liệu kiểm thử](../05-development/test-cases.md) · [Ma trận AC](../07-showcase/phieu-nhom.xlsx) · [Lỗi](./defect-log.md) · [Kế hoạch UAT](./uat-plan.md) · [Tiêu chí phát hành](../00-ai-harness/release-skill.md)

# Báo cáo thực thi kiểm thử TrekMate · 24/12/2026

**Từ viết tắt trong file:** AC (tiêu chí chấp nhận), TC (ca kiểm thử), US (câu chuyện người dùng), NFR (yêu cầu phi chức năng), DoD (điều kiện hoàn tất). Xem [thuật ngữ](../00-ai-harness/glossary.md).

**Chưa đủ điều kiện phát hành.** Ứng viên v1.0.0, chưa gắn thẻ. 167/167 bài tự động đạt trong lần chạy tuần tự, còn thiếu kiểm thử bản triển khai, nghiệm thu với người dùng và xác nhận hoàn tất của nhóm. DEF-04 còn mở.

## 1. Phạm vi

[Trạng thái phát triển](../05-development/README.md) ghi 9 US ở Sprint 1, 8 ở Sprint 2. Đã xem thêm các phần tích hợp tại [PR #13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) gồm tài khoản, quản trị, bản đồ, cộng tác, ngân sách và trang giới thiệu. Ma trận liệt kê đủ 29 US kể cả 2 US dự kiến sau MVP. Chỉ SETUP-02, AUTH-01, AUTH-02, AUTH-03 đang ghi Done trọn vẹn. Các US còn lại cần đối chiếu DoD và PO chốt phạm vi. Chưa kiểm thư thật, dịch vụ trả phí, thanh toán thực, tải đồng thời trên Vercel hoặc đủ mọi biến thể của 140 AC.

## 2. Môi trường và cách chạy

- Vai trò kiểm tra kỹ thuật theo quy trình Tester. Cloud Linux, Node 22, Chromium giả lập chiều rộng 360, 390, 1280 px, hai phiên độc lập. Web `http://127.0.0.1:5173` trong phiên kiểm thử, Firebase Auth và Firestore Emulator. SMTP, Gemini API, Places và Maps dùng dữ liệu thử hoặc trạng thái thiếu khóa.
- Mã ứng dụng [c0e7be7](https://github.com/huukhanhh/LingoCraft-AI/tree/c0e7be7) có cùng cây mã `5468099e` với f118282 đã kiểm trước khi gộp. [Dev Setup](../05-development/dev-setup.md) và [cấu hình CI](../.github/workflows/ci.yml) mô tả môi trường. Preview và Production chưa có URL xác minh.
- Chạy `npm run test --workspaces --if-present -- --maxWorkers=1` rồi `npm run test:emulator -w @trekmate/api` với hai Emulator đã sẵn sàng. Lần song song có ca quá thời gian. Lần tuần tự giữ nguyên ngưỡng. Không cộng lần chạy lại vào tổng.

## 3. Kết quả tự động

| Gói | Số bài | Đạt | Lỗi |
|---|---:|---:|---:|
| [Shared](../packages/shared/test/) | 14 | 14 | 0 |
| [API](../apps/api/test/) | 79 | 79 | 0 |
| [Web](../apps/web/test/) | 45 | 45 | 0 |
| [Firebase Emulator](../apps/api/test/emulator/) | 29 | 29 | 0 |
| **Tổng** | **167** | **167** | **0** |

Nguồn [nhật ký §3](../05-development/test-cases.md) và [CI trên main](https://github.com/huukhanhh/LingoCraft-AI/actions/runs/51515715932). Hai tác vụ CI đều thành công. Số bài lấy từ lần chạy trên Cloud.

## 4. Độ phủ tiêu chí

| US | Số AC | AC có mã TC dẫn trực tiếp trong hồ sơ cũ | AC có ca kiểm tay đề xuất | AC đạt trên Preview |
|---|---:|---:|---:|---:|
| US-SETUP-01 | 3 | 3 | 3 | — |
| US-SETUP-02 | 4 | 4 | 4 | — |
| US-SETUP-03 | 3 | 0 | 3 | — |
| US-AUTH-01 | 4 | 4 | 4 | — |
| US-AUTH-02 | 4 | 4 | 4 | — |
| US-AUTH-03 | 5 | 5 | 5 | — |
| US-AUTH-04 | 2 | 2 | 2 | — |
| US-AUTH-05 | 3 | 0 | 3 | — |
| US-AUTH-06 | 5 | 5 | 5 | — |
| US-AUTH-07 | 3 | 0 | 3 | — |
| US-ADMIN-01 | 6 | 6 | 6 | — |
| US-ADMIN-02 | 3 | 1 | 3 | — |
| US-SYSTEM-01 | 4 | 4 | 4 | — |
| US-TRIP-01 | 4 | 0 | 4 | — |
| US-TRIP-02 | 5 | 0 | 5 | — |
| US-TRIP-03 | 4 | 0 | 4 | — |
| US-TRIP-04 | 1 | 0 | 1 | — |
| US-PLAN-01 | 8 | 0 | 8 | — |
| US-PLAN-02 | 8 | 0 | 8 | — |
| US-PLAN-03 | 9 | 0 | 9 | — |
| US-COLLAB-01 | 8 | 0 | 8 | — |
| US-COLLAB-02 | 2 | 0 | 2 | — |
| US-COLLAB-03 | 6 | 1 | 6 | — |
| US-COLLAB-04 | 6 | 0 | 6 | — |
| US-BUDGET-01 | 6 | 0 | 6 | — |
| US-BUDGET-02 | 6 | 0 | 6 | — |
| US-BUDGET-03 | 7 | 0 | 7 | — |
| US-BUDGET-04 | 5 | 0 | 5 | — |
| US-BUDGET-05 | 6 | 1 | 6 | — |
| **Tổng** | **140** | **40** | **140** | **—** |

Đếm AC duy nhất được nêu rõ trong cột truy vết, kể cả dải mã trong cùng US. Tỷ lệ tham chiếu trực tiếp 40/140 = 28,6%. Ca chỉ ghi US có thể bao phủ nhiều AC khác. [Ma trận AC](../07-showcase/phieu-nhom.xlsx) giữ nguyên từng điều kiện, thao tác và kỳ vọng theo [nguồn](../03-requirements/user-stories/). Mã TC-R là kế hoạch kiểm lại. Chưa tính tỷ lệ AC đạt trên Preview vì chưa có phiên chạy. Khi kiểm, chỉ tính AC có đủ bằng chứng cho toàn bộ điều kiện trong phạm vi chốt.

## 5. Thử theo hành trình

Bảng theo [năm luồng thiết kế](../02-design-system/prototype-screens.md). Đạt trong bảng chỉ áp dụng cho bước đã thử trên Cloud. Bộ ảnh ghép từ các lượt thử với dữ liệu demo, không khẳng định mọi bước đã chạy trên cả hai kích thước.

| Luồng | Các bước và kết quả quan sát | Bằng chứng | Còn kiểm |
|---|---|---|---|
| FLOW-01 | Mật khẩu lặp sai bị chặn. OTP sai bị từ chối. OTP đúng mở tài khoản. Đăng nhập lại và lưu sở thích được. | [Đăng ký](./screenshots/AUTH-02-mobile.png), TC-AUTH-02/03/07 | Hộp thư thật, DEF-02 |
| FLOW-02 | Ngày đảo bị chặn. Tạo chuyến Huế, lưu Đi bộ lúc 09:00, xem trước và thay lịch được. Thiếu Maps vẫn có danh sách. Tuyến mẫu giữ 6,3 km. | [Lịch](./screenshots/TRIP-04-desktop.png), [tuyến](./screenshots/TRIP-06-desktop.png) | Dữ liệu thật, DEF-03 và DEF-04 |
| FLOW-03 | Thành viên vào đúng chuyến. Người ngoài bị từ chối. Giao Thuê xe máy, bên kia chuyển xong, cửa sổ đầu đổi sau 1,15 giây. Biểu mẫu giữ Đặt vé khi mất mạng. | [Việc trên điện thoại](./screenshots/TRIP-09-mobile.png), TC-COLLAB | Kiểm trên hai thiết bị độc lập qua Internet |
| FLOW-04 | Đặt 1.000.000 đồng, An chi 120.000 đồng cho hai người. Còn 880.000 đồng, Bình hoàn An 60.000 đồng. Ca riêng tạo QR thử và chặn dữ liệu cũ. | [Quyết toán](./screenshots/BUD-05-desktop.png), TC-BUDGET-01…05 | Kiểm thông tin hiển thị với dữ liệu thử được phép, dừng trước giao dịch |
| FLOW-05 | Khóa tài khoản thử, kiểm lý do, nhật ký, cảnh báo lỗi thư rồi mở khóa và đăng nhập lại được. | [Kiểm thử quản trị](../apps/web/test/admin.test.tsx), TC-RULES-07/08 | Phân quyền và thông báo trên bản triển khai |

Hồi quy riêng DEF-01 và DEF-02 bằng bộ dựng Express trên Cloud cho đúng điểm khởi động, health 200 và đăng ký sai 400. Chưa xác nhận URL Vercel. [Video minh họa](../07-showcase/demo.mp4) chỉ quay các màn sau khi đăng nhập.

## 6. Yêu cầu phi chức năng

Ngưỡng và cách đo từ [PRD §6](../03-requirements/prd.md). Trạng thái xét trên môi trường nghiệm thu, trừ lỗi thấy rõ khi đọc mã.

| Mã | Nhóm | Ngưỡng | Cách đo | Quan sát và giới hạn | Kết luận |
|---|---|---|---|---|---|
| NFR-01 | Hiệu năng | 95% yêu cầu tạo lịch trình AI (chuyến ≤ 5 ngày) trả kết quả hoặc lỗi trong < 30 giây. Quá 30 giây thì dừng và báo lỗi | log thời gian xử lý phía server theo `AiPlanRequest` | Có ca mô phỏng quá giờ. Cần thời gian của từng yêu cầu thật và số mẫu. | Chưa đo |
| NFR-02 | Độ sẵn sàng | Uptime ≥ 99,5% trong thời gian nghiệm thu | dịch vụ giám sát uptime gọi trang chủ và API mỗi 5 phút | Health trả 200 khi chạy cục bộ. Cần chuỗi kiểm tra web và API trên bản triển khai. | Chưa đo |
| NFR-03 | Độ tin cậy AI | 100% marker trên bản đồ có toạ độ lấy từ Google Places/Geocoding, không lấy toạ độ do AI tự sinh | kiểm thử với bộ 10 chuyến mẫu: đếm marker không có nguồn Places | T1–T8 dùng dữ liệu mẫu. Thiếu bộ 10 chuyến dùng Places thật. | Chưa đo |
| NFR-04 | Độ chính xác dự toán | Chênh lệch giữa tổng chi phí ước tính và tổng thực chi ≤ 10% trên chuyến thử nghiệm | so sánh trên các chuyến thử có ghi đủ chi phí | Còn thiếu các cặp dự toán trước chuyến và thực chi sau chuyến. | Chưa đo |
| NFR-05 | Hài lòng | CSAT ≥ 85% trong đợt thử nghiệm | khảo sát sau phiên dùng thử | Chưa có phiếu hợp lệ. Xem [UAT](../06-release/uat-result.md). | Chưa đo |
| NFR-06 | Chi phí | Tổng chi API và hạ tầng ≤ 1.800.000 VNĐ. Mỗi người tối đa 5 lần tạo lịch AI mỗi ngày (A-14). Dùng lại kết quả khi đầu vào trùng | log lượt gọi AI/Maps theo ngày, cảnh báo khi đạt 80% ngân sách | Có test giới hạn và cache với hạn mức thử một lượt. Chưa có hóa đơn. | Chưa đo |
| NFR-07 | Bảo mật | Khoá Gemini, Google Maps phía server và mọi secret chỉ nằm ở server Node/Express. Mọi API dữ liệu chuyến kiểm tra phiên và tư cách thành viên | rà mã client và bundle; test API với tài khoản không thuộc chuyến (AS-05) | Bộ dựng Cloud kiểm tra tên biến, không so giá trị khóa thật. 34 tuyến riêng trả 401, người ngoài chuyến nhận 403. Cần lặp trên Production. | Chưa đo |
| NFR-08 | Bảo mật | Vai trò Admin và trạng thái khoá kiểm tra phía server. Tài khoản bị khoá bị từ chối ở mọi API ngay sau khi khoá | test API với phiên cũ của tài khoản vừa khoá | Emulator từ chối tài khoản bị khóa, kể cả đọc bằng claim cũ. Cần xác nhận môi trường đích. | Chưa đo |
| NFR-09 | Đồng bộ | Thay đổi task hiển thị cho thành viên khác đang mở chuyến trong ≤ 5 giây | test hai trình duyệt | Ba mẫu nội bộ 0,69 / 1,52 / 1,15 giây đều trong ngưỡng. Chưa có số trên Preview. | Chưa đo |
| NFR-10 | Tương thích | Mọi màn `P0` dùng được ở chiều rộng 360px và zoom 200% trên Chrome, Edge, Safari bản mới nhất | test UI-21 | Đã xem một số màn Chromium 360, 390 và 1280 px. Còn thiếu ma trận P0, Edge, Safari và zoom 200%. | Chưa đo |
| NFR-11 | Truy cập | Tương phản chữ đạt WCAG AA. Mọi dialog dùng được bằng bàn phím. Biểu đồ có bảng số tương đương | test UI-22, công cụ kiểm tra tương phản | Chưa kiểm đủ tương phản, bàn phím và nội dung thay thế trên mọi màn. | Chưa đo |
| NFR-12 | Quan sát | Ghi log mỗi lần gọi AI, Maps (thời gian, kết quả, lỗi) và mỗi thao tác Admin. Log không chứa mật khẩu, OTP, token | rà log mẫu | [DEF-04](../06-release/defect-log.md) thiếu log riêng của từng lần gọi Places. | Không đạt |

## 7. Lỗi

[Nhật ký lỗi](./defect-log.md) gồm 1 Critical đã sửa chờ kiểm lại trên URL, 1 High đã xác minh trong bộ dựng, 2 Medium gồm 1 đã xác minh và 1 đang mở, 0 Low. Chưa có đợt tìm lỗi của người dùng.

## 8. Đề xuất

Kiểm lại DEF-01 trên Preview đã tách dữ liệu, kiểm từng AC và NFR, xử lý DEF-04 hoặc công bố giới hạn được PO chấp nhận. Chạy UAT sau khi bản thử ổn định. Theo [checklist triển khai](./deploy-checklist.md), chỉ kết thúc phát hành khi kiểm xong quyền và khóa bí mật trên Production.
