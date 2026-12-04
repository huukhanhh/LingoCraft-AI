---
topic: User Stories – Scope 1 Tài khoản & Phân quyền
status: DRAFT
sources: [03-requirements/prd.md, 02-design-system/prototype-screens.md, 00-ai-harness/skill.md, 01-discovery/05-mvp-moscow.md]
updated: 04/12/2026
---

> **Liên kết ngữ cảnh:** [PRD](../prd.md) | [Product Backlog](../product-backlog.md) | [Open Decisions](../open-decisions.md) | [Prototype Screens](../../02-design-system/prototype-screens.md) | [Requirements Contract](../../00-ai-harness/requirements-contract.md) | [Glossary](../../00-ai-harness/glossary.md)

# User Stories — Scope 1: Tài khoản & Phân quyền (+ nền tảng, lỗi hệ thống)

**Từ viết tắt trong file:** US (User Story), AC (Acceptance Criterion), FR (yêu cầu chức năng), OTP (mã dùng một lần), E-SETUP / E-AUTH / E-ADMIN / E-SYSTEM (epic), A-n (giả định), OPEN-nn / REQ-OPEN-nn (câu hỏi mở GĐ2 / GĐ3). Nghĩa đầy đủ ở [glossary.md](../../00-ai-harness/glossary.md).

## TL;DR

- 13 story: 3 story nền tảng (E-SETUP), 7 story tài khoản (E-AUTH, trong đó US-AUTH-04 để Sau MVP), 2 story quản trị (E-ADMIN) và 1 story lỗi hệ thống (E-SYSTEM).
- Quy tắc OTP chưa chốt (OPEN-02). Story dùng giả định A-2: mã 6 chữ số, hết hạn sau 10 phút, sai 5 lần thì phải gửi mã mới, gửi lại sau 60 giây.
- Chữ hiển thị chưa có trong GĐ2 được ghi `[chữ: chờ GĐ2]`.

## Tổng quan

| ID | Story (tóm tắt) | FR | Màn hình | MoSCoW | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|---|---|
| US-SETUP-01 | Khởi tạo dự án React + Express, deploy Vercel | NFR-02, NFR-07 | — | Must | 3 | Sprint 1 | Ready |
| US-SETUP-02 | Xác thực phiên và vai trò phía server | FR-04, NFR-07, NFR-08 | — | Must | 3 | Sprint 1 | Ready |
| US-SETUP-03 | Log, giới hạn lượt và quản lý secret | NFR-06, NFR-12 | — | Must | 2 | Sprint 1 | Chờ REQ-OPEN-03 |
| US-AUTH-01 | Đăng nhập | FR-03 | AUTH-01 | Must | 2 | Sprint 1 | Ready |
| US-AUTH-02 | Đăng ký tài khoản | FR-01 | AUTH-02 | Must | 3 | Sprint 1 | Chờ OPEN-02 |
| US-AUTH-03 | Xác minh email bằng OTP | FR-02 | AUTH-03 | Must | 5 | Sprint 1 | Chờ OPEN-02 |
| US-AUTH-04 | Khôi phục mật khẩu | FR-10 | AUTH-04 | Should | 2 | Sau MVP | Chờ REQ-OPEN-02 |
| US-AUTH-05 | Biết vì sao bị gián đoạn truy cập | FR-04 | AUTH-05 | Must | 2 | Sprint 1 | Ready |
| US-AUTH-06 | Sửa hồ sơ cá nhân | FR-05 | USER-04 | Must | 3 | Sprint 2 | Chờ REQ-OPEN-01 |
| US-AUTH-07 | Lưu sở thích du lịch | FR-06 | USER-05 | Must | 2 | Sprint 1 | Chờ REQ-OPEN-01 |
| US-ADMIN-01 | Khoá / mở khoá tài khoản kèm email | FR-07, FR-08, FR-09 | ADMIN-02, ADMIN-03 | Must | 5 | Sprint 4 | Chờ OPEN-13 |
| US-ADMIN-02 | Tổng quan quản trị và nhật ký | FR-36 | ADMIN-01, ADMIN-04 | Should | 3 | Sprint 4 nếu kịp | Chờ OPEN-13 |
| US-SYSTEM-01 | Trang lỗi 403 / 404 / mất mạng | FR-31 | SYS-01 | Must | 2 | Sprint 1 | Ready |

