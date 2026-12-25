> **Liên kết ngữ cảnh:** [Mục lục](./README.md) · [Bộ kỹ năng](./ai-skills-kit.md) · [Giá trị](./value-evaluation.md) · [Thuyết trình](./presentation-outline.md) · [Họp nhóm](./retrospective.md)

# TrekMate · Hồ sơ vòng đời sản phẩm

**Từ viết tắt trong file:** SDLC (vòng đời phát triển phần mềm), US (câu chuyện người dùng), AC (tiêu chí chấp nhận), PR (yêu cầu gộp), DEC (quyết định). Xem [thuật ngữ](../00-ai-harness/glossary.md).

TrekMate giúp nhóm du lịch tự lên lịch, giao việc và quyết toán. Tính đến 25/12/2026, bản trên `main` có [29 US và 140 AC](./phieu-nhom.xlsx) trong phạm vi rà soát, [296 bài kiểm thử tự động đạt](../06-release/test-report.md). Số liệu trên mô tả hồ sơ và kiểm thử kỹ thuật. UAT và ngày phát hành còn trống.

## 1. Sản phẩm

Bản đề xuất v1.0.0 chưa gắn thẻ. [Ghi chú](../06-release/release-notes.md) · [Cách chạy cục bộ](../05-development/dev-setup.md) · [Hướng dẫn](../06-release/user-guide.md) · [Video 79 giây](./demo.mp4). URL Production và ngày phát hành sẽ lấy từ [sổ triển khai](../06-release/README.md). Tài khoản đề xuất `organizer@example.test` và `member@example.test` chưa được cấp trên môi trường đích. Cấp tài khoản riêng và bàn giao thông tin truy cập trực tiếp.

| Lịch theo ngày | Việc chung | Quyết toán |
|---|---|---|
| ![Lịch trình Huế](../06-release/screenshots/TRIP-04-mobile.png) | ![Tiến độ công việc](../06-release/screenshots/TRIP-09-desktop.png) | ![Bảng quyết toán](../06-release/screenshots/BUD-05-mobile.png) |

### Kịch bản trình diễn 3 phút

Dùng hai cửa sổ và chuyến Huế đã chuẩn bị. Đổi sang video nếu mất mạng. Video quay trên môi trường thử với Firebase Emulator, phản hồi AI và bản đồ là giả lập, không ghi thao tác chuyển tiền hay phản hồi của người dùng thật.

| Thời gian | Người trình diễn thực hiện | Điều khán giả kiểm tra |
|---|---|---|
| 0:00–0:30 | Mở chuyến Huế bốn ngày, hai người | Vai trò và mục tiêu chuyến |
| 0:30–1:15 | Mở lịch, xem đề xuất khi có dịch vụ, đối chiếu một hoạt động với danh sách địa điểm | Người tổ chức tự quyết định áp dụng, tuyến chỉ là ước tính |
| 1:15–2:05 | Giao Thuê xe máy cho Bình. Chuyển sang cửa sổ Bình và hoàn tất | Cửa sổ người tổ chức tự cập nhật |
| 2:05–3:00 | Đặt quỹ 1 triệu đồng, An chi 120 nghìn chia đôi. Mở quyết toán | Còn 880 nghìn, Bình hoàn An 60 nghìn. Dừng trước giao dịch |

## 2. Đối chiếu 36 đầu ra trong sáu ảnh đề cương

**27 Có · 8 Một phần · 1 Thiếu** trong bộ hồ sơ đang làm. “Có” nghĩa là có sản phẩm hoặc tài liệu để xem theo đầu ra tương ứng. “Một phần” còn cần kiểm chứng hoặc tổng kết. “Thiếu” áp dụng khi chưa có chính kết quả thực tế dù đã chuẩn bị biểu mẫu. Đây là tự rà soát, chưa phải điểm của giảng viên.

