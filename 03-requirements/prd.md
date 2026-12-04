---
topic: PRD
status: DRAFT
sources: [00-ai-harness/skill.md, 00-ai-harness/ui-ux-skill.md, 01-discovery/02-problem-statement.md, 01-discovery/03-product-vision.md, 01-discovery/05-mvp-moscow.md, 01-discovery/personas/persona-01-student.md, 01-discovery/personas/persona-02-working-pro.md, 02-design-system/prototype-screens.md]
updated: 04/12/2026
---

> **Liên kết ngữ cảnh:** [Requirements Skill](../00-ai-harness/requirements-skill.md) | [Requirements Contract](../00-ai-harness/requirements-contract.md) | [Skill Discovery (SSOT)](../00-ai-harness/skill.md) | [Problem Statement](../01-discovery/02-problem-statement.md) | [Product Vision](../01-discovery/03-product-vision.md) | [MVP MoSCoW](../01-discovery/05-mvp-moscow.md) | [Prototype Screens](../02-design-system/prototype-screens.md) | [Product Backlog](./product-backlog.md) | [Open Decisions](./open-decisions.md)

# PRD — TrekMate MVP (Product Requirements Document)

**Từ viết tắt trong file:** PRD (tài liệu yêu cầu sản phẩm), FR (yêu cầu chức năng), BR (quy tắc nghiệp vụ), NFR (yêu cầu phi chức năng), F-Sn-nn (tính năng thứ nn của Scope n), OKR/KR (mục tiêu / kết quả then chốt O1–O5), OTP (mã dùng một lần), POI (địa điểm), A-n (giả định), OPEN-nn (câu hỏi mở GĐ2), REQ-OPEN-nn (câu hỏi mở GĐ3). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- MVP 4 tuần gồm **9 tính năng Must** thuộc 3 Scope, được tách thành **36 FR** (29 Must), **12 BR** và **12 NFR**. 7 tính năng Should/Could chỉ ghi một dòng `Sau MVP`.
- Mọi FR đều truy về một tính năng trong `05-mvp-moscow.md` hoặc một màn hình `P0` của GĐ2. Có 4 FR suy ra từ màn hình (tạo chuyến, danh sách chuyến, tổng quan chuyến, trang lỗi) vì tính năng Must cần chúng để chạy.
- 13 câu hỏi `OPEN-xx` của GĐ2 vẫn mở. PRD dùng giả định A-1…A-14 (ghi trong [open-decisions.md](./open-decisions.md)) để không chặn sprint. Toàn bộ mức tin cậy là **trung bình** vì đầu vào GĐ1, GĐ2 đều đang `DRAFT`.

## 1. Mục tiêu bản phát hành

- **Vấn đề giải quyết:** khách du lịch tự túc và nhóm bạn trẻ phải dùng 4–6 công cụ rời rạc để lập lịch, chia việc và chia tiền; AI thông thường gợi ý sai địa điểm, lộ trình đi ngược đường, chia tiền cuối chuyến dễ gây mâu thuẫn [DOC: 02-problem-statement §1].
- **Persona ưu tiên:** P1 Bạn An, sinh viên, trưởng nhóm du lịch tiết kiệm (lập kế hoạch cho 4 người); P2 Anh Tuấn, nhân viên văn phòng, đi ngắn ngày, lập kế hoạch trên laptop [DOC: personas].
- **Tiêu chí thành công:** O1 (đủ 3 Scope, AI < 30 giây, uptime ≥ 99,5%), O2 (100% POI có toạ độ thực, dự toán chính xác ≥ 90%), O3 (CSAT ≥ 85%) [DOC: 03-product-vision §3].

## 2. Phạm vi và bảng tính năng nguồn

`05-mvp-moscow.md` chưa có mã tính năng. GĐ3 cấp mã `F-Sn-nn` theo thứ tự trong từng nhóm, tên chép nguyên văn [DOC: 05-mvp-moscow §2].