```mermaid
flowchart LR
    SETUP1["US-SETUP-01"] --> SETUP2["US-SETUP-02"] --> AUTH2["US-AUTH-02"] --> AUTH3["US-AUTH-03"] --> AUTH1["US-AUTH-01"]
    SETUP2 --> AUTH5["US-AUTH-05"]
    SETUP2 --> SYS["US-SYSTEM-01"]
    AUTH1 --> AUTH6["US-AUTH-06"] & AUTH7["US-AUTH-07"]
    AUTH1 --> ADM1["US-ADMIN-01"] --> ADM2["US-ADMIN-02"]
    SETUP1 --> SETUP3["US-SETUP-03"]
```

## E-SETUP: Nền tảng

### US-SETUP-01: Khởi tạo dự án và deploy
**Là** đội phát triển, **tôi muốn** có khung React + Tailwind (frontend) và Node/Express (backend) chạy được trên Vercel, **để** mọi story sau có nơi chạy và demo.

- **Truy vết:** NFR-02, NFR-07 · [DEC: skill.md §2 stack]
- **Thực thể:** —
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-SETUP-01-AC01** (đường chính) — Given mã nguồn ở nhánh chính When đội deploy Then trang chủ và endpoint kiểm tra sức khoẻ của API trả về thành công trên URL Vercel.
- **US-SETUP-01-AC02** (bảo mật) — Given bản build frontend When tìm chuỗi khoá Gemini hoặc khoá Maps phía server trong bundle Then không tìm thấy.
- **US-SETUP-01-AC03** (biên) — Given thiếu một biến môi trường bắt buộc When server khởi động Then server dừng với thông báo nêu tên biến thiếu, không lộ giá trị.

**Ngoài phạm vi story:** giao diện người dùng, CI phức tạp.

### US-SETUP-02: Xác thực phiên và vai trò phía server
**Là** đội phát triển, **tôi muốn** mọi API dữ liệu kiểm tra phiên đăng nhập, trạng thái tài khoản và vai trò phía server, **để** không ai đọc được dữ liệu chỉ bằng cách đoán URL.

- **Truy vết:** FR-04, NFR-07, NFR-08 · F-S1-01, F-S1-03
- **Thực thể:** đọc UserAccount (trạng thái, vai trò)
- **Phụ thuộc:** US-SETUP-01
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-SETUP-02-AC01** — Given yêu cầu API không có phiên When gọi API dữ liệu Then trả lỗi 401 và không có dữ liệu.
- **US-SETUP-02-AC02** — Given tài khoản trạng thái locked còn giữ phiên cũ When gọi bất kỳ API dữ liệu nào Then trả lỗi 403 với mã `account-locked`.
- **US-SETUP-02-AC03** (quyền) — Given người dùng có vai trò user When gọi API quản trị Then trả lỗi 403.
- **US-SETUP-02-AC04** (quyền) — Given người dùng không phải thành viên chuyến X When gọi API đọc chuyến X Then trả lỗi 403, không lộ tên chuyến (AS-05).

**Ghi chú cho giai đoạn code:** test API cho 4 trường hợp trên.

### US-SETUP-03: Log, giới hạn lượt và secret
**Là** đội phát triển, **tôi muốn** ghi log gọi AI/Maps và giới hạn lượt tạo lịch AI theo người, **để** giữ chi phí trong 1.800.000 VNĐ (O4).

