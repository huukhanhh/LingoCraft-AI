> **Liên kết ngữ cảnh:** [Tầm nhìn](../01-discovery/03-product-vision.md) · [PRD](../03-requirements/prd.md) · [Báo cáo kỹ thuật](../06-release/test-report.md) · [UAT](../06-release/uat-result.md) · [Phiếu đo](./phieu-nhom.xlsx)

# Đánh giá giá trị ở bản c0e7be7

**Từ viết tắt trong file:** OKR (mục tiêu và kết quả then chốt), NFR (yêu cầu phi chức năng), p95 (phân vị thứ 95), CSAT (mức hài lòng), POI (địa điểm).

**Kết luận ngày 24/12/2026.** Bản thử cho phép nhóm kiểm tra ai cần làm việc gì và ai phải hoàn bao nhiêu. Chưa có số liệu xác nhận tiết kiệm thời gian hay giảm vượt ngân sách. Mục tiêu tuyến đường ngắn nhất trong O2 chưa đạt theo cách tính hiện tại.

## 1. Mục tiêu và bằng chứng

Trích nguyên văn [bảng mục tiêu](../01-discovery/03-product-vision.md), giữ cả mốc ban đầu. O5 theo dõi sau triển khai. Ví dụ 92% trong O2 chỉ là số tham chiếu của tài liệu gốc.

| Mã | Ưu tiên | Mục tiêu | Kết quả then chốt | Mốc |
|---|---|---|---|---|
| **O1** | **Must** | Hoàn thành và triển khai bản chạy thử MVP Web SPA ổn định trên Vercel | Hoàn thành đủ 3 Scope chức năng cốt lõi; đạt thời gian AI sinh lịch trình **$< 30\text{s}$**; độ sẵn sàng hệ thống (Uptime) **$\ge 99,5\%$**. | **Sprint 4 (Tuần 4)** |
| **O2** | **Must** | Đảm bảo tính khả thi và chính xác của lịch trình du lịch AI | $100\%$ POI đề xuất có tọa độ thực; thuật toán Google Maps tối ưu tuyến ngắn nhất; độ chính xác dự toán chi phí đạt **$\ge 90\%$** so với thực tế (như case study 92%). | **Sprint 3–4** |
| **O3** | **Must** | Đạt mức độ hài lòng cao từ người dùng thử nghiệm và Hội đồng | Đạt chỉ số hài lòng người dùng **$\text{CSAT} \ge 85\%$** trong đợt nghiệm thu thử nghiệm; hoàn thiện báo cáo và bảo vệ đồ án thành công. | **Sprint 4 (Tuần 4)** |
| **O4** | **Should** | Kiểm soát chi phí hạ tầng và vận hành API nghiêm ngặt | Vận hành toàn bộ hệ thống trong ngân sách dự toán **1.800.000 VNĐ**; áp dụng Caching dữ liệu lịch trình mẫu trên Firestore để giảm thiểu số lượng request Gemini API. | **Tháng 2** |
| **O5** | **Should** | Thúc đẩy sự lan tỏa trong cộng đồng sinh viên du lịch tự túc | Đạt tối thiểu **500 lượt tạo lịch trình thử nghiệm** trong tháng đầu tiên sau triển khai; tỷ lệ người dùng bấm nút chia sẻ hoặc mời nhóm đạt **$\ge 50\%$**. | **Tháng 3** |

Đối chiếu ngưỡng nguyên văn ở [PRD §6](../03-requirements/prd.md), trang Vận hành trong [phiếu nhóm](./phieu-nhom.xlsx) và quan sát [QA §6](../06-release/test-report.md). Chưa có dữ liệu vận hành thực tế ở các ô ghi Chưa đo.