| Mã | Tính năng (nguyên văn MoSCoW) | Scope | MoSCoW | Phạm vi |
|---|---|---|---|---|
| F-S1-01 | Đăng ký & đăng nhập qua xác thực OTP Email | 1 | Must | MVP |
| F-S1-02 | Cập nhật hồ sơ cá nhân: Avatar, số điện thoại, gu du lịch (sở thích) | 1 | Must | MVP ⚠ REQ-OPEN-01 |
| F-S1-03 | Cơ chế Admin khóa/mở khóa tài khoản vi phạm (Revoke Token) kèm email thông báo | 1 | Must | MVP |
| F-S2-01 | Lập lịch trình tự động bằng Gemini (< 30s) theo điểm đến, số ngày, ngân sách, gu đi | 2 | Must | MVP |
| F-S2-02 | Bản đồ tương tác Google Maps: kéo thả điểm tham quan, trích xuất tọa độ POI, tính lộ trình ngắn nhất tránh đi ngược đường | 2 | Must | MVP |
| F-S2-03 | Phân công Checklist công việc nhóm Realtime qua Link/QR (ToDo → InProgress → Done) | 2 | Must | MVP |
| F-S3-01 | Phân bổ hạn mức tự động theo tỷ lệ vàng: Di chuyển 30%, Phòng 30%, Ăn uống 25%, Dự phòng 15% | 3 | Must | MVP |
| F-S3-02 | Bóc tách chi phí thực tế, trừ tự động, trực quan hóa Pie Chart & cảnh báo đỏ khi chi tiêu > 90% | 3 | Must | MVP |
| F-S3-03 | Thuật toán tính chênh lệch bù trừ và tự động sinh mã VietQR thanh toán nhóm một chạm | 3 | Must | MVP |
| F-S1-04 | Đăng nhập nhanh bằng tài khoản Google (OAuth2) | 1 | Should | Sau MVP |
| F-S2-04 | Caching dữ liệu lịch trình mẫu để giảm request Gemini | 2 | Should | Sau MVP (một phần thành NFR-06) |
| F-S2-05 | Liên kết chia sẻ chuyến đi chế độ chỉ đọc | 2 | Should | Sau MVP |
| F-S2-06 | Bộ lọc tìm kiếm POI theo danh mục và mức chi phí | 2 | Should | Sau MVP |
| F-S2-07 | Bình luận dưới chuyến đi | 2 | Could | Sau MVP |
| F-S2-08 | Xuất lịch trình ra PDF hoặc ảnh Infographic | 2 | Could | Sau MVP |
| F-S3-04 | Gợi ý homestay, khách sạn hợp ngân sách từng ngày | 3 | Could | Sau MVP |

Ghi chú: MoSCoW ghi "Gemini 1.5 Flash API". PRD không ghim tên model vì model cụ thể có thể bị ngừng; model được chốt khi tích hợp [INF: requirements-contract §8].

### Ngoài phạm vi (Won't Have)

Đặt phòng khách sạn và vé máy bay trực tiếp; cổng thanh toán quốc tế; thời tiết thời gian thực; ứng dụng native iOS/Android; mạng xã hội du lịch, livestream [DEC: skill.md §3 Luật 2], [DOC: 05-mvp-moscow §2], [DOC: prototype-screens §1.4]. Thêm: **xác nhận giao dịch ngân hàng tự động** (VietQR chỉ là thông tin chuyển khoản) [DOC: prototype-screens §1.3 mục 5].

```mermaid
flowchart TD
    MVP["TrekMate MVP - 4 sprint"] --> S1["Scope 1: Tai khoan & Phan quyen"]
    MVP --> S2["Scope 2: Lich trinh & Cong viec"]
    MVP --> S3["Scope 3: Ngan sach & Chi phi"]
    S1 --> F11["F-S1-01 OTP"] & F12["F-S1-02 Ho so, gu"] & F13["F-S1-03 Admin khoa"]
    S2 --> F21["F-S2-01 Lich AI"] & F22["F-S2-02 Ban do"] & F23["F-S2-03 Checklist nhom"]
    S3 --> F31["F-S3-01 Han muc"] & F32["F-S3-02 Chi phi, canh bao"] & F33["F-S3-03 Quyet toan, VietQR"]
```