- **Truy vết:** NFR-06, NFR-12 · F-S2-04 (một phần)
- **Thực thể:** ghi AiPlanRequest
- **Câu hỏi mở / giả định:** REQ-OPEN-03 → A-14 (5 lần / người / ngày)
- **Điểm:** 2 [PROP]

**Acceptance Criteria**
- **US-SETUP-03-AC01** — Given một lần gọi AI kết thúc When ghi log Then log có thời điểm, thời gian xử lý, kết quả (thành công / lỗi / timeout) và không chứa token, mật khẩu, OTP.
- **US-SETUP-03-AC02** (biên) — Given người dùng đã tạo lịch AI 5 lần trong ngày (giờ Việt Nam) When yêu cầu lần thứ 6 Then API trả mã `ai-limit-reached` và không gọi Gemini.
- **US-SETUP-03-AC03** — Given hai yêu cầu có đầu vào giống hệt nhau trong cùng chuyến When yêu cầu thứ hai đến trong 24 giờ Then dùng lại kết quả đã có và không tính thêm lượt [PROP].

## E-AUTH: Tài khoản

### US-AUTH-01: Đăng nhập
**Là** Guest, **tôi muốn** đăng nhập bằng tài khoản của mình, **để** truy cập an toàn các chuyến đi được phép xem. [DOC: prototype-screens AUTH-01]

- **Truy vết:** FR-03 · F-S1-01
- **Màn hình:** AUTH-01 (`/auth/login`) · AC màn hình: AUTH-01-AC01…03
- **Thực thể:** đọc UserAccount
- **Quyền:** Guest
- **Phụ thuộc:** US-AUTH-03
- **Điểm:** 2 [PROP]

**Acceptance Criteria**
- **US-AUTH-01-AC01** (đường chính) — Given tài khoản active When nhập đúng email, mật khẩu và bấm Đăng nhập Then chuyển tới USER-01, hoặc tới đường dẫn nội bộ đang chờ nếu người dùng có quyền.
- **US-AUTH-01-AC02** (lỗi) — Given sai email hoặc mật khẩu When bấm Đăng nhập Then hiện một thông báo chung, không nói rõ trường nào sai `[chữ: chờ GĐ2]`.
- **US-AUTH-01-AC03** (biên) — Given tài khoản pending When đăng nhập đúng Then chuyển tới AUTH-03 để xác minh, không vào USER-01.
- **US-AUTH-01-AC04** (quyền) — Given tài khoản locked When đăng nhập đúng Then chuyển tới AUTH-05, không vào workspace (AUTH-01-AC03).

### US-AUTH-02: Đăng ký tài khoản
**Là** Guest, **tôi muốn** tạo tài khoản mới, **để** lưu và tham gia các chuyến du lịch. [DOC: AUTH-02]

- **Truy vết:** FR-01 · BR-12 · F-S1-01
- **Màn hình:** AUTH-02 (`/auth/register`) · AC màn hình: AUTH-02-AC01…03
- **Thực thể:** ghi UserAccount (pending), UserProfile (tên hiển thị)
- **Câu hỏi mở / giả định:** OPEN-02 → A-2
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-AUTH-02-AC01** (đường chính) — Given email chưa dùng, mật khẩu đạt chính sách When bấm Đăng ký Then tạo tài khoản trạng thái pending, gửi OTP và chuyển tới AUTH-03.
- **US-AUTH-02-AC02** (lỗi) — Given email đã có tài khoản When bấm Đăng ký Then không tạo tài khoản mới và hiện thông báo tại trường email `[chữ: chờ GĐ2]`.
- **US-AUTH-02-AC03** (lỗi) — Given gửi email OTP thất bại When đăng ký Then không hiện thông báo "đã gửi mã" và cho thử gửi lại.
- **US-AUTH-02-AC04** (quyền) — Given yêu cầu đăng ký có thêm trường vai trò admin When server xử lý Then tài khoản tạo ra vẫn chỉ có vai trò user (BR-12).

