---
title: "05-development — Vibe Code (T3 Develop I, T4 Develop II)"
status: IN PROGRESS
skill: 00-ai-harness/build-skill.md
---

> **Liên kết ngữ cảnh:** [Build Skill](../00-ai-harness/build-skill.md) | [Dev Setup](./dev-setup.md) | [Test Cases](./test-cases.md) | [Product Backlog](../03-requirements/product-backlog.md) | [Kiến trúc](../04-architecture/README.md) | [Glossary](../00-ai-harness/glossary.md)

# 05-development — Mục lục giai đoạn Vibe Code

**Từ viết tắt trong file:** US (User Story), PR (Pull Request), TC (Test Case), DoD (Definition of Done), T3/T4 (tuần 3, tuần 4 theo đề cương). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- Code nằm ở `apps/web`, `apps/api`, `packages/shared` (DEC-07). Cách chạy: [dev-setup.md](./dev-setup.md).
- Làm việc theo [build-skill.md](../00-ai-harness/build-skill.md): một story một nhánh một PR, AC nào cũng có TC.
- Sprint 1 (T3) mục tiêu: đăng ký, xác minh OTP, đăng nhập trên bản deploy thật. Sprint 2 (T4): tạo chuyến, lịch trình, mời nhóm, checklist realtime.

## 1. File trong giai đoạn

| File | Nội dung | Đầu ra đề cương |
|---|---|---|
| [dev-setup.md](./dev-setup.md) | Cài đặt môi trường, lệnh, biến môi trường, Emulator, deploy | T3: môi trường phát triển, cấu trúc repo |
| [deploy-vercel.md](./deploy-vercel.md) | Deploy lên Vercel từng bước (Firebase, Gmail SMTP, 2 project, biến môi trường) và bảng test sau deploy | T3: bản build chạy được đầu tiên; T5: deploy MVP |
| [test-cases.md](./test-cases.md) | Test case theo AC, test data, kết quả theo sprint, lỗi phát hiện | T4: test case + test data, kết quả unit/integration test |
| `../apps/`, `../packages/` | Mã nguồn | T3: nền DB/API, bản chạy đầu tiên; T4: MVP lõi, nối FE–BE |
| PR trên GitHub | Code review theo [build-review.md](../00-ai-harness/build-review.md) | T3: PR và code review |

## 2. Trạng thái story

Trạng thái: `Todo` → `In progress` → `In review` → `Done`. Người nhận ghi **vai trò**, không ghi tên.