## 3. Vai trò người dùng

Theo actor của GĐ2 [DOC: prototype-screens §1.2]. Quyền chi tiết trong chuyến chưa chốt (OPEN-01); PRD dùng giả định **A-1**.

| Vai trò | Là ai | Xác định bằng | Được làm gì (A-1) | Câu hỏi mở |
|---|---|---|---|---|
| Guest | Chưa đăng nhập | không có phiên | Xem trang giới thiệu, đăng ký, đăng nhập, mở link mời (phải đăng nhập để tham gia) | — |
| Pending User | Đã đăng ký, chưa xác minh OTP | trạng thái tài khoản phía server | Chỉ nhập OTP, gửi lại OTP | OPEN-02 |
| User | Đã xác minh, không bị khoá | phiên hợp lệ, kiểm phía server | Quản lý hồ sơ, sở thích, tạo chuyến, xem các chuyến mình thuộc về | — |
| Trip Organizer | Người tạo chuyến | là người tạo chuyến | Toàn quyền chuyến: sửa thông tin, lịch trình, ngân sách; mời, thu hồi lời mời; sửa, xoá mọi task và khoản chi | OPEN-01 |
| Trip Member | Đã chấp nhận lời mời | là thành viên chuyến | Xem mọi phần của chuyến; tạo task, sửa task mình tạo hoặc được giao; thêm khoản chi, sửa và xoá khoản chi mình tạo | OPEN-01, OPEN-10 |
| System Admin | Quản trị tài khoản | vai trò Admin kiểm phía server | Tìm tài khoản, khoá và mở khoá, xem nhật ký quản trị. Không mặc nhiên xem dữ liệu chuyến | OPEN-13 |

## 3b. Thực thể nghiệp vụ

Từ vựng chung cho User Stories. Schema và API chi tiết thuộc `04-architecture/` và phải dùng đúng tên này [PROP].

| Thực thể | Ý nghĩa | Thuộc tính chính | Dùng ở FR |
|---|---|---|---|
| UserAccount | Tài khoản đăng nhập | email, trạng thái (pending, active, locked), vai trò (user, admin) | FR-01…04, FR-07…09 |
| UserProfile | Hồ sơ và gu du lịch | tên hiển thị, avatar, số điện thoại (tuỳ chọn), sở thích, nhịp độ | FR-05, FR-06, FR-14 |
| Trip | Một chuyến đi | tên, điểm đến, ngày đi, ngày về, số người dự kiến, người tạo | FR-11…13 |
| TripMember | Thành viên của chuyến | người dùng, vai trò trong chuyến, ngày tham gia | FR-20…22 |
| Invite | Lời mời tham gia | mã mời, hạn dùng, trạng thái (active, revoked, expired) | FR-20, FR-21 |
| ItineraryItem | Một hoạt động trong lịch trình | ngày, thứ tự, giờ bắt đầu, thời lượng, tên, địa điểm, toạ độ (có thể trống), chi phí ước tính, nguồn (ai, thủ công), trạng thái xác minh | FR-15…19 |
| AiPlanRequest | Một lần yêu cầu AI | đầu vào, thời gian xử lý, kết quả, lỗi | FR-14, FR-15, NFR-01, NFR-06 |
| Task | Công việc nhóm | tiêu đề, mô tả, người phụ trách, hạn, trạng thái (todo, in_progress, done) | FR-23, FR-24 |
| Budget | Hạn mức chuyến | tổng hạn mức, tỷ lệ 4 hạng mục | FR-25…27 |
| Expense | Khoản chi thực tế | số tiền, nội dung, ngày, hạng mục, người trả, danh sách người cùng chịu, người tạo | FR-26…29 |
| Settlement | Kết quả quyết toán | thời điểm tính, danh sách khoản chuyển (người gửi, người nhận, số tiền), trạng thái (hợp lệ, cần tính lại) | FR-29, FR-30 |
| PayeeBankInfo | Thông tin nhận tiền VietQR | ngân hàng, số tài khoản, tên chủ tài khoản; lý do thu: để sinh VietQR | FR-30 |
| AdminAuditLog | Nhật ký quản trị | người thao tác, đối tượng, hành động, lý do, kết quả, thời điểm | FR-08, FR-09 |