### US-AUTH-03: Xác minh email bằng OTP
**Là** Pending User, **tôi muốn** xác minh email bằng mã được gửi, **để** hoàn thành đăng ký tài khoản. [DOC: AUTH-03]

- **Truy vết:** FR-02 · F-S1-01
- **Màn hình:** AUTH-03 (`/auth/verify-email`) · AC màn hình: AUTH-03-AC01…03
- **Thực thể:** đọc, ghi UserAccount (trạng thái)
- **Câu hỏi mở / giả định:** OPEN-02 → A-2
- **Phụ thuộc:** US-AUTH-02
- **Điểm:** 5 [PROP]

**Acceptance Criteria**
- **US-AUTH-03-AC01** (đường chính) — Given mã OTP đúng và còn hạn When bấm Xác thực Then tài khoản chuyển active và người dùng vào USER-01, thấy màn hình rỗng "Bạn chưa có chuyến nào" [DOC: FLOW-01].
- **US-AUTH-03-AC02** (lỗi) — Given mã sai When bấm Xác thực Then tài khoản vẫn pending và hiện số lần thử còn lại.
- **US-AUTH-03-AC03** (biên) — Given mã đã quá 10 phút When bấm Xác thực Then báo mã hết hạn và gợi ý gửi mã mới.
- **US-AUTH-03-AC04** (biên) — Given đã sai 5 lần When nhập lần thứ 6 Then mã hiện tại bị vô hiệu, phải gửi mã mới.
- **US-AUTH-03-AC05** (biên) — Given vừa gửi mã When chưa đủ 60 giây Then nút Gửi lại bị vô hiệu và hiện số giây còn lại.

### US-AUTH-04: Khôi phục mật khẩu (Sau MVP, chờ PO)
**Là** Guest, **tôi muốn** yêu cầu đặt lại mật khẩu, **để** khôi phục khả năng truy cập tài khoản. [DOC: AUTH-04]

- **Truy vết:** FR-10 · REQ-OPEN-02
- **Màn hình:** AUTH-04 · AC màn hình: AUTH-04-AC01…03
- **Điểm:** 2 [PROP]

**Acceptance Criteria**
- **US-AUTH-04-AC01** — Given email đúng định dạng When gửi yêu cầu Then luôn hiện cùng một thông báo, dù email có tài khoản hay không (AUTH-04-AC03).
- **US-AUTH-04-AC02** — Given email có tài khoản When gửi yêu cầu Then email đặt lại được gửi tới hộp thư đó.

### US-AUTH-05: Biết vì sao bị gián đoạn truy cập
**Là** User, **tôi muốn** biết lý do quyền truy cập bị gián đoạn, **để** chọn được cách xử lý tiếp theo. [DOC: AUTH-05]

- **Truy vết:** FR-04 · F-S1-03
- **Màn hình:** AUTH-05 (`/auth/account-status`) · AC màn hình: AUTH-05-AC01…03
- **Thực thể:** đọc UserAccount (trạng thái)
- **Phụ thuộc:** US-SETUP-02
- **Điểm:** 2 [PROP]

**Acceptance Criteria**
- **US-AUTH-05-AC01** — Given API trả `account-locked` When người dùng đang ở bất kỳ màn nào Then chuyển tới AUTH-05 trạng thái "đã khoá", có hướng dẫn liên hệ hỗ trợ, không tự đăng nhập lại.
- **US-AUTH-05-AC02** — Given phiên hết hạn When người dùng thao tác Then chuyển tới AUTH-05 trạng thái "hết phiên" có nút về AUTH-01, đăng nhập xong quay lại trang cũ.
- **US-AUTH-05-AC03** (biên) — Given mất mạng When thao tác Then hiện banner mất mạng (SYS-01), không chuyển tới trạng thái "đã khoá" (AUTH-05-AC03).

### US-AUTH-06: Sửa hồ sơ cá nhân
**Là** User, **tôi muốn** chỉnh sửa thông tin hồ sơ, **để** giữ thông tin liên hệ và nhận diện chính xác. [DOC: USER-04]