Các dòng **MVP** ghi nhận phần tích hợp trên nhánh `feat/trekmate-mvp-integration`, tái sử dụng [PR #7](https://github.com/huukhanhh/LingoCraft-AI/pull/7) trên nền `main` đã có [PR #12](https://github.com/huukhanhh/LingoCraft-AI/pull/12). Xem [test case và kết quả](./test-cases.md#3-kết-quả-theo-sprint). Trạng thái ở đây chưa tính nghiệm thu của PO và UAT. Phần đã kiểm trên web thật ghi ở [báo cáo kiểm thử](../06-release/test-report.md) §2.

Đối chiếu AC ngày 24/12/2026 trên `main` b7f0df1: Tester kiểm bằng trình duyệt với API chạy trên Firebase Emulator, AI, địa điểm và bản đồ giả lập; 27 lỗi tìm ra (DEF-01…27) đã sửa và kiểm lại đạt. `Done` nghĩa là đạt trên Emulator. Story dùng Gemini, bản đồ thật giữ `In review` cho tới khi Tester kiểm trên web thật. Từ 25/12/2026 bản đồ dùng OpenStreetMap (DEC-15), không cần khoá.

### Sprint 1 — T3 Develop I (24 điểm)

| Story | Điểm | Người nhận | Trạng thái | PR | Ghi chú |
|---|---|---|---|---|---|
| US-SETUP-01 Khởi tạo dự án, deploy | 3 | Tech Lead | Done | [#3](https://github.com/huukhanhh/LingoCraft-AI/pull/3) | Đã deploy: [web](https://trekmate-web-chi.vercel.app), [API](https://trekmate-eight.vercel.app/api/v1/health) |
| US-SETUP-02 Xác thực phiên, vai trò | 3 | Tech Lead | Done | [#4](https://github.com/huukhanhh/LingoCraft-AI/pull/4) | Middleware + bộ guard, 4 AC có test giả và test Emulator, test Security Rules |
| US-SETUP-03 Log, giới hạn lượt, secret | 2 | Developer | Done | MVP | Đã kiểm với Gemini thật: log, hạn mức 5 lượt mỗi ngày [PROP], dùng lại kết quả trong 24 giờ. Log tìm vị trí đã kiểm trên web thật |
| US-AUTH-02 Đăng ký | 3 | Thành viên 1 | Done | [#8](https://github.com/huukhanhh/LingoCraft-AI/pull/8) | Dùng A-2; mật khẩu 8–128 ký tự [PROP]; ô nhập mã và Gửi lại mã làm ở US-AUTH-03 |
| US-AUTH-03 Xác minh OTP | 5 | Thành viên 1 | Done | [#9](https://github.com/huukhanhh/LingoCraft-AI/pull/9) | Dùng A-2; SMTP thật chờ nhóm cấu hình (DEC-10), test dùng mailer giả; kèm khung USER-01 rỗng |
| US-AUTH-01 Đăng nhập | 2 | Thành viên 1 | Done | [#10](https://github.com/huukhanhh/LingoCraft-AI/pull/10) | GET /me; chặn `/app/*` theo trạng thái; kèm khung AUTH-05 (bị khoá) cho AC04, US-AUTH-05 làm đủ |
| US-AUTH-05 Trạng thái khoá / hết phiên | 2 | Developer | Done | MVP | Phân biệt bị khoá và hết phiên, ghi nhớ trang cần trở lại; kênh liên hệ hỗ trợ cụ thể (AC01) chờ PO chọn |
| US-AUTH-07 Sở thích du lịch | 2 | Developer | Done | MVP | Lưu hoặc bỏ qua sở thích, điền sẵn khi tạo lịch |
| US-SYSTEM-01 Trang lỗi chung | 2 | Developer | Done | MVP | 403, 404, mất mạng, lỗi dịch vụ và thử lại |

### Sprint 2 — T4 Develop II (34 điểm)

| Story | Điểm | Người nhận | Trạng thái | PR | Ghi chú |
|---|---|---|---|---|---|
| US-TRIP-01 Danh sách chuyến | 2 | Developer | Done | MVP | Danh sách theo thành viên và ngày về, giờ Việt Nam |
| US-TRIP-02 Tạo chuyến | 3 | Developer | Done | MVP | Kiểm tra ngày và số người, tránh tạo trùng |
| US-TRIP-03 Tổng quan chuyến | 3 | Developer | Done | MVP | Thành viên, lịch, công việc và ngân sách |
| US-PLAN-01 Lịch trình AI + xem trước | 8 | Developer | Done | MVP | Đạt trên web thật với Gemini và OpenStreetMap; xem lại được lịch đã tạo (DEC-16) |
| US-PLAN-02 Timeline, chỉnh tay | 5 | Developer | Done | MVP | Thêm, sửa, xoá, đổi thứ tự bằng nút, cảnh báo trùng giờ |
| US-COLLAB-01 Mời link/QR, tham gia | 5 | Developer | Done | MVP | Link và QR, thời hạn 7 ngày, thu hồi và tham gia |
| US-COLLAB-03 Checklist realtime | 5 | Developer | Done | MVP | Đồng bộ Firestore và đọc lại qua API khi cần |
| US-COLLAB-04 Tạo, giao task | 3 | Developer | Done | MVP | Giao việc, hạn và trạng thái theo quyền |

### Các chức năng bổ sung trong bản tích hợp MVP

| Story theo [backlog](../03-requirements/product-backlog.md) | Trạng thái | Phần đã triển khai | Cần xác minh khi phát hành |
|---|---|---|---|
| US-AUTH-06, US-COLLAB-02 | Done | Sửa hồ sơ và ảnh, danh sách thành viên và lời mời | Kiểm tra trên Firebase thật |
| US-PLAN-03 | Done | Bản đồ OpenStreetMap, danh sách và đề xuất thứ tự tuyến theo khoảng cách đường chim bay | Ghim và ảnh bản đồ đạt trên domain thật (ea8e825) |
| US-BUDGET-01…04 | Done | Hạn mức, cảnh báo, khoản chi, quyết toán | Kiểm tra trên Firebase thật |
| US-BUDGET-05 | Done | Thông tin nhận tiền và VietQR | Đạt trên web thật từ phiên Organizer: khoản chi, quyết toán hai thành viên, quét mã bằng ứng dụng ngân hàng. Còn thử từ phiên người chuyển ở UAT-09, UAT-10 |
| US-ADMIN-01 | Done | Tìm tài khoản, khoá, mở khoá, email | Đạt trên web thật, đã nhận email khoá và mở khoá. Còn xem phiên cũ trên máy thứ hai ở UAT-14 |
| Task 3 (DEC-23) | Done | Organizer xác nhận bằng tên chuyến, xoá dữ liệu và vô hiệu hoá link | Kiểm tra từ phiên thành viên đang mở chuyến |
| Task 4 (DEC-24) | Done | Tự rời hoặc mời ra, xử lý công việc, khoản chi, quyền và thông tin nhận tiền | Kiểm tra hai phiên trên môi trường triển khai |
| Task 5 (DEC-25, một phần F-S3-04) | Done | Gợi ý mức lưu trú mỗi đêm cho nhóm và mỗi người từ ngân sách còn lại | Kiểm tra sau khi cập nhật khoản chi trên bản triển khai |
| Task 6 (DEF-36, DEF-39) | In review | Báo khi mất phiên, khi mở web chậm và giữ liền số tiền lưu trú | Kiểm tra lại khi khoá tài khoản và khi mạng chậm trên bản triển khai |
| US-ADMIN-02 | Done | Nhật ký chỉ đọc | Đạt trên web thật |
| US-AUTH-04, US-TRIP-04 (sau MVP) | In review | Yêu cầu thư đặt lại mật khẩu qua Firebase và trang giới thiệu | Kiểm tra đường dẫn đặt lại mật khẩu trên domain thật |
| Link chỉ để xem (FR-34, sau MVP) | Done | Người tổ chức bật ở tab Thành viên; khách xem lịch trình không cần đăng nhập (DEC-17) | Đạt trên web thật 25/12/2026: tạo, xem, tắt. Ghim bản đồ trên trang công khai mới đạt ở máy test |
| Đăng nhập bằng Google (FR-33, sau MVP) | Done | Nút **Tiếp tục với Google** ở đăng nhập và đăng ký (DEC-18) | PO đăng nhập được trên web thật 25/12/2026. DEF-37 đã được PO xác nhận. Chuyển thẳng sang trang Google, không cửa sổ phụ (DEF-38), PO đã xác nhận |
| Tìm địa điểm (FR-35, sau MVP) | Done | Lịch trình → **Tìm địa điểm**: chọn loại, khu vực, lọc theo tên, thêm vào ngày (DEC-19) | Chưa có bộ lọc chi phí. Đã kiểm trên web thật 25/12/2026 |
| Lịch mẫu (F-S2-04, sau MVP) | In review | Màn Tạo lịch AI hiện lịch mẫu cùng điểm đến và số ngày, mở không tốn lượt (DEC-22) | Danh sách trống tới khi có người tạo lịch mới. Kiểm trên web thật |

## 3. Velocity

| Sprint | Điểm kế hoạch | Điểm Done | Ghi chú |
|---|---|---|---|
| Sprint 1 | 24 | | Điền ở Sprint Review |
| Sprint 2 | 34 | | PO cắt nếu Sprint 1 thấp hơn kế hoạch |

## Báo lại cho giai đoạn trước

| ID | File | Vấn đề | Đề xuất |
|---|---|---|---|
| DEV-R1 | `04-architecture/software-architecture.md` §6 | Chưa ghi cách Vercel cài monorepo cho project api (cần `@trekmate/shared` đã build) | Đã kiểm bằng `vercel build` ở máy (23/12): cài từ gốc repo, bundle có `@trekmate/shared`. Lỗi tìm ra: Vercel chọn `src/app.ts` làm entry → đổi tên thành `create-app.ts`. Deploy thật đã chạy ngày 24/12 (PR #15), đóng |
| DEV-R2 | `04-architecture/api-spec.md` §2 | Chưa nói chuyến **không tồn tại** trả gì ở `tripAccess` | Đã xử lý: PO chốt DEC-12 (trả `not-trip-member` như người ngoài), cập nhật §2 |
| DEV-R3 | `02-design-system/prototype/index.html` AUTH-01…05 | Chữ nút đã đổi thành "Đăng ký"; bố cục trong prototype chưa có ảnh | Cập nhật prototype theo DEC-13 khi chạy lại GĐ2 |
| DEV-R4 | `01-discovery/`, `03-requirements/prd.md` (F-S2-02, NFR-03, NFR-07), `us-02`, `us-03` | Còn ghi Google Maps, Google Places | Đổi thành OpenStreetMap theo DEC-15 khi chạy lại GĐ1, GĐ3; ý nghĩa các AC không đổi |
| DEV-R5 | `03-requirements/user-stories/us-02-ai-itinerary-generator.md` US-PLAN-01 | Chưa có AC cho danh sách lịch AI đã tạo (DEC-16) | Thêm AC: xem lại và áp dụng lịch đã tạo không tốn lượt, hết lượt vẫn dùng được |
| DEV-R6 | `03-requirements/prd.md` FR-33, FR-34, FR-35, F-S2-04, `product-backlog.md` | Đã làm nhưng chưa có User Story và AC | Viết story theo DEC-17 (tạo và tắt link, dữ liệu được xem, link đã tắt) DEC-18 (Google lần đầu, cùng email, đăng ký dở dang), DEC-19 (bỏ phần lọc theo chi phí ở FR-35, thêm chọn khu vực) và DEC-22 (lịch mẫu) |
| DEV-R7 | `03-requirements/user-stories/` US-AUTH-01-AC01 | Còn ghi đăng nhập xong tới đường dẫn nội bộ đang chờ | PO muốn vào Chuyến đi của tôi (DEF-37). Sửa AC: chỉ quay lại lời mời, hoặc trang của chính tài khoản vừa hết phiên |