## 4. Yêu cầu chức năng (FR)

| ID | Yêu cầu ("Hệ thống phải…") | Tính năng | Vai trò | MoSCoW | Phạm vi | Màn hình | Nguồn |
|---|---|---|---|---|---|---|---|
| FR-01 | Cho phép tạo tài khoản bằng tên hiển thị, email, mật khẩu và gửi mã OTP tới email đó | F-S1-01 | Guest | Must | MVP | AUTH-02 | [DEC: skill.md §2 Scope 1] |
| FR-02 | Chỉ kích hoạt tài khoản khi người dùng nhập đúng OTP còn hạn (A-2) | F-S1-01 | Pending User | Must | MVP | AUTH-03 | [DEC: skill.md §2], OPEN-02 |
| FR-03 | Cho phép đăng nhập bằng email, mật khẩu và đăng xuất | F-S1-01 | Guest, User | Must | MVP | AUTH-01 | [DOC: 05-mvp-moscow] |
| FR-04 | Từ chối mọi truy cập dữ liệu của tài khoản bị khoá hoặc phiên hết hạn và cho biết trạng thái | F-S1-03 | User | Must | MVP | AUTH-05 | [DOC: prototype-screens AUTH-05] |
| FR-05 | Cho phép người dùng sửa tên hiển thị, avatar, số điện thoại của chính mình | F-S1-02 | User | Must | MVP | USER-04 | [DOC: 05-mvp-moscow], ⚠ REQ-OPEN-01 |
| FR-06 | Cho phép người dùng lưu, bỏ chọn sở thích du lịch và nhịp độ; không bắt buộc để tạo chuyến | F-S1-02 | User | Must | MVP | USER-05 | [DOC: 05-mvp-moscow], ⚠ REQ-OPEN-01 |
| FR-07 | Cho phép Admin tìm tài khoản theo email hoặc tên và xem trạng thái | F-S1-03 | System Admin | Must | MVP | ADMIN-02 | [DEC: skill.md §2] |
| FR-08 | Cho phép Admin khoá hoặc mở khoá tài khoản với lý do bắt buộc, thu hồi mọi phiên của tài khoản bị khoá, ghi nhật ký | F-S1-03 | System Admin | Must | MVP | ADMIN-03 | [DEC: skill.md §2] |
| FR-09 | Gửi email thông báo cho chủ tài khoản khi bị khoá hoặc mở khoá | F-S1-03 | Hệ thống | Must | MVP | ADMIN-03 | [DEC: skill.md §2] |
| FR-10 | Cho phép yêu cầu đặt lại mật khẩu qua email mà không tiết lộ email có tài khoản hay không | — | Guest | Should | Chờ PO | AUTH-04 | [INF: AUTH-04 P1], ⚠ REQ-OPEN-02 |
| FR-11 | Cho phép người dùng tạo chuyến với tên, điểm đến, ngày đi, ngày về, số người (A-3) | F-S2-01 | User | Must | MVP | USER-02 | [INF: F-S2-01 cần một chuyến để gắn lịch trình] |
| FR-12 | Hiển thị danh sách chuyến mà người dùng là thành viên, chia sắp diễn ra / đã qua | F-S2-01 | User | Must | MVP | USER-01 | [INF: prototype-screens USER-01 P0] |
| FR-13 | Hiển thị tổng quan chuyến: thông tin, thành viên, trạng thái lịch trình, số task còn lại, ngân sách tóm tắt | F-S2-01, F-S2-03, F-S3-02 | Trip Member | Must | MVP | TRIP-01 | [INF: prototype-screens TRIP-01 P0] |
| FR-14 | Gửi yêu cầu tạo lịch trình AI theo điểm đến, số ngày, số người, ngân sách, sở thích, nhịp độ | F-S2-01 | Trip Organizer | Must | MVP | TRIP-02 | [DEC: skill.md §2], OPEN-06 |
| FR-15 | Cho xem trước lịch trình AI theo ngày; chỉ lưu khi người dùng bấm Áp dụng; khi AI lỗi luôn có đường nhập tay | F-S2-01 | Trip Organizer | Must | MVP | TRIP-03 | [DOC: prototype-screens AS-02, AS-03] |
| FR-16 | Hiển thị lịch trình theo từng ngày với giờ, địa điểm, chi phí ước tính, nhãn xác minh | F-S2-01 | Trip Member | Must | MVP | TRIP-04 | [DOC: prototype-screens TRIP-04] |
| FR-17 | Cho phép thêm, sửa, xoá, đổi thứ tự hoạt động (kéo thả hoặc nút lên/xuống) | F-S2-01, F-S2-02 | Trip Organizer | Must | MVP | TRIP-04, TRIP-05 | [DOC: 05-mvp-moscow "kéo thả"], OPEN-07 |
| FR-18 | Hiển thị các hoạt động có toạ độ của ngày đang chọn trên bản đồ, đồng bộ chọn giữa danh sách và marker | F-S2-02 | Trip Member | Must | MVP | TRIP-06 | [DOC: prototype-screens AS-04] |
| FR-19 | Đề xuất thứ tự tham quan trong ngày theo tổng quãng đường ngắn nhất (A-8), cho xem trước rồi áp dụng hoặc huỷ | F-S2-02 | Trip Organizer | Must | MVP | TRIP-06 | [DEC: skill.md §2], OPEN-08 |
| FR-20 | Cho phép tạo link và QR mời cho cùng một lời mời, sao chép, thu hồi | F-S2-03 | Trip Organizer | Must | MVP | TRIP-07 | [DEC: skill.md §2 "qua liên kết link/QR"], OPEN-04 |
| FR-21 | Cho phép người nhận mở lời mời, đăng nhập nếu cần, tham gia đúng chuyến, không tạo thành viên trùng | F-S2-03 | Guest, User | Must | MVP | USER-03 | [DOC: prototype-screens AS-06] |
| FR-22 | Hiển thị danh sách thành viên và trạng thái lời mời của chuyến | F-S2-03 | Trip Member | Should | MVP nếu kịp | TRIP-08 | [INF: TRIP-08 P1] |
| FR-23 | Cho phép tạo, sửa, giao task cho thành viên chuyến, đặt hạn, chuyển trạng thái ToDo → InProgress → Done | F-S2-03 | Trip Member | Must | MVP | TRIP-10 | [DEC: skill.md §2] |
| FR-24 | Đồng bộ thay đổi checklist tới các thành viên đang mở chuyến mà không cần tải lại trang (NFR-09) | F-S2-03 | Trip Member | Must | MVP | TRIP-09 | [DEC: skill.md §2 "Realtime"] |
| FR-25 | Cho phép đặt tổng hạn mức và tự chia 4 hạng mục theo BR-01; cho sửa tỷ lệ khi tổng bằng 100% (A-9) | F-S3-01 | Trip Organizer | Must | MVP | BUD-01 | [DEC: skill.md §2 Scope 3], OPEN-09 |
| FR-26 | Hiển thị tổng hạn mức, đã chi, còn lại, tỷ lệ sử dụng và biểu đồ tròn theo hạng mục, kèm bảng số tương đương | F-S3-02 | Trip Member | Must | MVP | BUD-02 | [DEC: skill.md §2] |
| FR-27 | Cảnh báo theo ngưỡng BR-02 cho toàn chuyến và từng hạng mục; khi vượt 100% hiển thị số tiền vượt | F-S3-02 | Trip Member | Must | MVP | BUD-02 | [DEC: skill.md §2], [DOC: AS-08] |
| FR-28 | Cho phép ghi, sửa, xoá khoản chi thực tế với người trả và người cùng chịu; tổng đã chi cập nhật ngay | F-S3-02 | Trip Member | Must | MVP | BUD-03, BUD-04 | [DEC: skill.md §2], OPEN-10 |
| FR-29 | Tính quyết toán: đã trả, phải chịu, chênh lệch của từng người và danh sách khoản chuyển cân bằng (BR-05) | F-S3-03 | Trip Member | Must | MVP | BUD-05 | [DEC: skill.md §2], OPEN-11 |
| FR-30 | Sinh VietQR và thông tin chuyển khoản dạng chữ cho từng khoản chuyển khi người nhận đã có thông tin ngân hàng | F-S3-03 | Trip Member liên quan | Must | MVP | BUD-06 | [DEC: skill.md §2 "VietQR chuẩn NAPAS 247"], OPEN-12 |
| FR-31 | Hiển thị trang 403, 404, mất mạng, lỗi dịch vụ phụ có lối quay lại, không lộ thông tin nội bộ | — | Mọi vai trò | Must | MVP | SYS-01 | [INF: SYS-01 P0, NFR-07] |
| FR-32 | Trang giới thiệu cho Guest | — | Guest | Could | Sau MVP | PUB-01 | [INF: PUB-01 P2] |
| FR-33 | Đăng nhập bằng Google | F-S1-04 | Guest | Should | Sau MVP | — | [DOC: 05-mvp-moscow] |
| FR-34 | Liên kết chia sẻ chuyến chỉ đọc | F-S2-05 | Trip Organizer | Should | Sau MVP | — | [DOC: 05-mvp-moscow] |
| FR-35 | Bộ lọc POI theo danh mục, chi phí | F-S2-06 | Trip Organizer | Should | Sau MVP | — | [DOC: 05-mvp-moscow] |
| FR-36 | Tổng quan quản trị và trang nhật ký quản trị | F-S1-03 | System Admin | Should | MVP nếu kịp | ADMIN-01, ADMIN-04 | [INF: ADMIN-01/04 P1] |