- **Truy vết:** FR-05 · F-S1-02
- **Màn hình:** USER-04 (`/app/profile`) · AC màn hình: USER-04-AC01…03
- **Thực thể:** đọc, ghi UserProfile (tên hiển thị, avatar, số điện thoại)
- **Quyền:** chỉ chính chủ
- **Câu hỏi mở / giả định:** OPEN-05 → A-5; REQ-OPEN-01 (Must hay P1)
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-AUTH-06-AC01** (đường chính) — Given đang ở USER-04 When sửa tên, số điện thoại, tải ảnh hợp lệ và bấm Lưu Then thông tin mới hiển thị ở USER-04 và ở danh sách thành viên các chuyến.
- **US-AUTH-06-AC02** (lỗi) — Given tên để trống When bấm Lưu Then báo lỗi tại trường tên và không lưu.
- **US-AUTH-06-AC03** (biên) — Given ảnh lớn hơn 2 MB hoặc không phải JPG/PNG/WebP When tải lên Then báo lỗi và giữ ảnh cũ [PROP].
- **US-AUTH-06-AC04** (quyền) — Given người dùng A When gửi yêu cầu sửa hồ sơ của người dùng B Then server từ chối 403.
- **US-AUTH-06-AC05** — Email không sửa được trên màn này (USER-04-AC03).

### US-AUTH-07: Lưu sở thích du lịch
**Là** User (P1, P2), **tôi muốn** lưu những sở thích du lịch của mình, **để** nhận được gợi ý phù hợp hơn trong tương lai. [DOC: USER-05]

- **Truy vết:** FR-06 · F-S1-02 · dùng ở FR-14
- **Màn hình:** USER-05 (`/app/preferences`) · AC màn hình: USER-05-AC01…03
- **Thực thể:** đọc, ghi UserProfile (sở thích, nhịp độ)
- **Câu hỏi mở / giả định:** OPEN-05 → A-5 (sở thích: phượt, nghỉ dưỡng, ẩm thực, văn hoá; nhịp độ: thư thả, vừa phải, dày đặc)
- **Điểm:** 2 [PROP]

**Acceptance Criteria**
- **US-AUTH-07-AC01** — Given chọn "ẩm thực" và "thư thả" When bấm Lưu Then lần mở lại USER-05 thấy đúng hai lựa chọn này.
- **US-AUTH-07-AC02** — Given chưa chọn gì When bấm Bỏ qua Then vẫn tạo chuyến bình thường (USER-05-AC01).
- **US-AUTH-07-AC03** — Given đã lưu sở thích When mở TRIP-02 Then sở thích được điền sẵn và sửa được cho riêng lần tạo đó.

## E-ADMIN: Quản trị

### US-ADMIN-01: Khoá / mở khoá tài khoản kèm email
**Là** System Admin, **tôi muốn** tìm tài khoản và khoá hoặc mở khoá sau khi xác nhận lại, **để** xử lý tài khoản vi phạm mà không thay đổi nhầm tài khoản. [DOC: ADMIN-02, ADMIN-03]

- **Truy vết:** FR-07, FR-08, FR-09 · BR-10 · F-S1-03
- **Màn hình:** ADMIN-02 (`/admin/users`), ADMIN-03 (dialog) · AC màn hình: ADMIN-02-AC01…03, ADMIN-03-AC01…03
- **Thực thể:** đọc, ghi UserAccount (trạng thái); ghi AdminAuditLog
- **Quyền:** chỉ System Admin
- **Câu hỏi mở / giả định:** OPEN-13 → A-13
- **Phụ thuộc:** US-SETUP-02, US-AUTH-05
- **Điểm:** 5 [PROP]

