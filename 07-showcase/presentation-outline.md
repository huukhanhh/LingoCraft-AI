> **Liên kết ngữ cảnh:** [Slide chỉnh sửa được](./TrekMate.pptx) · [Video dự phòng](./demo.mp4) · [Kịch bản demo](./sdlc-index.md) · [Đánh giá giá trị](./value-evaluation.md) · [Tổng kết](./retrospective.md)

# Dàn ý thuyết trình TrekMate

**Từ viết tắt trong file:** PO (người phụ trách sản phẩm), UAT (nghiệm thu người dùng), AI (trí tuệ nhân tạo), CI (tích hợp liên tục).

**Bản tập 15 phút theo [gợi ý của skill](../00-ai-harness/showcase-pitch.md).** Chưa có thời lượng chính thức hoặc biên bản tập có bấm giờ. Slide có ghi chú người nói. Vai trò dưới đây là đề xuất để nhóm tự phân công theo thành viên thực tế.

## 1. Kịch bản nói

| Mốc | Slide | Vai trò | Gợi ý lời nói và thao tác |
|---|---|---|---|
| 0:00–1:30 | 1–2 | PO | Một nhóm bốn sinh viên chuẩn bị chuyến đi bốn ngày. Lịch mới nhất nằm ở đâu, ai sẽ thuê xe và cuối chuyến mỗi người còn nợ bao nhiêu? Đây là một tình huống trong hồ sơ, chưa có khảo sát về tần suất. |
| 1:30–3:00 | 3 | PO | TrekMate đặt lịch, công việc và khoản chi trong cùng chuyến. Điểm quan trọng là người tổ chức có thể sửa lịch và thành viên tự báo tiến độ. |
| 3:00–7:00 | 4–6 | Developer | 30 giây mở hai cửa sổ, 3 phút theo kịch bản bên dưới, 30 giây chốt kết quả và quay lại slide. |
| 7:00–9:00 | 7 | Scrum Master | Kế hoạch hai sprint lần lượt là 24 và 34 điểm. Trình bày phạm vi ưu tiên và lý do giữ phần mới trên main khi dùng lại PR #7. Chưa có điểm hoàn thành chính thức. |
| 9:00–11:30 | 8 | Tech Lead | Mở bản đồ bảy skill, lần theo lỗi điểm khởi động Express ở PR #12. Nêu vì sao kiểm tên tệp chưa đủ và bài kiểm được bổ sung thế nào. |
| 11:30–13:30 | 9–10 | Tester | Tách 262 bài kiểm tự động khỏi 140 AC. Nêu giới hạn của dịch vụ giả lập, phép tính khoảng cách và các chỉ số còn thiếu. |
| 13:30–15:00 | 11 | Scrum Master | Đề xuất xác minh bối cảnh, kiểm bản triển khai và nghiệm thu với người dùng. Sau khi nhóm họp, cập nhật ba bài học đã được xác nhận. |

## 2. Trình diễn trong 3 phút

1. **0:00–0:30**. Mở chuyến Huế bốn ngày cho hai người. Chỉ vào vai trò và tổng quan.
2. **0:30–1:15**. Mở lịch một ngày, xem đề xuất nếu dịch vụ hoạt động. Nhấn mạnh quyền chỉnh sửa và việc phải xác minh điểm đến.
3. **1:15–2:05**. Giao “Thuê xe máy” cho Bình. Từ cửa sổ thứ hai đánh dấu hoàn thành. Quan sát ở cửa sổ đầu.
4. **2:05–3:00**. Đặt quỹ 1 triệu, ghi An trả 120 nghìn chia đôi. Chỉ số tiền còn 880 nghìn và khoản Bình hoàn An 60 nghìn. Dừng ở màn quyết toán.

Bản ghi [demo.mp4](./demo.mp4) dài 79 giây, không âm thanh, có chú thích, đi đủ bốn bước trên với giao diện hiện tại (25/12/2026). Video quay trên môi trường thử với Firebase Emulator; phản hồi AI, vị trí và nền bản đồ là giả lập. Nếu không thể chạy trực tiếp, phát video rồi dùng slide 4–6 giải thích thao tác. Không gọi đây là bản Production. Chỉ chuyển sang trình diễn Production khi đã xác minh URL, tạo tài khoản demo và kiểm lại toàn bộ thao tác.

