> **Liên kết ngữ cảnh:** [Skill Discovery (SSOT)](./skill.md) | [Skill UI/UX (React & Web)](./ui-ux-skill.md) | [PO Kit](./po-kit.md) | [Market & Needs](../01-discovery/01-market-and-needs.md) | [Product Backlog](../03-requirements/product-backlog.md)

# 🐎 Nhật ký Điều phối & Kiểm soát AI (AI Harness Log)

Tài liệu này ghi lại cách **Nhóm F5 (VKU)** sử dụng các bộ Kit/Skill, câu lệnh đầu vào (Prompt) và quá trình con người kiểm duyệt, chỉnh sửa (**Human-in-the-loop**) qua từng giai đoạn phát triển dự án TrekMate.

---

## 1. Giai đoạn 1: Research & Discovery

| Tài liệu đầu ra | Công cụ / Kit sử dụng | Prompt / Input đầu vào của nhóm | Điểm AI làm chưa tốt (Hallucination / Lệch ngữ cảnh) | Cách nhóm đã ghìm cương & sửa lại (Human Review) |
| :--- | :--- | :--- | :--- | :--- |
| [Market & Needs](../01-discovery/01-market-and-needs.md) | PO Kit + [skill.md](./skill.md) | Yêu cầu phân tích bối cảnh du lịch tự túc Việt Nam, đối thủ (Wanderlog, Mindtrip, ChatGPT, Google Maps) và mô hình tạo doanh thu cho web app. | AI ban đầu tự ý đưa các đối thủ nước ngoài không phù hợp và đề xuất mô hình đặt vé máy bay / khách sạn quốc tế phức tạp, vượt quá phạm vi đề tài sinh viên. | Nhóm đối chiếu với `skill.md`, khóa lại phạm vi điểm đến trong nước (Việt Nam), xác lập 3 Market Gaps trọng tâm (Lên lịch AI neo POI, Realtime Task Checklist, Bóc tách chi phí & VietQR), đồng thời chuẩn hóa mô hình Freemium + TrekMate Pro `49.000đ/tháng`. |
| [Problem Statement](../01-discovery/02-problem-statement.md) | PO Kit + [skill.md](./skill.md) | Tổng hợp Tuyên bố vấn đề từ bối cảnh phân mảnh 4–6 ứng dụng khi đi du lịch tự túc và tình huống thực tế chuyến đi 4N3Đ Đà Nẵng – Hà Nội. | AI ban đầu lồng ghép ngay giải pháp kỹ thuật ("cần xây dựng web app tích hợp Gemini AI và React") vào câu tuyên bố, đồng thời viết chung chung không nêu rõ sự bất hòa khi chia tiền nhóm. | Nhóm áp dụng **Luật 4** trong `skill.md`, tách bạch hoàn toàn bài toán khỏi giải pháp: nhấn mạnh nỗi đau mất 4–6 giờ ghép nối thông tin, AI hay bịa địa điểm đi ngược đường, và tình trạng cãi vã khi tính tiền nhóm bằng Excel/Zalo. |
| [Persona 01 (Sinh viên)](../01-discovery/personas/persona-01-student.md) & [Persona 02 (Đi làm)](../01-discovery/personas/persona-02-working-pro.md) | PO Kit + Case Study Thực tế | Xây dựng 2 Persona: Bạn An (Sinh viên VKU, đại diện trưởng nhóm du lịch tiết kiệm) và Anh Tuấn (Nhân viên văn phòng đi nghỉ ngắn ngày cuối tuần). | Bản nháp đầu AI mô tả nhân vật đi du lịch sang chảnh ở resort 5 sao, ngân sách 15–20 triệu, không sát với tệp sinh viên VKU (ngân sách 3,5 triệu/người cho 4N3Đ). | Nhóm chỉnh lại Persona 01 chuẩn xác theo case study: **Bạn An, 20 tuổi, SV VKU, dẫn nhóm 4 người đi Đà Nẵng – Hà Nội với 3.500.000 VNĐ/người**, cần chia tiền sòng phẳng qua VietQR và tối ưu tuyến di chuyển. Persona 02: **Anh Tuấn, 28 tuổi, nhân viên IT văn phòng**, cần lịch trình thư giãn 2N1Đ không chạy show. |
| [Product Vision](../01-discovery/03-product-vision.md), [Product Canvas](../01-discovery/04-product-canvas.md) & [MVP MoSCoW](../01-discovery/05-mvp-moscow.md) | PO Kit + [skill.md](./skill.md) | Viết Tầm nhìn khung Geoffrey Moore, 3 Product Goals, Lean Canvas 9 ô và phân bổ phạm vi MVP bám sát 4 tuần Vibe Code theo chuẩn Agile/Scrum. | AI có xu hướng đưa tính năng Đặt phòng khách sạn trực tiếp và Thanh toán quốc tế qua Visa/Mastercard vào nhóm Must-Have của MVP. | Nhóm áp dụng **Luật số 2 (Anti-Scope Creep)**, khóa cứng 3 Scope cốt lõi vào Must-Have: Scope 1 (Tài khoản OTP), Scope 2 (Lịch trình Gemini + Maps + Task Checklist), Scope 3 (Ngân sách 30-30-25-15 + Bóc tách chi phí + VietQR). Đẩy việc liên kết OTA đặt phòng/vé sang Hướng phát triển tương lai. |

