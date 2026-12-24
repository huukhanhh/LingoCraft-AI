> **Liên kết ngữ cảnh:** [Kế hoạch](./uat-plan.md) · [Phiếu kết quả](../07-showcase/phieu-nhom.xlsx) · [Lỗi](./defect-log.md) · [Đánh giá giá trị](../07-showcase/value-evaluation.md)

# Biên bản nghiệm thu với người dùng

**Từ viết tắt trong file:** UAT (nghiệm thu người dùng), CSAT (mức hài lòng), PO (người phụ trách sản phẩm), DEF (lỗi).

**Chưa thực hiện.** Chưa có kết luận chấp nhận sản phẩm. Các lần chạy bằng tài khoản mô phỏng nằm trong [báo cáo kỹ thuật](./test-report.md).

| Ngày, phiên | URL và commit | Số người P1 / P2 | Thiết bị | Điều phối và ghi chép |
|---|---|---|---|---|
| | | | | |

## Kết quả từng người

Bản gốc dùng trang UAT trong phiếu, một dòng cho cặp mã kịch bản và người được giao. Chọn Đạt, Không đạt hoặc Đạt có hỗ trợ. Ghi thời gian, quan sát và mã DEF, chỉ giữ trích dẫn được phép dùng. Trang Tổng hợp tính tỷ lệ theo từng kịch bản. Đối chiếu danh sách được giao trước khi chốt.

| Ca | Mã người | Kết quả | Giây | Hỗ trợ, quan sát | DEF và lần thử lại |
|---|---|---|---:|---|---|
| | | | | | |

## Hài lòng và ý kiến

Trang CSAT ghi một dòng cho mỗi người. Báo cả điểm trung bình trên 5 và tỷ lệ chọn 4 hoặc 5 trong các phiếu hợp lệ. Để trống khi chưa có mẫu. Ghi rõ số người không trả lời.

| Số phiếu hợp lệ | Điểm TB | CSAT | Điểm mạnh | Khó khăn | Ý định sử dụng và lý do |
|---:|---:|---:|---|---|---|
| | | | | | |

## Quyết định của PO

- [ ] Chấp nhận
- [ ] Chấp nhận có điều kiện
- [ ] Không chấp nhận

| Ngày | Vai trò xác nhận | Lý do và điều kiện | DEF cần đóng trước Production | Bằng chứng kiểm lại |
|---|---|---|---|---|
| | | | | |

Chỉ công bố kết quả sau khi có xác nhận của PO. Nếu có điều kiện, ghi người phụ trách theo vai trò và thời hạn cho từng lỗi.