F-S2-07, F-S2-08, F-S3-04 (Could) chưa có FR; viết khi PO đưa vào sprint.

## 5. Quy tắc nghiệp vụ (BR)

| ID | Quy tắc | Áp dụng cho | Nguồn |
|---|---|---|---|
| BR-01 | Hạn mức mặc định chia Di chuyển 30%, Lưu trú 30%, Ăn uống 25%, Dự phòng 15%. Số tiền từng hạng mục làm tròn xuống đến đồng, phần dư cộng vào Dự phòng | FR-25 | [DEC: skill.md §2]; làm tròn [PROP] |
| BR-02 | Ngưỡng cảnh báo theo tỷ lệ đã chi ÷ hạn mức: < 80% xanh/trung tính; 80–90% vàng; > 90% đỏ; > 100% hiển thị thêm số tiền vượt. Luôn có chữ và số, không chỉ màu | FR-27 | [DEC: ui-ux-skill.md Luật 3], [DOC: AS-08] |
| BR-03 | Tổng đã chi chỉ cộng khoản chi thực tế đã lưu, không cộng chi phí ước tính của lịch trình | FR-16, FR-26 | [DOC: prototype-screens AS-07] |
| BR-04 | Tiền là số nguyên VNĐ. Khoản chi > 0. Hạn mức > 0. Hiển thị dạng `1.200.000 ₫` | FR-25, FR-28 | [DOC: prototype-screens §4.2, BUD-04] |
| BR-05 | Quyết toán: chênh lệch = đã trả − phải chịu. Tổng phải nhận = tổng phải trả. Không tạo khoản chuyển 0 ₫. Mặc định chia đều trong số người cùng chịu, phần lẻ dồn cho người trả (A-11). Danh sách chuyển ghép người nợ nhiều nhất với người được nhận nhiều nhất cho đến hết | FR-29 | [DOC: AS-09, §8.3 ví dụ], OPEN-11, cách ghép [PROP] |
| BR-06 | Khi một khoản chi được thêm, sửa, xoá sau lần tính quyết toán, kết quả cũ chuyển sang "cần tính lại" và không được dùng để sinh QR | FR-29, FR-30 | [DOC: AS-11] |
| BR-07 | Sinh VietQR không đồng nghĩa đã thanh toán. Hệ thống không hiển thị trạng thái "Thanh toán thành công" trong MVP | FR-30 | [DOC: AS-10] |
| BR-08 | Ngày về không trước ngày đi. Số người là số nguyên từ 1 đến 20 (A-3) | FR-11 | [DOC: USER-02], giới hạn [PROP] |
| BR-09 | Người phụ trách task, người trả và người cùng chịu khoản chi phải là thành viên hiện tại của chuyến | FR-23, FR-28 | [DOC: TRIP-10, BUD-04] |
| BR-10 | Khoá tài khoản bắt buộc có lý do; khoá thu hồi mọi phiên; email thông báo thất bại không huỷ thao tác khoá và được ghi riêng trong nhật ký | FR-08, FR-09 | [DOC: ADMIN-03] |
| BR-11 | Lịch trình AI chỉ được lưu khi người dùng bấm Áp dụng. Hoạt động không khớp được địa điểm thật thì không có toạ độ, gắn nhãn "Chưa có vị trí" và không có marker | FR-15, FR-18 | [DEC: skill.md §3 Luật 1], [DOC: TRIP-06] |
| BR-12 | Form đăng ký công khai chỉ tạo vai trò User. Vai trò Admin chỉ gán phía server | FR-01 | [DOC: AUTH-02-AC02] |

