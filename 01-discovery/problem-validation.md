> **Liên kết ngữ cảnh:** [Cơ hội](./opportunity-backlog.md) · [Quan sát đã ghi](./01-market-and-needs.md) · [Tuyên bố vấn đề](./02-problem-statement.md) · [Hành trình](./07-user-journey-map.md) · [Phiếu dữ liệu](../07-showcase/phieu-nhom.xlsx)

# Kiểm chứng vấn đề của nhóm du lịch tự túc

**Từ viết tắt trong file:** P1 (sinh viên), P2 (người đi làm), PO (người phụ trách sản phẩm), UAT (nghiệm thu với người dùng).

**Kết luận ngày 24/12/2026.** Hồ sơ mô tả một nhóm bốn sinh viên đi Đà Nẵng – Hà Nội trong 4 ngày 3 đêm, dự kiến 3.500.000 đồng mỗi người. Đây là một tình huống được kể lại. Chưa có biên bản, phiếu trả lời hay nhật ký thời gian để xác nhận các tỷ lệ trong báo cáo. Bốn người cùng đi không đồng nghĩa với bốn cuộc phỏng vấn.

| Mã | Thông tin đã ghi | Nguồn và giới hạn | Bằng chứng cần bổ sung |
|---|---|---|---|
| E1 | Nhóm phải ghép thông tin từ 4–6 công cụ | [Thị trường §1.1](./01-market-and-needs.md) liệt kê các loại công cụ. Chưa rõ mỗi nhóm thực tế dùng bao nhiêu. | Danh sách công cụ từng chuyến, mục đích và số lần chuyển giữa chúng. |
| E2 | Chuẩn bị mất 6–10 giờ | [Thị trường §1.2](./01-market-and-needs.md) chưa ghi ngày quan sát và cách tính. | Nhật ký từng khoảng làm việc của người tổ chức, loại thời gian chờ. |
| E3 | Đi vòng mất 25–35% thời gian | [Thị trường §1.2](./01-market-and-needs.md) thiếu quãng đường và mốc so sánh. | Lịch trình thực tế cùng tuyến tham chiếu có cùng điểm dừng, thời điểm và phương tiện. |
| E4 | Trên 80% chuyến phát sinh chi phí, sơ đồ ghi vượt ngân sách trên 90% | [Thị trường §1.2](./01-market-and-needs.md) và [sơ đồ nguyên nhân](./02-problem-statement.md) dùng hai khái niệm khác nhau. | Đếm riêng chuyến có khoản ngoài kế hoạch và chuyến có tổng chi vượt hạn mức. Công bố tử số và mẫu số. |
| E5 | Sót việc và ngại đối soát | [Bản đồ giá trị](./06-value-proposition.md) mô tả khó khăn theo persona. | Tình huống cụ thể, cách xử lý, hậu quả và cả trường hợp không gặp vấn đề. |

## Phỏng vấn ngắn trước khi giới thiệu sản phẩm

Mời cả người tổ chức và thành viên thuộc hai nhóm P1 và P2. Xin phép ghi chép ẩn danh và cho phép bỏ qua bất kỳ câu nào. Hỏi về chuyến đã diễn ra trước khi cho xem TrekMate để hạn chế gợi ý câu trả lời.

1. Hãy kể lại lần gần nhất bạn đi cùng nhóm, từ lúc có ý định đến lúc chốt lịch. Ai làm việc gì?
2. Bạn đã dùng những công cụ nào? Phần nào mất công nhất? Nếu có thể, hãy chỉ mốc thời gian đã ẩn dữ liệu cá nhân.
3. Có điểm đến hay công việc nào thay đổi không? Lý do, người phát hiện và hậu quả là gì?
4. Nhóm đặt hạn mức thế nào, theo dõi chi và chốt khoản cần hoàn bằng cách nào?
5. Có bước nào đang hoạt động tốt đến mức bạn muốn giữ nguyên? Bạn sẽ thay đổi điều gì đầu tiên?

```mermaid
flowchart LR
  A["Xin phép và gán mã"] --> B["Ghi chuyến thực tế"]
  B --> C["Kiểm tra nguồn và trùng chuyến"]
  C --> D["Tách quan sát, hồi tưởng và suy luận"]
  D --> E["PO đối chiếu E1 đến E5"]
```

## Cách ghi và đưa ra kết luận

- Dùng trang **Khảo sát** trong phiếu. Một dòng cho mỗi người và chuyến. Mã chuyến dùng chung để tránh đếm hai lần. Ghi ngày, vai trò, nguồn đã ẩn danh, trích dẫn được cho phép và bằng chứng ngược. Giữ bản gốc riêng theo phạm vi đồng thuận.
- Tính trung vị phút chuẩn bị từ người tổ chức, báo số chuyến hợp lệ. Với E3, đề xuất lấy chênh lệch phút chia cho số phút của tuyến tham chiếu lớn hơn 0. Với E4, chỉ tính tỷ lệ vượt hạn mức trên chuyến có dự toán và tổng chi đầy đủ. Không thay phần thiếu bằng 0.
- Tách UAT về khả năng dùng ứng dụng khỏi nghiên cứu vấn đề ban đầu. PO ghi với từng mã E1–E5 một trong ba kết luận **có căn cứ**, **bị bác bỏ**, **chưa đủ dữ liệu**, kèm mã phiếu và quyết định thay đổi thứ tự ưu tiên.

**Chờ nhóm cung cấp** ngày thu thập, mẫu phiếu hoặc ghi chép đã ẩn danh và căn cứ tính các con số trên. Hiện cả E1–E5 đều ở mức chưa đủ dữ liệu để khái quát.
