> **Liên kết ngữ cảnh:** [PO Kit](../00-ai-harness/po-kit.md) · [Thị trường](./01-market-and-needs.md) · [Vấn đề](./02-problem-statement.md) · [Sinh viên](./personas/persona-01-student.md) · [Người đi làm](./personas/persona-02-working-pro.md) · [Kiểm chứng](./problem-validation.md) · [Canvas](./04-product-canvas.md)

# Cơ hội cải thiện việc chuẩn bị chuyến đi nhóm

**Từ viết tắt trong file:** PO (người phụ trách sản phẩm), P1 (sinh viên tổ chức chuyến), P2 (người đi làm), PA (khó khăn theo [bản đồ giá trị](./06-value-proposition.md)), MVP (sản phẩm khả dụng tối thiểu).

**Đề xuất cho PO, ngày 24/12/2026.** Ưu tiên kiểm chứng việc ghép lịch từ nhiều nguồn. Đây là bước cả hai persona đều phải làm trước khi chốt chuyến. Thứ tự dưới đây dựa vào phạm vi ảnh hưởng và công việc bị gián đoạn. Tần suất thực tế còn cần đo.

| Thứ tự | Vấn đề ứng viên | Ai gặp, khi nào | Hệ quả và căn cứ trong hồ sơ | Cách kiểm chứng hoặc hạ ưu tiên |
|---|---|---|---|---|
| 1 | Ghép lịch từ nhiều nguồn tốn thời gian | P1 chuẩn bị cho nhóm, P2 ít thời gian cuối tuần | Khó chốt bản lịch đầu tiên. PA-P1-01, PA-P2-01 | Đếm công cụ và số phút làm việc chủ động. Hạ nếu phần lớn thời gian chỉ là đợi bạn phản hồi. |
| 2 | Lịch có điểm không phù hợp hoặc đi vòng | P1 kiểm tra điểm đến, P2 cần nghỉ ngơi | Phải sửa lịch hoặc bỏ điểm. PA-P1-02, PA-P2-02 | Đối chiếu lịch dự kiến với đường đi thật. Tách thay đổi do thời tiết khỏi lỗi địa điểm. |
| 3 | Việc cần làm bị trôi trong nhóm chat | P1 giao việc trước ngày đi | Có thể sót đặt phòng hoặc thuê xe. PA-P1-03 | Xin ví dụ việc trễ gần nhất và cách xác nhận người phụ trách. Hạ nếu nhóm đã có quy trình theo dõi ổn định. |
| 4 | Nhóm phát hiện vượt hạn mức quá muộn | P1 theo dõi tiền trong chuyến | Phải cắt hoạt động hoặc góp thêm. PA-P1-04 | So sánh hạn mức ban đầu và khoản chi có chứng từ. Tách chuyến không đặt hạn mức. |
| 5 | Khó chốt ai cần hoàn tiền cho ai | P1 đối soát sau chuyến | Phải kiểm tra lại bảng tính, ngại nhắc bạn. PA-P1-05 | Hỏi số lần sửa và thời gian chốt nợ. Hạ nếu nhóm dùng quỹ chung và không phát sinh nợ. |

## Vì sao chọn vấn đề đầu tiên

Trong [hành trình hiện tại](./07-user-journey-map.md), lịch dự kiến là đầu vào cho việc chốt nơi ở, giao việc và lập ngân sách. Nếu nhóm mất thời gian chủ yếu ở việc thống nhất ý kiến, PO nên xem lại thứ tự 1 và 3. Không dùng thời gian sinh lịch tự động để thay cho toàn bộ thời gian ra quyết định của nhóm.

```mermaid
flowchart LR
  A["Kể lại chuyến gần nhất"] --> B["Tách giờ làm và giờ chờ"]
  B --> C{"Phần tốn thời gian nhất"}
  C -->|Ghép lịch| D["Đối chiếu cơ hội 1 và 2"]
  C -->|Phối hợp| E["Xem lại cơ hội 3"]
  C -->|Chi phí| F["Đối chiếu cơ hội 4 và 5"]
  D --> G["PO cập nhật thứ tự theo bằng chứng"]
  E --> G
  F --> G
```

## Giá trị và chi phí cần cân nhắc

[Phân tích thị trường §2–3](./01-market-and-needs.md) mô tả khoảng trống giữa công cụ tìm địa điểm, nhóm chat và bảng chi phí. Phần tài khoản giúp mỗi người trở lại đúng chuyến. Phần lịch trình và việc nhóm phục vụ cơ hội 1–3. Phần ngân sách phục vụ cơ hội 4–5. [DEC-02 và DEC-03](../00-ai-harness/decision-log.md) xác định phạm vi và thứ tự thực hiện.

Mỗi lần tạo lịch và xác minh địa điểm đều có thể phát sinh chi phí dịch vụ. Cần so thời gian người dùng tiết kiệm với chi phí mỗi lịch được dùng. Gói miễn phí và gói nâng cấp trong Canvas là giả thuyết kinh doanh. Chưa có bằng chứng về mức sẵn lòng trả. [Tầm nhìn](./03-product-vision.md) và [ưu tiên MVP](./05-mvp-moscow.md) là đầu vào cho lần rà soát tiếp theo.
