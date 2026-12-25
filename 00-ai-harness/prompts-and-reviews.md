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
| US-SETUP-01 · PR #12 | [build-setup.md](./build-setup.md) + [build-test.md](./build-test.md) | Sửa lỗi Vercel chọn sai entry của API và kiểm tra lại sau review | Khi bỏ app dự phòng, bản sửa bỏ luôn import Express. Test chỉ kiểm tên file nên vẫn đạt | Giữ import kiểu `Express` trong `src/index.ts`, bổ sung TC-SETUP-01-13 và kiểm tra bằng `@vercel/express@39.0.0` trên máy |
| Tích hợp MVP từ PR #7 | [build-story.md](./build-story.md) + [build-test.md](./build-test.md) + [build-review.md](./build-review.md) | Giữ thay đổi mới trên main, nối các luồng MVP và kiểm thử trước khi merge | Bản cũ trùng logic đăng ký và OTP. Mở lại cùng lịch AI sau khi đã áp dụng có thể bị tính thêm lượt | Dùng schema xác thực và entry Vercel hiện tại. Kiểm tra đăng xuất đúng một lần, hai phiên Firestore và mở lại lịch với hạn mức một lượt |
| US-SETUP-01 · sửa API 500 lần 2 | [build-setup.md](./build-setup.md) + [build-test.md](./build-test.md) | Đọc Logs của Vercel, tìm nguyên nhân API vẫn 500 sau PR #12 | Lần trước chỉ đoán lỗi từ code, test chạy trên Node cho phép `require()` ESM nên không thấy `ERR_REQUIRE_ESM` | Đọc Logs thật trước khi sửa; ép `jwks-rsa` dùng `jose` 5 và thêm TC-SETUP-01-15 chạy với `require()` ESM bị tắt |
| Giao diện AUTH-01…05 (DEC-13) | [build-skill.md](./build-skill.md) + [build-conventions.md](./build-conventions.md) | Đổi nút thành "Đăng ký", làm lại trang đăng nhập hiện đại, ảnh thực tế | Token khai font Be Vietnam Pro nhưng chưa màn nào tải font; thiếu nút hiện mật khẩu mà `prototype-screens.md` AUTH-01 yêu cầu | Đóng gói font vào web, thêm `TextField` có nút Hiện / Ẩn; ảnh Unsplash lưu trong repo, ghi tên tác giả |
| Sửa DEF-01…15 | [build-test.md](./build-test.md) + [release-qa.md](./release-qa.md) | Agent test đối chiếu story In review với AC, agent code sửa | Test có sẵn đều xanh nhưng còn 15 lỗi khi dùng thật; `React.lazy` không có xử lý lỗi nên mất mạng là trắng web | Đi thử bằng trình duyệt theo từng AC; mỗi lỗi có một TC chống lặp |
| Sửa DEF-16…27 (nhóm "T5 nếu kịp") | [build-story.md](./build-story.md) + [build-test.md](./build-test.md) | Agent test đối chiếu 10 story T5, agent code sửa | Test component báo đạt nhưng thanh tiến độ vẫn xanh trên Chromium vì `accent-color` không có tác dụng | Lỗi về màu, hình thì phải nhìn bằng trình duyệt thật, không chỉ kiểm tên class |
| Sửa DEF-28 (log Places) | [build-story.md](./build-story.md) + [build-test.md](./build-test.md) | Ghi log từng lần gọi Places theo lỗi nêu ở PR #14 | Places trả `{}` khi không tìm thấy, schema cũ coi là lỗi nên log sẽ báo sai | Coi thiếu `places` là danh sách rỗng, tách `not-found` khỏi `failed` |
| Hồ sơ Tuần 5 (6 đầu ra) | [release-skill.md](./release-skill.md) + 4 module `release-*.md` | Cập nhật bản đầu ở PR #14 theo `main` hiện tại | Hai bên đánh trùng mã DEF-01…04 cho lỗi khác nhau; bảng UAT lệch cột; số liệu và ảnh theo bản cũ | Giữ mã đang dùng trên `main`, đổi mã bản kia và ghi bảng quy đổi; chụp lại ảnh bằng script; chỗ chưa đo ghi [TBD] |
| Sửa DEF-32 (lịch AI không cần khoá Places) | [build-story.md](./build-story.md) + [build-test.md](./build-test.md) | Sửa theo lần thử đầu tiên với khoá Gemini thật | Mọi test đều đặt đủ ba khoá nên không thấy lỗi; tham số `temperature` theo tài liệu cũ | Thêm test thiếu từng khoá; tra lại trang Gemini 3 trước khi gọi thật, ghi mã lỗi Gemini vào log |
| Sửa DEF-34 (chất lượng lịch AI) | [build-story.md](./build-story.md) + [build-test.md](./build-test.md) | Sửa theo ba lịch Gemini thật do Tester đọc | Prompt ghi 3–5 hoạt động nhưng có ngày chỉ 1–2; bộ lọc trùng so nguyên chuỗi | Đưa số tối thiểu vào JSON Schema, đếm lại ở server và xin lại một lần; so tên đã bỏ dấu; log lý do gọi lại |
| Tối ưu giao diện và code web (DEC-14) | [ui-ux-skill.md](./ui-ux-skill.md) + [build-story.md](./build-story.md) | Chụp mọi màn ở 390 và 1280 px, liệt kê điểm yếu rồi sửa; Tester gửi thêm 4 chỗ khó dùng bằng bàn phím | Menu ⋯ đạt test trên jsdom nhưng bấm không có tác dụng trên Chromium vì menu đóng trước khi nút nhận sự kiện; thẻ gần đáy mở menu bị thanh dưới đáy che | Đi thử thêm, sửa, xoá, đổi thứ tự bằng Chromium ở 360 và 1280 px trước khi giao; menu tự mở lên trên khi thiếu chỗ |
| Đồng bộ số liệu và ảnh slide theo bản DEC-14 | [release-qa.md](./release-qa.md) + [showcase-pitch.md](./showcase-pitch.md) | Đếm lại test theo CI, chụp lại 4 ảnh slide từ dữ liệu minh hoạ trên Emulator | Slide 9 còn số bài và thanh biểu đồ của bản cũ; video vẫn là giao diện cũ | Đổi số, chỉnh thanh đúng tỷ lệ; ghi rõ video cần quay lại, không tự thay |
| Giảm thời gian chờ lần mở đầu | [build-story.md](./build-story.md) + [build-setup.md](./build-setup.md) | Tìm nguyên nhân từ một lần đo khoảng 9 giây trên web thật: web gọi hồ sơ xong mới gọi chuyến | Lần đo đầu trên bản dev không thấy nhanh hơn vì StrictMode gọi hai lần; phải đo lại khi tắt StrictMode. Bản đầu giữ lại câu trả lời gọi trước khi người dùng đổi màn, tài khoản sau có thể thấy chuyến của tài khoản trước (Tester bắt được trước khi merge) | Gọi song song, đo trước và sau với cùng độ trễ giả lập; bỏ câu trả lời chưa dùng khi đổi màn hoặc rời vùng riêng, có test đổi tài khoản |
| Đặt vùng chạy của API | [build-setup.md](./build-setup.md) | Tester đo web thật: API ở Washington (`iad1`), mỗi lần đọc dữ liệu 600–2.000 ms; đề xuất chuyển về Singapore | Chỉ đúng khi Firestore cũng ở Singapore, mà AI không tự xem được | Tách PR riêng, xác nhận vùng Firestore trước khi merge |