## 6. Yêu cầu phi chức năng (NFR)

| ID | Nhóm | Yêu cầu đo được | Cách đo | Nguồn |
|---|---|---|---|---|
| NFR-01 | Hiệu năng | 95% yêu cầu tạo lịch trình AI (chuyến ≤ 5 ngày) trả kết quả hoặc lỗi trong < 30 giây; quá 30 giây thì dừng và báo lỗi | log thời gian xử lý phía server theo `AiPlanRequest` | [DEC: skill.md §2 KPI], O1; 95% và ≤ 5 ngày [PROP] |
| NFR-02 | Độ sẵn sàng | Uptime ≥ 99,5% trong thời gian nghiệm thu | dịch vụ giám sát uptime gọi trang chủ và API mỗi 5 phút | O1 |
| NFR-03 | Độ tin cậy AI | 100% marker trên bản đồ có toạ độ lấy từ Google Places/Geocoding, không lấy toạ độ do AI tự sinh | kiểm thử với bộ 10 chuyến mẫu: đếm marker không có nguồn Places | O2, [DEC: skill.md §3 Luật 1] |
| NFR-04 | Độ chính xác dự toán | Chênh lệch giữa tổng chi phí ước tính và tổng thực chi ≤ 10% trên chuyến thử nghiệm | so sánh trên các chuyến thử có ghi đủ chi phí | O2; cách đo [TBD] |
| NFR-05 | Hài lòng | CSAT ≥ 85% trong đợt thử nghiệm | khảo sát sau phiên dùng thử | O3 |
| NFR-06 | Chi phí | Tổng chi API và hạ tầng ≤ 1.800.000 VNĐ; mỗi người tối đa 5 lần tạo lịch AI mỗi ngày (A-14); dùng lại kết quả khi đầu vào trùng | log lượt gọi AI/Maps theo ngày, cảnh báo khi đạt 80% ngân sách | O4; số lượt [PROP], REQ-OPEN-03 |
| NFR-07 | Bảo mật | Khoá Gemini, Google Maps phía server và mọi secret chỉ nằm ở server Node/Express; mọi API dữ liệu chuyến kiểm tra phiên và tư cách thành viên | rà mã client và bundle; test API với tài khoản không thuộc chuyến (AS-05) | [INF: requirements-contract §6] |
| NFR-08 | Bảo mật | Vai trò Admin và trạng thái khoá kiểm tra phía server; tài khoản bị khoá bị từ chối ở mọi API ngay sau khi khoá | test API với phiên cũ của tài khoản vừa khoá | [DEC: skill.md §2 "Revoke Token"] |
| NFR-09 | Đồng bộ | Thay đổi task hiển thị cho thành viên khác đang mở chuyến trong ≤ 5 giây | test hai trình duyệt | [DEC: "Realtime"]; 5 giây [PROP] |
| NFR-10 | Tương thích | Mọi màn `P0` dùng được ở chiều rộng 360px và zoom 200% trên Chrome, Edge, Safari bản mới nhất | test UI-21 | [DOC: prototype-screens §4.3, §8.4] |
| NFR-11 | Truy cập | Tương phản chữ đạt WCAG AA; mọi dialog dùng được bằng bàn phím; biểu đồ có bảng số tương đương | test UI-22, công cụ kiểm tra tương phản | [DOC: design-tokens-v2 §2, prototype-screens §4.3] |
| NFR-12 | Quan sát | Ghi log mỗi lần gọi AI, Maps (thời gian, kết quả, lỗi) và mỗi thao tác Admin; log không chứa mật khẩu, OTP, token | rà log mẫu | [INF: O4, BR-10] |