**Acceptance Criteria**
- **US-ADMIN-01-AC01** (đường chính) — Given Admin chọn tài khoản active và nhập lý do ít nhất 10 ký tự When bấm Xác nhận khoá Then trạng thái thành locked trên ADMIN-02, mọi phiên của tài khoản bị thu hồi, email thông báo được gửi, nhật ký có một bản ghi (AS-12).
- **US-ADMIN-01-AC02** (lỗi) — Given lý do trống When bấm Xác nhận Then nút bị vô hiệu (ADMIN-03-AC01).
- **US-ADMIN-01-AC03** (lỗi) — Given khoá thành công nhưng gửi email thất bại When kết thúc Then tài khoản vẫn locked, Admin thấy cảnh báo riêng "chưa gửi được email", nhật ký ghi lỗi email (BR-10).
- **US-ADMIN-01-AC04** — Given tài khoản locked When Admin mở khoá với lý do Then trạng thái thành active, email thông báo được gửi, nhật ký ghi lại.
- **US-ADMIN-01-AC05** (quyền) — Given người dùng thường When mở `/admin/users` hoặc gọi API quản trị Then thấy 403 (ADMIN-02-AC01).
- **US-ADMIN-01-AC06** (bảo mật) — ADMIN-02 không hiển thị mật khẩu, OTP, token.

### US-ADMIN-02: Tổng quan quản trị và nhật ký (Should)
**Là** System Admin, **tôi muốn** có trang tổng quan và xem lịch sử thao tác quản trị, **để** truy vết các quyết định đã thực hiện. [DOC: ADMIN-01, ADMIN-04]

- **Truy vết:** FR-36 · F-S1-03
- **Màn hình:** ADMIN-01, ADMIN-04 · AC màn hình: ADMIN-01-AC01…03, ADMIN-04-AC01…03
- **Thực thể:** đọc AdminAuditLog
- **Điểm:** 3 [PROP]

**Acceptance Criteria**
- **US-ADMIN-02-AC01** — Given đã có thao tác khoá When mở ADMIN-04 Then thấy bản ghi với thời điểm, người thao tác, đối tượng, lý do, kết quả.
- **US-ADMIN-02-AC02** — ADMIN-01 không hiển thị số liệu mà hệ thống chưa cung cấp (ADMIN-01-AC03).
- **US-ADMIN-02-AC03** (quyền) — Không có thao tác sửa hay xoá nhật ký từ giao diện hay API (ADMIN-04-AC03).

## E-SYSTEM: Lỗi hệ thống

### US-SYSTEM-01: Trang lỗi chung
**Là** mọi người dùng, **tôi muốn** nhận thông báo rõ ràng khi có lỗi hệ thống, **để** phục hồi hoặc chuyển sang phương án khác. [DOC: SYS-01]

- **Truy vết:** FR-31 · NFR-07
- **Màn hình:** SYS-01 · AC màn hình: SYS-01-AC01…03
- **Điểm:** 2 [PROP]

**Acceptance Criteria**
- **US-SYSTEM-01-AC01** — Given route không tồn tại When mở Then thấy trang 404 có nút về dashboard.
- **US-SYSTEM-01-AC02** — Given API trả 403 When mở trang chuyến Then thấy trạng thái không có quyền, không thấy dữ liệu chuyến (AS-05).
- **US-SYSTEM-01-AC03** — Given mất mạng When đang ở bất kỳ trang nào Then có banner mất mạng, form đang nhập không bị xoá.
- **US-SYSTEM-01-AC04** — Không thông báo lỗi nào chứa stack trace, đường dẫn máy chủ hay token.

## Bàn giao

- **04-architecture:** UserAccount, UserProfile, AdminAuditLog; cơ chế thu hồi phiên khi khoá; middleware kiểm vai trò.
- **Vibe Code:** Sprint 1 làm E-SETUP, US-AUTH-01/02/03/05/07, US-SYSTEM-01; Sprint 2 US-AUTH-06; Sprint 4 E-ADMIN (xem [product-backlog.md](../product-backlog.md)).