| # | Tuần | Đầu ra | Nguồn | Trạng thái | Ghi chú |
|---:|---|---|---|---|---|
| 1 | T1 | Opportunity Backlog (≥ 3 candidate problems) | [Năm vấn đề](../01-discovery/opportunity-backlog.md) | Có | Xếp theo tác động và cách kiểm chứng |
| 2 | T1 | Problem Statement | [Tuyên bố vấn đề](../01-discovery/02-problem-statement.md) | Có | Có nguyên nhân và hệ quả |
| 3 | T1 | Target User / Persona | [P1](../01-discovery/personas/persona-01-student.md) · [P2](../01-discovery/personas/persona-02-working-pro.md) | Có | Sinh viên và người đi làm |
| 4 | T1 | Evidence of problem validation | [Bằng chứng](../01-discovery/problem-validation.md) | Một phần | Có tình huống và kế hoạch. Thiếu phiếu gốc và mốc đo |
| 5 | T1 | Business Goal & Expected Outcome | [Mục tiêu](../01-discovery/03-product-vision.md) | Có | O1–O5 |
| 6 | T1 | Initial Product Opportunity Canvas | [Canvas](../01-discovery/04-product-canvas.md) | Có | Bản ban đầu |
| 7 | T2 | Product Vision | [Tầm nhìn](../01-discovery/03-product-vision.md) | Có | Sản phẩm và người dùng |
| 8 | T2 | Value Proposition | [Giá trị](../01-discovery/06-value-proposition.md) | Có | Theo persona |
| 9 | T2 | PRD | [PRD](../03-requirements/prd.md) | Có | FR và NFR |
| 10 | T2 | User Journey Map | [Hành trình](../01-discovery/07-user-journey-map.md) | Có | Hiện tại và đề xuất |
| 11 | T2 | Product Backlog | [Backlog](../03-requirements/product-backlog.md) | Có | Phạm vi và ưu tiên |
| 12 | T2 | User Stories and Acceptance Criteria | [US và AC](../03-requirements/user-stories/) | Có | 29 US và 140 AC |
| 13 | T2 | UI/UX Prototype | [Prototype](../02-design-system/prototype/index.html) · [Màn hình](../02-design-system/prototype-screens.md) | Có | Mở HTML cục bộ |
| 14 | T2 | Solution Architecture and Database Design | [Kiến trúc](../04-architecture/software-architecture.md) · [Dữ liệu](../04-architecture/db-schema.md) | Có | Phân lớp và Firestore |
| 15 | T3 | Development environment | [Thiết lập](../05-development/dev-setup.md) | Có | Node và Emulator |
| 16 | T3 | Repository and project structure | [Cấu trúc](../README.md) · [Workspace](../package.json) | Có | Web, API, shared |
| 17 | T3 | Database and API foundation | [Rules](../firestore.rules) · [API](../apps/api/src/routes/) | Có | Nền tảng đã có trong repo |
| 18 | T3 | Initial working application | [PR #3](https://github.com/huukhanhh/LingoCraft-AI/pull/3) · [Bằng chứng](../05-development/test-cases.md) | Có | Ứng dụng ban đầu trên máy phát triển |
| 19 | T3 | Pull Requests and code review records | [Trao đổi PR #12](https://github.com/huukhanhh/LingoCraft-AI/pull/12#issuecomment-7993783328) | Có | Review bằng bình luận, chưa có lượt duyệt chính thức trên GitHub |
| 20 | T4 | Core MVP features | [PR #13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) | Có | Có mã chạy thử ba phân hệ |
| 21 | T4 | Integrated frontend and backend | [Web](../apps/web/src/) · [API](../apps/api/src/) · [Luồng thử](../06-release/test-report.md) | Có | Kiểm tích hợp trên Firebase Emulator và CI |
| 22 | T4 | Test Cases and Test Data | [Ca kiểm thử](../05-development/test-cases.md) · [Dữ liệu AI](../apps/api/test/fixtures/ai/) | Có | Có dữ liệu thử |
| 23 | T4 | Unit and Integration Test Results | [CI](https://github.com/huukhanhh/LingoCraft-AI/actions/runs/51800904981) · [Kết quả](../06-release/test-report.md) | Có | 296/296 |
| 24 | T4 | Updated technical documentation | [Kỹ thuật](../05-development/README.md) · [Cấu hình](../05-development/deploy-vercel.md) | Có | Ghi cả chênh lệch cần phản hồi |
| 25 | T5 | Test Execution Report | [Báo cáo](../06-release/test-report.md) | Một phần | Đã chạy trên môi trường giả lập. Còn kiểm trên web thật |
| 26 | T5 | Defect Log | [Nhật ký lỗi](../06-release/defect-log.md) | Có | 38 lỗi được truy vết |
| 27 | T5 | UAT Results | [Kịch bản](../06-release/uat-plan.md) · [Biên bản](../06-release/uat-result.md) | Thiếu | Chưa có kết quả thực tế và quyết định PO |
| 28 | T5 | Deployed MVP | [Checklist triển khai](../06-release/deploy-checklist.md) | Một phần | Bản thử đang chạy trên web thật, chưa phát hành v1.0.0 |
| 29 | T5 | Release Notes | [Ghi chú](../06-release/release-notes.md) | Có | Bản đề xuất của ứng viên, chưa gắn thẻ |
| 30 | T5 | Product Usage Guide | [Hướng dẫn](../06-release/user-guide.md) | Có | Có ảnh chạy thật trên môi trường thử |
| 31 | T6 | Final Working Product | [Video](./demo.mp4) · [Sổ phát hành](../06-release/README.md) | Một phần | Đã chạy nội bộ. Chưa có bản cuối đã nghiệm thu |
| 32 | T6 | Complete SDLC Artifact Repository | [Mục lục này](./sdlc-index.md) · [Kho](../README.md) | Một phần | Đã lập chỉ mục toàn bộ. Còn thiếu bằng chứng nêu ở các dòng khác |
| 33 | T6 | AI Skills Kit | [Bộ kỹ năng](./ai-skills-kit.md) | Có | Bảy skill chính và ví dụ |
| 34 | T6 | Product Value Assessment | [Đánh giá](./value-evaluation.md) | Một phần | Có đánh giá kỹ thuật. Thiếu thông tin từ người dùng và vận hành |
| 35 | T6 | Final Presentation | [Slide](./TrekMate.pptx) · [Dàn ý](./presentation-outline.md) | Một phần | Bản tập trình bày. Chưa có kết quả cuối hoặc buổi tập có bấm giờ |
| 36 | T6 | Team Retrospective | [Tài liệu họp](./retrospective.md) | Một phần | Có dữ kiện GitHub. Chưa có ý kiến, nguyên nhân và thống nhất của nhóm |

## 3. Dòng thời gian theo đề cương

| Tuần | Mốc và bằng chứng |
|---|---|
| T1 | [Nhu cầu](../01-discovery/01-market-and-needs.md), chọn nhóm người dùng và vấn đề |
| T2 | [PR #1](https://github.com/huukhanhh/LingoCraft-AI/pull/1) yêu cầu, [#2](https://github.com/huukhanhh/LingoCraft-AI/pull/2) kiến trúc |
| T3 · Sprint 1 | [#3](https://github.com/huukhanhh/LingoCraft-AI/pull/3) dự án, [#4](https://github.com/huukhanhh/LingoCraft-AI/pull/4) kiểm quyền, #8–10 tài khoản |
| T4 · Sprint 2 | [#12](https://github.com/huukhanhh/LingoCraft-AI/pull/12) điểm khởi động, [#13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) tái sử dụng #7 với nền main mới |
| T5 | [QA kỹ thuật](../06-release/test-report.md), chờ Preview, UAT và triển khai |
| T6 | Tổng hợp tài liệu, slide và video. Chưa có buổi tổng kết hay kết quả bảo vệ |

## 4. Truy vết mẫu

[P1](../01-discovery/personas/persona-01-student.md) muốn phối hợp nhóm mà tránh thất lạc việc. Để gắn đúng thành viên với chuyến, [FR-02](../03-requirements/prd.md) yêu cầu xác minh tài khoản. [US-AUTH-03-AC01](../03-requirements/user-stories/us-01-auth-and-profile.md) quy định mã hợp lệ kích hoạt tài khoản, mở danh sách chuyến. [AUTH-03](../02-design-system/prototype-screens.md) → [màn xác minh](../apps/web/src/pages/auth/VerifyEmailPage.tsx) → [POST /api/v1/auth/otp/verify](../04-architecture/api-spec.md) → [route](../apps/api/src/routes/auth.ts) → [dịch vụ OTP](../apps/api/src/services/otp/otp.ts) → [TC-AUTH-03-02 và 19…26](../05-development/test-cases.md) → [UAT-01](../06-release/uat-plan.md). US đã ghi Done. Điểm cuối chờ [nghiệm thu thật](../06-release/uat-result.md).

## 5. Quyết định chi phối bản thử

Theo [nhật ký quyết định](../00-ai-harness/decision-log.md).

| Mã | Ảnh hưởng |
|---|---|
| DEC-02 | Ba phân hệ là khung phạm vi MVP. |
| DEC-03 | Hai sprint đầu ưu tiên tài khoản, lịch và cộng tác. |
| DEC-04 | Node và Express trên Vercel, Firebase Admin cho dữ liệu. |
| DEC-05 | React, Vite, TypeScript và Tailwind cho giao diện. |
| DEC-06 | Tên mô hình được cấu hình tập trung. |
| DEC-09 | Ghi qua API, đọc thời gian thực qua Firestore. |
| DEC-10 | Mã xác minh sáu số gửi qua SMTP. |
| DEC-12 | Truy cập chuyến không tồn tại và không có quyền đều trả 403. |