---

## 2. Giai đoạn 2 & 3: Requirements, Design System & Kiến trúc Kỹ thuật

| Tài liệu đầu ra | Công cụ / Kit sử dụng | Prompt / Input đầu vào của nhóm | Điểm AI dễ mắc lỗi (Cần ghìm cương) | Cách nhóm đã ghìm cương & sửa lại (Human Review) |
| :--- | :--- | :--- | :--- | :--- |
| [UI/UX Skill](./ui-ux-skill.md) | PO Feedback + Tech Architecture | Định nghĩa quy trình sinh giao diện Single Page Application (React + Tailwind CSS) chuẩn Responsive cho cả Desktop (1280–1440px) và Mobile Web. | AI dễ nhầm lẫn TrekMate là mobile app native, sinh mã React Native hoặc hardcode các kích thước cố định gây vỡ giao diện trên điện thoại. | Ban hành `ui-ux-skill.md` quy chuẩn rõ: Web SPA Desktop-first kết hợp Mobile Web responsive mượt mà, chuẩn hóa bộ 5 Domain Components (Timeline Card, Interactive Map, Task Kanban, Budget Pie Chart, VietQR Modal). |
| [Product Backlog](../03-requirements/product-backlog.md) & User Stories | [skill.md](./skill.md) + PowerPoint Scope | Phân rã 3 Scope cốt lõi thành các User Story chi tiết kèm tiêu chí nghiệm thu (Acceptance Criteria theo Gherkin). | AI dễ viết User Story sơ sài, thiếu kịch bản xử lý khi Gemini API bị nghẽn (Quota Limit) hoặc khi người dùng nhập sai định dạng số tiền. | Nhóm bổ sung kịch bản kiểm thử: Cơ chế fallback Caching lịch trình mẫu trên Firestore khi Gemini API gặp sự cố, và kiểm tra tính hợp lệ dữ liệu ngân sách theo 4 danh mục chuẩn. |
| [Architecture & CSDL](../04-architecture/README.md) | PowerPoint Tech Stack | Thiết lập kiến trúc Client - Server & AI Gateway, NoSQL Firestore và Security Rules. | AI tự động vẽ thêm các microservices phức tạp không cần thiết, làm tăng chi phí và rủi ro triển khai trong 4 tuần MVP. | Nhóm giữ đúng kiến trúc đã bảo vệ: React.js + Node.js/Express.js trung gian + Firestore Realtime + Gemini API + Google Maps API, triển khai tối ưu trên Vercel. |

---

## 3. Quy trình Rà soát Định kỳ của Nhóm (Scrum Cadence)

Dự án áp dụng quy trình **Agile/Scrum với Sprint 1 tuần/lần**, kết hợp chặt chẽ việc con người kiểm soát AI (Human-in-the-loop) để bàn giao sản phẩm tăng trưởng (Increments) qua từng Sprint:

```mermaid
flowchart LR
    A["Daily Standup (3 ngay/lan)"] --> B["Chot Action Plan theo Sprint Backlog"]
    B --> C["AI tao tai lieu / Component theo Skill"]
    C --> D["Team cung review cheo (Human-in-the-loop)"]
    D --> E["Sprint Review & Cap nhat Audit Log (1 tuan/lan)"]
```

---

## 4. Giai đoạn 4: Vibe Code (T3–T4)

Một dòng cho mỗi story hoặc PR có code AI sinh, theo [build-docs.md](./build-docs.md) §3.

| Story / PR | Skill, module | Prompt / Input | Điểm AI làm chưa tốt | Cách nhóm đã sửa (Human Review) |
| :--- | :--- | :--- | :--- | :--- |
| US-SETUP-01 Khung dự án | [build-skill.md](./build-skill.md) + [build-setup.md](./build-setup.md) | Dựng monorepo theo `software-architecture.md` §7–§8, kiểm biến môi trường, `/health`, CI | Phiên bản mới nhất của `typescript` không hợp peer dependency của `typescript-eslint`; nếu lấy số phiên bản từ trí nhớ sẽ sai | Tra `npm view` từng gói, ghim `typescript ~6.0.3`; ghi quy tắc "tra phiên bản khi làm" vào `build-setup.md` |
| US-SETUP-02 Xác thực phiên, vai trò | [build-story.md](./build-story.md) + [build-test.md](./build-test.md) | Viết `auth`, `accountStatus`, `requireAdmin`, `tripAccess`, `validate` theo `api-spec.md` §2; test 4 AC | Dễ ánh xạ mọi lỗi `verifyIdToken` thành `session-expired`, khi đó tài khoản bị khoá (đã thu hồi phiên) nhận 401 thay vì 403 `account-locked` như AC02 | Kiểm thứ tự kiểm của Admin SDK (disabled trước revoked) và thêm TC-SETUP-02-22 chạy trên Emulator đúng thứ tự khoá của endpoint #31 |