| Mã | Chỉ số và ngưỡng | Quan sát, nguồn và giới hạn | Kết luận |
|---|---|---|---|
| O1 | 3 phân hệ chạy trên Vercel | [PR #13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) có cả ba trong môi trường thử. Chưa có [xác nhận triển khai](../06-release/README.md). | Chưa đo |
| O1 / NFR-01 | 95% lượt dưới 30 giây khi chuyến ≤5 ngày | 6/6 lượt thật cho chuyến 3 và 5 ngày trả lời trong 30 giây, gồm 3 lượt báo lỗi ([QA §6](../06-release/test-report.md)). Cần thêm mẫu, tính cả lỗi và timeout, rồi công bố n, p95 và tỷ lệ dưới ngưỡng. | Chưa đủ mẫu |
| O1 / NFR-02 | Uptime ≥99,5% | Thiếu chuỗi kiểm tra 5 phút một lần. Báo riêng trang chủ và API, ghi rõ khoảng mất dữ liệu. | Chưa đo |
| O2 / NFR-03 | 100% điểm hiển thị có nguồn Places hoặc Geocoding | [Mẫu thử](../apps/api/test/gemini.test.ts) có kiểm nguồn. Cần 10 chuyến thực và tổng số marker. | Chưa đo |
| O2 | Tuyến ngắn nhất theo Google Maps | [Mã tính tuyến](../apps/web/src/lib/route.ts) dùng khoảng cách Haversine, thử đảo đoạn và giữ điểm đầu. Không dùng mạng đường bộ hay bảo đảm tối ưu toàn cục. | Không đạt |
| O2 / NFR-04 | Sai lệch chi phí ≤10% | Chưa có dự toán lưu trước chuyến và tổng thực chi đầy đủ. Đề xuất tính trị tuyệt đối chênh lệch chia thực chi dương, công bố theo chuyến sau khi PO chốt. | Chưa đo |
| O3 / NFR-05 | CSAT ≥85% | [Biên bản](../06-release/uat-result.md) chưa có phiếu. Chia số người chọn 4 hoặc 5 cho số người chấm hợp lệ. Kết quả bảo vệ cũng đang chờ. | Chưa đo |
| O4 / NFR-06 | Chi phí ≤1.800.000 đồng, tối đa 5 lượt/ngày/người và dùng lại lịch | [Ca thử cache](../apps/api/test/emulator/mvp.emulator.test.ts) đạt ở mức thử. Trên web thật, lượt thứ 6 bị chặn và sau 0 giờ tạo lại được. Còn thiếu hóa đơn. Mốc cảnh báo 80% là 1.440.000 đồng. | Chưa đo |
| O5 | 500 lượt và tỷ lệ chia sẻ hoặc mời ≥50% | Chưa có tháng đầu sau phát hành và số người dùng duy nhất. | Chưa đo |

Các NFR-07…12 có bảng kiểm riêng trong báo cáo QA. NFR-12 đã đạt trên Emulator sau khi sửa [DEF-28](../06-release/defect-log.md). Không suy tổng chi phí từ số lượt AI.

## 2. Giá trị theo người dùng

| Persona | Vấn đề và việc làm được | Bằng chứng cần bổ sung |
|---|---|---|
| [P1](../01-discovery/personas/persona-01-student.md) | Dễ sót việc và khó chia chi phí. [Video](./demo.mp4) cho thấy bảng việc và ví dụ chia 120.000 đồng. | UAT-06…10, số việc sót và thời gian đối soát trước và sau, phản hồi được phép trích. |
| [P2](../01-discovery/personas/persona-02-working-pro.md) | Ít thời gian chọn điểm. [Lịch theo ngày](../06-release/screenshots/TRIP-04-mobile.png) cho phép xem và sửa gợi ý. | UAT-03…05, số phút thao tác cho nhiệm vụ tương đương và tỷ lệ giữ lại điểm đề xuất. |

Dùng cùng loại chuyến và số người khi so sánh. Phân biệt thời gian làm việc, chờ người khác và chờ phản hồi dịch vụ. Các con số ở [nghiên cứu ban đầu](../01-discovery/problem-validation.md) chưa đủ điều kiện dùng làm mốc trước khi áp dụng.

## 3. Giá trị cho nhóm và học phần

Kế hoạch [Sprint 1 và 2](../05-development/README.md) lần lượt là 24 và 34 điểm. Điểm hoàn thành chờ Sprint Review. DEC-03 ưu tiên luồng cốt lõi, phần bản đồ và tài chính được bổ sung trong bản tích hợp. [Báo cáo](../06-release/test-report.md) ghi 209 bài tự động đạt; 68/140 AC có mã ca dẫn trực tiếp trong bảng ca kiểm thử và 140 ca kiểm tay được lập kế hoạch. [Nhật ký](../06-release/defect-log.md) có 1 Critical, 4 High, 16 Medium và 14 Low. [Bộ kỹ năng §4](./ai-skills-kit.md) nêu các sai sót đã phát hiện trong quá trình làm với AI.

## 4. Quyết định tiếp theo

Ưu tiên xác nhận bản triển khai, kiểm log từng lần gọi Places, sau đó đo thời gian và chi phí trên dữ liệu có sự đồng thuận. PO cần đối chiếu riêng mục tiêu tuyến đường với chức năng hiện tại trước khi kết luận giá trị O2. Chưa có cơ sở định lượng mức hài lòng, hiệu quả hay lợi ích tài chính.