## 3. Câu hỏi dự kiến

**1. Cơ sở nào để chọn vấn đề này?** [Tình huống ban đầu](../01-discovery/problem-validation.md) mô tả việc ghép lịch và chia tiền khi đi nhóm. Chưa đủ mẫu để khẳng định tỷ lệ phổ biến nên nhóm cần đối chiếu ghi chép chuyến thật.

**2. Vì sao chọn React, Express và Firebase?** [DEC-04, 05, 09](../00-ai-harness/decision-log.md) tách giao diện, kiểm quyền khi ghi và cập nhật thời gian thực. Cách tổ chức này cho phép kiểm API và Rules độc lập với giao diện.

**3. Làm sao hạn chế lộ khóa dịch vụ?** Khóa máy chủ đặt trong biến môi trường API và [CI](../.github/workflows/ci.yml) kiểm bundle. Bản đồ OpenStreetMap không cần khóa. Bản Production còn phải kiểm lại với cấu hình thật.

**4. Nếu AI đề xuất sai địa điểm thì sao?** [Hợp đồng AI](../04-architecture/ai-contract.md) quy định kiểm tra địa điểm và nguồn tọa độ. Điểm chưa xác minh được loại khỏi phép tính tuyến, người tổ chức có thể sửa lịch.

**5. Có bảo đảm tuyến đường ngắn nhất không?** [Mã hiện tại](../apps/web/src/lib/route.ts) dùng khoảng cách đường chim bay và thử đảo đoạn. Chưa có cơ sở kết luận đường bộ ngắn nhất, nên đánh giá O2 ghi chưa đạt phần này.

**6. Vì sao cắt phạm vi rồi vẫn có ngân sách?** [DEC-03](../00-ai-harness/decision-log.md) ưu tiên hai phân hệ đầu trong kế hoạch. [PR #13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) tích hợp lại phần đã có ở #7, trong đó có ngân sách. PO còn cần chốt phạm vi phát hành.

**7. 262 bài kiểm đạt có nghĩa là sản phẩm hoàn chỉnh chưa?** [Báo cáo](../06-release/test-report.md) xác nhận các bài đã chạy trong môi trường kiểm thử. Còn phải đối chiếu từng AC, xác minh dịch vụ thật và có quyết định nghiệm thu.

**8. AI đã gây ra lỗi gì và nhóm phát hiện thế nào?** [Nhật ký](../00-ai-harness/prompts-and-reviews.md) ghi bản sửa bỏ import Express dù bài kiểm tên tệp vẫn đạt. Nhóm kiểm lại bằng bộ dựng Vercel và bổ sung kiểm tra import.

**9. Nhóm đã tiết kiệm bao nhiêu thời gian hoặc tiền?** Chưa có đủ phép đo trước và sau hay hóa đơn. [Kế hoạch đo](./value-evaluation.md) tách thời gian chủ động, thời gian chờ và chi phí dịch vụ.

**10. Ai chịu trách nhiệm cho từng phần?** [Tài liệu họp](./retrospective.md) liệt kê các mốc để đối chiếu theo vai trò. Phân công nói trên slide là đề xuất, đóng góp của từng thành viên cần được nhóm xác nhận.

## 4. Trước khi trình bày

- [ ] Xác nhận thời lượng, người nói và kết quả cập nhật gần nhất.
- [ ] Kiểm tra tài khoản demo, phiên bản, thiết bị và màn hình trình chiếu. Không mở hộp thư, khóa dịch vụ hay thông tin ngân hàng.
- [ ] Mở video ngoại tuyến, kiểm chữ tiếng Việt và tập một lượt có bấm giờ.
- [ ] Điền bài học, UAT và số đo sau khi có nguồn. Giữ nhãn chưa đo với dữ liệu chưa có.