## 7. Phụ thuộc bên ngoài & rủi ro

| Phụ thuộc / rủi ro | FR bị ảnh hưởng | Cách giảm | Nguồn |
|---|---|---|---|
| Gemini chậm, hết quota hoặc model bị ngừng | FR-14, FR-15 | Timeout 30 giây, đường nhập tay, giới hạn lượt, cấu hình tên model | [DOC: skill.md AUDIT-03], NFR-01, NFR-06 |
| AI gợi ý địa điểm không có thật | FR-15, FR-18 | Đối chiếu Places, gắn "Chưa có vị trí" (BR-11) | [DEC: Luật 1] |
| Google Maps không tải hoặc hết quota | FR-18, FR-19 | Danh sách chữ vẫn dùng được (AS-04) | [DOC: TRIP-06] |
| Gửi email OTP và email thông báo thất bại | FR-01, FR-02, FR-09 | Cho gửi lại OTP; khoá vẫn hiệu lực khi email lỗi (BR-10) | [DOC: AUTH-03, ADMIN-03] |
| Quy tắc chia tiền, quyền trong chuyến chưa chốt | FR-23, FR-28, FR-29 | Giả định A-1, A-10, A-11; hỏi PO (open-decisions) | OPEN-01, OPEN-10, OPEN-11 |