### Nhánh feat/trekmate-mvp

Codex dùng `build-skill`, các module triển khai, kiểm thử, tự review và cập nhật tài liệu. Đây là kết quả tự kiểm tra trước khi gửi PR. Nhóm sẽ đánh giá độc lập khi review.

| Story | Module | Yêu cầu | Điểm cần kiểm tra | Xử lý trên nhánh |
|---|---|---|---|---|
| US-SETUP-03 | build-test | Giới hạn AI và tránh lộ dữ liệu | Lỗi dịch vụ làm mất lượt | Kiểm tra hoàn lượt, log và bundle |
| US-AUTH-01 | build-story | Đăng nhập | Mất đường dẫn mời | Lưu đích nội bộ và thử đăng nhập qua lời mời |
| US-AUTH-02 | build-test | Đăng ký | Tên, email trùng, mật khẩu xác nhận | Kiểm tra trước khi gửi và trên API |
| US-AUTH-03 | build-review | Xác minh email | Đếm sai bị hoàn tác khi transaction lỗi | Trả lỗi sau commit, giữ thời gian chờ |
| US-AUTH-04 | build-test | Khôi phục mật khẩu | Thông báo tiết lộ tài khoản | Dùng Firebase và phản hồi chung |
| US-AUTH-05 | build-review | Xử lý khoá và hết phiên | Token còn claim cũ | Kiểm tra thu hồi trên API và hồ sơ trong Rules |
| US-AUTH-06 | build-test | Sửa hồ sơ | Thông tin riêng đi vào danh sách thành viên | Chỉ sao chép ảnh và tên |
| US-AUTH-07 | build-story | Lưu sở thích | Giá trị không điền lại khi tạo lịch | Kiểm tra trên hai màn hình |
| US-SYSTEM-01 | build-test | Phản hồi khi mất mạng | Mất nội dung đang nhập | Thử ngắt mạng trên Chromium |
| US-TRIP-01 | build-test | Danh sách chuyến | Nhầm trạng thái lỗi với rỗng | Thử tải lại sau khi API lỗi |
| US-TRIP-02 | build-review | Tạo chuyến | Gửi lặp | Kiểm tra khoá chống trùng theo người dùng |
| US-TRIP-03 | build-story | Tổng quan | Lỗi ngân sách ảnh hưởng toàn trang | Tách phản hồi ngân sách |
| US-TRIP-04 | build-story | Trang giới thiệu | Đích theo phiên | Liên kết tới đăng ký hoặc danh sách chuyến |
| US-PLAN-01 | build-test | Tạo và áp dụng lịch | Toạ độ, JSON sai, ghi đè | Dùng dữ liệu mẫu T1–T8, bắt xác nhận thay thế |
| US-PLAN-02 | build-review | Sửa lịch | Giữ vị trí cũ khi thay địa điểm | Xoá toạ độ cũ và kiểm tra tập ID khi đổi thứ tự |
| US-PLAN-03 | build-test | Bản đồ | Thiếu khoá, thiếu điểm | Giữ danh sách, kiểm tra điểm đầu và độ dài |
| US-COLLAB-01 | build-test | Link mời và QR | Lời mời hết hạn, đã thu hồi hoặc mở lặp | Kiểm tra API và hai phiên |
| US-COLLAB-02 | build-review | Thành viên | Lộ mã mời cho thành viên | Lọc mã phía API |
| US-COLLAB-03 | build-test | Đồng bộ công việc | WebChannel gián đoạn | Đọc lại qua API, đo thời gian trên hai phiên |
| US-COLLAB-04 | build-test | Giao việc | Sửa hoặc xoá sai quyền | Kiểm tra người giao, người nhận và người ngoài |
| US-BUDGET-01 | build-test | Phân bổ | Làm tròn lệch tổng | Kiểm tra tổng đến đơn vị đồng |
| US-BUDGET-02 | build-story | Tiến độ | Hạn mức chưa đặt | Tách trường hợp chưa phân bổ |
| US-BUDGET-03 | build-test | Khoản chi | Người trả ngoài nhóm và ghi lặp | Kiểm tra thành viên, quyền và khoá chống trùng |
| US-BUDGET-04 | build-test | Chia chi phí | Chia không hết, chi hộ | Kiểm tổng số dư nhóm 1–20 người |
| US-BUDGET-05 | build-review | VietQR | Quyết toán cũ, truy cập thông tin nhận tiền | Chặn đọc chéo và kiểm tra phiên bản trên API |
| US-ADMIN-01 | build-test | Khoá và mở khoá | Email lỗi và phiên cũ | Giữ tác vụ, phản hồi riêng, đăng nhập lại sau mở khoá |
| US-ADMIN-02 | build-review | Nhật ký | Chỉ quản trị được xem | API đọc giới hạn 100 thao tác, không có sửa hoặc xoá |