## 8. Ghi chú mâu thuẫn đầu vào

| Mâu thuẫn | Xử lý |
|---|---|
| KPI AI < 30 giây (skill.md, O1) nhưng case study ghi 45 giây và `01-market-and-needs.md` ghi "30 đến 45 giây" | NFR-01 dùng < 30 giây vì là `[DEC]`. Báo lại GĐ1 (R-1 trong open-decisions) |
| F-S1-02 là Must nhưng màn USER-04, USER-05 là `P1` | Giữ Must theo MoSCoW, hỏi PO: REQ-OPEN-01 |
| Khôi phục mật khẩu (AUTH-04, P1) không có trong MoSCoW | FR-10 ở trạng thái Chờ PO: REQ-OPEN-02 |
| Màn ADMIN-01, ADMIN-04 dùng chung `US-ADMIN-01` với ADMIN-02/03 | Tách thành US-ADMIN-01 (khoá, P0) và US-ADMIN-02 (tổng quan, nhật ký, P1) để story vừa sprint |
| Tên "SmartTrip Web" trong design tokens, component library | Dùng TrekMate theo skill.md; báo lại GĐ2 (R-2) |

## Giả định

Danh sách đầy đủ A-1…A-14 kèm "nếu sai thì" ở [open-decisions.md](./open-decisions.md) §2.

## Bàn giao

- **User Stories:** mỗi FR Must có ít nhất một story; xem [product-backlog.md](./product-backlog.md) §3 ma trận truy vết.
- **04-architecture:** dùng §3 vai trò, §3b thực thể nghiệp vụ, BR-01…12, NFR-06…09, NFR-12 để thiết kế schema Firestore, API Express và quy tắc quyền.
- **Vibe Code:** NFR-01, NFR-03, NFR-09 thành test tự động hoặc kịch bản kiểm thử; NFR-12 thành cấu hình log.
