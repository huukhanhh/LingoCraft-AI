---
topic: API Specification (Express)
status: DRAFT
sources: [03-requirements/prd.md, 03-requirements/user-stories/us-01-auth-and-profile.md, 03-requirements/user-stories/us-02-ai-itinerary-generator.md, 03-requirements/user-stories/us-03-interactive-map-routing.md, 03-requirements/user-stories/us-04-group-task-checklist.md, 03-requirements/user-stories/us-05-budget-expense-vietqr.md, 04-architecture/db-schema.md, 04-architecture/ai-contract.md, 00-ai-harness/decision-log.md]
updated: 15/12/2026
---

> **Liên kết ngữ cảnh:** [Architecture Skill](../00-ai-harness/architecture-skill.md) | [Module API](../00-ai-harness/architecture-api.md) | [DB Schema](./db-schema.md) | [AI Contract](./ai-contract.md) | [Software Architecture](./software-architecture.md) | [Product Backlog](../03-requirements/product-backlog.md)

# Đặc tả API — Node.js + Express

**Từ viết tắt trong file:** API, REST, HTTP, JSON, US / AC, BR, ID token (token đăng nhập Firebase), T3 / T4 / T5 (tuần code theo DEC-03). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- **31 dòng endpoint** dưới `/api/v1`, chia theo tuần code: 6 cho T3 (nền tảng, tài khoản), 18 cho T4 (chuyến, lịch AI, mời nhóm, checklist), 7 "nếu kịp" ở T5 (hồ sơ, ngân sách, quyết toán, Admin).
- Đăng nhập, đăng xuất dùng **Firebase Auth SDK ở client**; API chỉ nhận `Authorization: Bearer <ID token>` và kiểm token, trạng thái tài khoản, vai trò, tư cách thành viên chuyến.
- Lỗi luôn có dạng `{ "error": { "code": "...", "message": "..." } }`; mã lỗi ở §5.
- Checklist, khoản chi, lịch trình hiển thị realtime bằng Firestore listener ở client (§6), không qua API.

## 1. Quy ước chung

| Mục | Quy ước |
|---|---|
| Base path | `/api/v1` |
| Xác thực | `Authorization: Bearer <Firebase ID token>`; API gọi `verifyIdToken(token, checkRevoked = true)` |
| Định dạng | JSON UTF-8; tiền là số nguyên VNĐ; ngày `YYYY-MM-DD` |
| Lỗi | `{ "error": { "code": "not-trip-member", "message": "<chữ người dùng thấy>" } }`, không có stack trace |
| Idempotency | `POST` tạo lịch AI, áp dụng lịch, tham gia chuyến, tạo khoản chi nhận header `Idempotency-Key` (UUID do client sinh); trùng khoá trong 10 phút trả lại kết quả cũ |
| Phân trang | `?limit=20&cursor=<id>` cho danh sách Admin; danh sách trong chuyến không phân trang (≤ 20 thành viên) |
| CORS | Chỉ cho origin của SPA (biến `WEB_ORIGIN`) |
| Request ID | Mỗi response có header `X-Request-Id`, cũng ghi vào log |

## 2. Middleware

```mermaid
flowchart LR
    R["requestId"] --> A["auth: verifyIdToken"] --> S["accountStatus"] --> P["role / tripAccess"] --> V["validate (Zod)"] --> H["handler"] --> E["errorHandler"]
```

| Middleware | Làm gì | Lỗi |
|---|---|---|
| `auth` | Không có token → 401. Token hỏng, hết hạn, bị thu hồi → 401 | `unauthenticated`, `session-expired` |
| `accountStatus` | Claim `status = locked` hoặc user `disabled` → 403. `pending` chỉ được gọi `/auth/otp/*` và `GET /me` | `account-locked`, `account-pending` |
| `requireAdmin` | Claim `role != admin` → 403 | `forbidden` |
| `tripAccess(level)` | Đọc `trips/{tripId}`; uid không thuộc `memberIds` hoặc chuyến không tồn tại → 403 không kèm tên chuyến (US-SETUP-02-AC04, DEC-12); cần Organizer mà không phải → 403 | `not-trip-member`, `not-trip-organizer` |
| `validate` | Zod schema từ `packages/shared` | `validation-failed` (kèm `fields`) |
| `errorHandler` | Bắt mọi lỗi, ghi log kèm requestId, trả 500 `internal` | `internal` |

## 3. Bảng endpoint

| # | Method | Path | Mô tả | Quyền | US | Tuần |
|---|---|---|---|---|---|---|
| 1 | GET | `/health` | Kiểm tra sống, dùng cho giám sát uptime (NFR-02) | Công khai | US-SETUP-01 | T3 |
| 2 | POST | `/auth/register` | Tạo tài khoản pending, gửi OTP | Công khai | US-AUTH-02 | T3 |
| 3 | POST | `/auth/otp/verify` | Xác minh OTP, kích hoạt tài khoản | Pending | US-AUTH-03 | T3 |
| 4 | POST | `/auth/otp/resend` | Gửi lại OTP (sau 60 giây) | Pending | US-AUTH-03 | T3 |
| 4b | POST | `/auth/google` | Kích hoạt tài khoản đăng nhập bằng Google, không cần OTP | Pending, phiên Google | FR-33 | T5 |
| 5 | GET | `/me` | Hồ sơ, trạng thái, vai trò của tôi | Pending, User | US-AUTH-01, US-AUTH-05 | T3 |
| 6 | PUT | `/me/preferences` | Lưu sở thích, nhịp độ | User | US-AUTH-07 | T3 |
| 7 | PATCH | `/me/profile` | Sửa tên, avatar, số điện thoại | User | US-AUTH-06 | T5 nếu kịp |
| 8 | GET | `/trips` | Chuyến của tôi (sắp diễn ra / đã qua) | User | US-TRIP-01 | T4 |
| 9 | POST | `/trips` | Tạo chuyến, người tạo là Organizer | User | US-TRIP-02 | T4 |
| 10 | GET | `/trips/:tripId` | Tổng quan chuyến (thông tin, thành viên, số task chưa xong, ngân sách tóm tắt) | Member | US-TRIP-03 | T4 |
| 11 | PATCH | `/trips/:tripId` | Sửa thông tin chuyến | Organizer | US-TRIP-03 | T4 |
| 11b | DELETE | `/trips/:tripId` | Xoá chuyến cùng toàn bộ collection con, lời mời và yêu cầu AI | Organizer | DEC-23 | T5 |
| 12 | POST | `/trips/:tripId/ai-plans` | Sinh lịch AI xem trước | Organizer | US-PLAN-01 | T4 |
| 12b | GET | `/trips/:tripId/ai-plans` | Danh sách lịch AI đã tạo | Organizer | US-PLAN-01 | T5 |
| 12c | GET | `/trips/:tripId/ai-plans/samples` | Lịch mẫu cùng điểm đến, số ngày | Organizer | F-S2-04 | T5 |
| 12d | POST | `/trips/:tripId/ai-plans/samples/:sampleId` | Mở lịch mẫu thành bản xem trước | Organizer | F-S2-04 | T5 |
| 13 | GET | `/trips/:tripId/ai-plans/:requestId` | Lấy trạng thái, preview | Organizer | US-PLAN-01 | T4 |
| 14 | POST | `/trips/:tripId/ai-plans/:requestId/apply` | Áp dụng preview vào lịch trình | Organizer | US-PLAN-01 | T4 |
| 14b | POST | `/trips/:tripId/ai-plans/:requestId/locate` | Tìm vị trí cho bản xem trước, mỗi lần một phần | Organizer | US-PLAN-01, US-PLAN-03 | T5 |
| 14c | POST | `/trips/:tripId/items/locate` | Tìm nốt vị trí cho lịch AI đã áp dụng | Organizer | US-PLAN-03 | T5 |
| 15 | POST | `/trips/:tripId/items` | Thêm hoạt động thủ công | Organizer | US-PLAN-02 | T4 |
| 16 | PATCH | `/trips/:tripId/items/:itemId` | Sửa hoạt động | Organizer | US-PLAN-02 | T4 |
| 17 | DELETE | `/trips/:tripId/items/:itemId` | Xoá hoạt động | Organizer | US-PLAN-02 | T4 |
| 18 | PUT | `/trips/:tripId/days/:day/order` | Đổi thứ tự trong ngày | Organizer | US-PLAN-02 | T4 |
| 18b | GET | `/trips/:tripId/places?kind=&area=` | Địa điểm theo loại quanh điểm đến | Organizer | FR-35 | T5 |
| 18c | POST | `/trips/:tripId/places` | Thêm một địa điểm trong danh sách vào lịch | Organizer | FR-35 | T5 |
| 19 | POST | `/trips/:tripId/invites` | Tạo lời mời (link + QR) | Organizer | US-COLLAB-01 | T4 |
| 20 | DELETE | `/trips/:tripId/invites/:code` | Thu hồi lời mời | Organizer | US-COLLAB-01 | T4 |
| 21 | GET | `/invites/:code` | Xem lời mời (tên chuyến, ngày, người mời) | User | US-COLLAB-01 | T4 |
| 22 | POST | `/invites/:code/accept` | Tham gia chuyến | User | US-COLLAB-01 | T4 |
| 22b | POST · DELETE | `/trips/:tripId/share` | Tạo hoặc tắt link chỉ để xem | Organizer | FR-34 | T5 |
| 22c | GET | `/shared/:code` | Xem lịch trình qua link | Công khai | FR-34 | T5 |
| 22d | DELETE | `/trips/:tripId/members/:uid` | Thành viên tự rời chuyến hoặc Organizer mời thành viên khác ra | Chính thành viên đó hoặc Organizer | DEC-24 | T5 |
| 23 | POST | `/trips/:tripId/tasks` | Tạo task | Member | US-COLLAB-04 | T4 |
| 24 | PATCH | `/trips/:tripId/tasks/:taskId` | Sửa, giao, đổi trạng thái task | Người tạo, người được giao, Organizer | US-COLLAB-04 | T4 |
| 25 | DELETE | `/trips/:tripId/tasks/:taskId` | Xoá task | Người tạo, Organizer | US-COLLAB-04 | T4 |
| 25b | GET · POST · DELETE | `/trips/:tripId/comments[/:commentId]` | Xem (50 mới nhất), gửi, xoá bình luận trong chuyến | Member; xoá: người viết hoặc Organizer | F-S2-07 | T5 |
| 26 | PUT | `/trips/:tripId/budget` | Đặt hạn mức, tỷ lệ | Organizer | US-BUDGET-01 | T5 nếu kịp |
| 27 | POST · PATCH · DELETE | `/trips/:tripId/expenses[/:expenseId]` | Ghi, sửa, xoá khoản chi | Member; sửa xoá: người tạo, Organizer | US-BUDGET-03 | T5 nếu kịp |
| 28 | POST | `/trips/:tripId/settlements` | Tính quyết toán | Member | US-BUDGET-04 | T5 nếu kịp |
| 29 | PUT | `/trips/:tripId/payees/me` | Lưu thông tin nhận tiền | Member | US-BUDGET-05 | T5 nếu kịp |
| 30 | GET | `/admin/users?q=` | Tìm tài khoản | Admin | US-ADMIN-01 | T5 nếu kịp |
| 31 | POST | `/admin/users/:uid/lock` · `/unlock` | Khoá / mở khoá kèm lý do, gửi email | Admin | US-ADMIN-01 | T5 nếu kịp |

Đề xuất tuyến trong ngày (US-PLAN-03) và nhật ký quản trị (US-ADMIN-02) chưa có endpoint vì đã chuyển ra ngoài hai tuần code (DEC-03); thiết kế khi đưa lại vào sprint. VietQR sinh ở client từ `payees` + `settlements` (chuỗi theo chuẩn VietQR), không cần endpoint riêng [PROP].

## 4. Chi tiết endpoint của T3 và các endpoint rủi ro cao

### 2. `POST /auth/register`
- **Input:** `{ displayName: string; email: string; password: string }`: tên 2–50 ký tự (db-schema `users`), email chuẩn hoá chữ thường, mật khẩu 8–128 ký tự (prototype AUTH-02 "Ít nhất 8 ký tự", trần 128 `[PROP]`). Schema `registerInputSchema` trong `packages/shared`; trường lạ như `role` bị bỏ.
- **Các bước:** tạo user Firebase Auth (Admin SDK) → đặt claim `{ status: 'pending', role: 'user' }` (BR-12) → tạo `users/{uid}` → sinh OTP 6 số, lưu băm ở `otpCodes/{uid}` → gửi email.
- **Output:** `201 { uid }`. Client đăng nhập bằng SDK rồi chuyển AUTH-03.
- **Lỗi:** `email-already-in-use` 409 (kèm `fields.email`) · `validation-failed` 400 · `email-send-failed` 502 (tài khoản vẫn tạo, xoá `otpCodes/{uid}` để gửi lại ngay được). Bước ghi claim / `users` / `otpCodes` lỗi → xoá tài khoản dở dang, trả 500 `internal`.
- **AC phủ:** US-AUTH-02-AC01…; NFR-12 (không log mật khẩu, OTP).

### 3. `POST /auth/otp/verify`
- **Input:** `{ code: string }` (6 chữ số).
- **Các bước (một transaction trên `otpCodes/{uid}`):** không có mã hoặc hết hạn → `otp-expired`; `attemptsLeft = 0` → `otp-attempts-exceeded`; sai → giảm `attemptsLeft` → `otp-invalid` kèm `attemptsLeft`; đúng → xoá `otpCodes/{uid}`, claim `status: 'active'`, `users.status = 'active'`, `emailVerified = true`. Email trên Firebase Auth khác `users.email` → `forbidden`, không kích hoạt. Lần sai thứ 5 giữ document với `attemptsLeft = 0` thay vì xoá, để lần 6 báo đúng `otp-attempts-exceeded` (US-AUTH-03-AC04) `[PROP]`. Tài khoản đã active gọi lại → 200, không ghi.
- **Output:** `200 { status: 'active' }`. Client gọi `getIdToken(true)` để lấy claim mới.
- **Lỗi:** `otp-invalid` 400 · `otp-expired` 400 · `otp-attempts-exceeded` 429.
- **AC phủ:** US-AUTH-03-AC01…AC04.

### 4. `POST /auth/otp/resend`
- **Input:** không có. **Quyền:** Pending (bộ `pendingOrActive`).
- **Các bước:** còn trong 60 giây kể từ `lastSentAt` → `otp-resend-too-soon`; ngược lại sinh mã mới thay mã cũ (5 lượt, hạn 10 phút tính lại) → gửi tới `users.email` (không lấy email trong token); email lỗi → xoá mã, `email-send-failed` 502.
- **Output:** `200 { retryAfterSec: 60 }`. Tài khoản đã active → `200 { retryAfterSec: 0 }`, không gửi.
- **Lỗi:** `otp-resend-too-soon` 429 kèm `retryAfterSec` (US-AUTH-03-AC05) · `email-send-failed` 502.

### 4b. `POST /auth/google` (FR-33, DEC-18)
- **Input:** không có. Client chuyển sang trang Google, quay về `/auth/google` rồi `signInWithCredential` (thiếu `VITE_GOOGLE_CLIENT_ID` thì `signInWithPopup`) rồi gọi ngay.
- **Các bước:** token phải có `sign_in_provider = google.com`, `email_verified`, và tài khoản Google được nối phải cùng email, ngược lại `forbidden`. Đã active và `users.email` trùng email đang đăng nhập → 200, không ghi. Chưa active → xoá Auth user, `users/{uid}`, `otpCodes/{uid}` rồi tạo tài khoản mới cùng email (đã xác minh, nối Google, tên theo Google 2–50 ký tự, claim `active` / `user`). Đã active nhưng `users.email` là email khác (chủ cũ tự đổi email trên Firebase) → trả tài khoản cũ về `users.email`, gỡ Google, thu hồi phiên, rồi tạo tài khoản mới.
- **Output:** `200 { status: 'active', customToken? }`. Có `customToken` thì client `signInWithCustomToken` để vào tài khoản mới; không có thì phiên vừa mở đã đủ claim.
- **Lỗi:** `forbidden` 403 · `account-locked` 403. Phiên Google gọi `/auth/otp/resend` → `validation-failed` 400.

### 5. `GET /me`
- **Quyền:** Pending, User (bộ `pendingOrActive`); locked hoặc user bị disable → 403 `account-locked`.
- **Output:** `200 { uid, email, displayName, status, role }`. `status`, `role` lấy từ custom claim trên token, `displayName` từ `users/{uid}` (null khi chưa có).
- **FE dùng:** sau đăng nhập và khi vào `/app/*`: `pending` → AUTH-03, `account-locked` → AUTH-05 (US-AUTH-01-AC03, AC04).
- **Phụ:** tài khoản active mà token còn `email_verified: false` và email còn trùng `users.email` thì đánh dấu đã xác minh trên Firebase Auth (DEC-18); lỗi thì bỏ qua.

### 12. `POST /trips/:tripId/ai-plans`
- **Input:** `AiPlanInput` trừ các trường lấy từ chuyến ([ai-contract.md](./ai-contract.md) §3.1). Header `Idempotency-Key`.
- **Các bước và lỗi:** theo [ai-contract.md](./ai-contract.md) §6–§7.
- **Output:** `200 { requestId, status: 'succeeded', preview }` hoặc `202 { requestId, status: 'running' }`.

### 12b. `GET /trips/:tripId/ai-plans`
- **Output:** tối đa 10 mục mới nhất, mỗi mục `{ requestId, status, preview, createdAt, options }`; `options` là sở thích, nhịp độ, ngân sách, ghi chú đã nhập (DEC-16).
- **Chỉ gồm** lịch tạo thành công của chính người gọi, còn khớp điểm đến, số ngày, số người của chuyến. Không trừ lượt, không giới hạn 24 giờ.

### 14. `POST /trips/:tripId/ai-plans/:requestId/apply`
- **Input:** `{ mode?: 'replace' | 'again' }`. `again` dùng khi người dùng chủ động áp dụng lại một lịch đã `applied`; cũng thay lịch hiện có. Chuyến đã có lịch mà thiếu `mode` → `409 itinerary-exists` để FE hỏi xác nhận (US-PLAN-01-AC06).
- **Các bước:** transaction kiểm tra chuyến và xoá items cũ (nếu replace) + ghi items mới + `aiRequests.status = 'applied'`. Gọi lại khi đã `applied` mà không có `again` → trả 200 như cũ, không ghi lần hai (US-PLAN-01-AC02).

### 14b, 14c. Tìm vị trí địa điểm
- **Trả về:** 14b trả như `GET /ai-plans/:requestId`; 14c trả `{ pending: number }` là số địa điểm còn chờ. Web gọi lại tới khi hết, và dừng khi một lần gọi không bớt được địa điểm nào.
- **Các bước:** tìm trong khoảng 8 giây theo [ai-contract.md](./ai-contract.md) §5. Chỉ xét hoạt động do AI gợi ý, có tên địa điểm, chưa xác minh và chưa hỏi. Nominatim lỗi vẫn trả 200, địa điểm giữ "Chưa có vị trí".
- **14c:** không ghi đè hoạt động vừa bị sửa tên địa điểm hoặc xoá trong lúc tìm.

### 12c, 12d. Lịch mẫu (F-S2-04, DEC-22)
- **12c:** tối đa 6 mục mới nhất, bỏ mục cùng nhịp độ và sở thích với một lịch trong 12b, mỗi mục `{ id, pace, interests, activities }` (`activities` là số hoạt động).
- **12d:** tạo một `aiRequests` ở trạng thái `succeeded` cho người gọi, chi phí nhân theo số người của chuyến; trả như #13. Sau đó dùng 14, 14b như lịch AI thường. Không gọi Gemini, không trừ lượt. Gọi lại thì trả bản cũ.
- **Lỗi:** mẫu hết hạn, khác điểm đến hoặc số ngày → `not-found` 404.

### 18b, 18c. Tìm địa điểm (FR-35, DEC-19)
- **18b:** `kind` là `sight` · `food` · `cafe` · `stay`. Bỏ `area` thì API tự nhận khu vực từ điểm đến của chuyến. Trả `PlacesResponse`: `area` (`null` khi không nhận ra), `areas` để chọn tay, `places` nhiều nhất 60 nơi. Không gọi dịch vụ ngoài.
- **18c:** nhận `{ area, placeId, day }`, trả 204. Tên và toạ độ lấy từ dữ liệu của server, bỏ qua giá trị client gửi (BR-11). Hoạt động mới có `source = 'manual'`, `verified = true`.
- **Lỗi:** thiếu hoặc sai `kind`, ngày ngoài chuyến → `validation-failed` 400; `placeId` không có trong danh sách → `not-found` 404.

### 22. `POST /invites/:code/accept`
- **Các bước:** transaction: lời mời `active` và chưa hết hạn → đã là thành viên thì trả 200 (không tạo trùng, FR-21) → chuyến đủ 20 người → `trip-full` → thêm `members/{uid}`, thêm uid vào `memberIds`.
- **Lỗi:** `invite-not-found` 404 · `invite-expired` 410 · `invite-revoked` 410 · `trip-full` 409.

### 22b, 22c. Link chỉ để xem (FR-34, DEC-17)
- **22b:** `POST` trả `201 { code }`; đang chia sẻ thì trả lại mã cũ. `DELETE` trả 204, link cũ hết dùng ngay; tạo lại sẽ ra mã mới.
- **22c:** trả đúng các trường của `SharedTrip` trong `packages/shared`: `name`, `destination`, `startDate`, `endDate`, `items` (không có `estimatedCost`). Không trả mã chuyến, uid, thành viên, công việc, ngân sách.
- **Lỗi:** mã sai hoặc đã tắt → `not-found` 404, cùng một lời báo. Mã 192 bit ngẫu nhiên nên không đoán được.

### 31. `POST /admin/users/:uid/lock`
- **Input:** `{ reason: string }` ≥ 10 ký tự (A-13).
- **Các bước:** `updateUser(uid, { disabled: true })` → claim `status: 'locked'` → `revokeRefreshTokens(uid)` → `users.status = 'locked'` → gửi email → ghi `adminAuditLogs` (email lỗi ghi `result: 'email-failed'`, không huỷ khoá — BR-10).
- **Lỗi:** `cannot-lock-self` 400 · `user-not-found` 404.

Các endpoint còn lại theo cùng mẫu: Quyền ở §3, input là kiểu trong [db-schema.md](./db-schema.md), kiểm BR tương ứng, lỗi lấy từ §5. GĐ4 bổ sung chi tiết vào file này khi làm story (module `build-docs`).

## 5. Mã lỗi dùng chung

| Mã | HTTP | Ý nghĩa | FE xử lý |
|---|---|---|---|
| `unauthenticated` | 401 | Không có hoặc sai token | Về AUTH-01 |
| `session-expired` | 401 | Token hết hạn hoặc bị thu hồi | AUTH-05 trạng thái hết phiên |
| `account-locked` | 403 | Tài khoản bị khoá | AUTH-05 trạng thái bị khoá, đăng xuất |
| `account-pending` | 403 | Chưa xác minh OTP | Về AUTH-03 |
| `forbidden` | 403 | Không đủ vai trò | SYS-01 trang 403 |
| `not-trip-member` | 403 | Không thuộc chuyến | SYS-01 trang 403, không hiện tên chuyến |
| `not-trip-organizer` | 403 | Cần quyền Organizer | Ẩn nút; nếu vẫn gọi thì toast |
| `validation-failed` | 400 | Dữ liệu sai, có `fields` | Hiện lỗi dưới từng trường |
| `not-found` | 404 | Không có tài nguyên | SYS-01 trang 404 |
| `email-already-in-use` | 409 | Email đã đăng ký | Lỗi dưới trường email |
| `otp-invalid` · `otp-expired` · `otp-attempts-exceeded` · `otp-resend-too-soon` | 400 / 429 | Xem §4 | AUTH-03 |
| `email-send-failed` | 502 | Không gửi được email | Nút Gửi lại |
| `ai-limit-reached` | 429 | Hết lượt AI trong ngày, kèm `resetAt` | TRIP-02, gợi ý tự thêm |
| `ai-in-progress` [PROP] | 409 | Đang chạy một yêu cầu AI khác đầu vào cho cùng chuyến, không trừ lượt | TRIP-02, giữ dữ liệu đã nhập, cho thử lại |
| `ai-invalid-output` · `ai-timeout` · `ai-unavailable` | 502 / 504 / 503 | Xem ai-contract §7 | TRIP-03 trạng thái lỗi |
| `itinerary-exists` | 409 | Cần xác nhận thay thế lịch | Dialog xác nhận |
| `invite-not-found` · `invite-expired` · `invite-revoked` · `trip-full` | 404 / 410 / 409 | Xem §4 | USER-03 |
| `budget-ratio-invalid` | 400 | Tổng tỷ lệ khác 100 | BUD-01 |
| `settlement-stale` | 409 | Quyết toán cần tính lại (BR-06) | BUD-05 |
| `cannot-lock-self` · `user-not-found` | 400 / 404 | Admin | ADMIN-03 |
| `internal` | 500 | Lỗi khác | SYS-01 lỗi dịch vụ |

Chữ người dùng thấy lấy nguyên văn từ `prototype-screens.md`; chỗ chưa có ghi `[chữ: chờ GĐ2]` khi code.

## 6. Realtime (client đọc thẳng Firestore)

| Dữ liệu | Màn hình | Listener | Điều kiện Rules |
|---|---|---|---|
| `trips/{tripId}/tasks` | TRIP-09, TRIP-10 | `onSnapshot`, order by `createdAt` | active và thành viên |
| `trips/{tripId}/items` | TRIP-04, TRIP-06 | `onSnapshot`, order by `day`, `order` | active và thành viên |
| `trips/{tripId}/expenses` | BUD-02, BUD-03 | `onSnapshot` | active và thành viên |
| `trips/{tripId}` + `members` | TRIP-01, TRIP-08 | `onSnapshot` | active và thành viên |

Ghi luôn qua API; listener nhận thay đổi trong ≤ 5 giây (NFR-09).

## Giả định

A-1 (quyền trong chuyến), A-2 (OTP), A-4 (lời mời), A-9…A-13. Đổi giả định thì sửa cột Quyền và bảng lỗi.

## Bàn giao

- **GĐ4:** mỗi nhóm endpoint một router trong `apps/api/src/routes/`; Zod schema dùng chung ở `packages/shared`; test Supertest cho mỗi dòng lỗi ở §4, §5 với Firestore Emulator.

## Bổ sung hợp đồng T3–T4 và ngân sách [PROP]

- Các schema gửi lên và kiểu phản hồi dùng chung ở `packages/shared/src/mvp.ts`, `budget.ts`. Mật khẩu đăng ký 8–128 ký tự. Giữ luồng đăng ký, xác minh và gửi lại mã ở §4 #2–4. `retryAfterSec` thuộc phản hồi gửi lại mã. GET /me trả thêm các trường hồ sơ đã lưu gồm `phone`, `avatarUrl`, `interests` và `pace`. Trạng thái và vai trò đọc từ claim.
- #8 trả mảng Trip. #9, #27 hỗ trợ Idempotency-Key cho thao tác tạo. #10 trả TripView kèm thành viên, lịch, việc, trạng thái ngân sách, số lời mời. Chỉ người tổ chức thấy mã mời. #11 nhận một phần TripInput. #15–17 trả 204, PATCH nhận null để xoá giờ, thời lượng, chi phí. #18 nhận itemIds chứa đúng tập hoạt động trong ngày. #22 trả tripId. #23–24 trả id.
- #26 nhận tổng nhóm và tỷ lệ. #27 nhận ExpenseInput, chỉ người tạo hoặc người tổ chức được sửa, xoá. Mọi thay đổi đánh dấu settlements/latest là stale trong cùng transaction. POST trùng khoá trả id của khoản chi đã lưu và không ghi đè; client gửi lại nội dung khác sau khi mất phản hồi thì PATCH tiếp vào id đó (DEF-16). #28 lưu kết quả, giao diện đọc lại #10. #29 chỉ ghi thông tin nhận tiền của chính người gọi.
- GET `/trips/:tripId/settlements/:index/qr?version=<computedAt ISO>` bổ sung cho US-BUDGET-05-AC06. Máy chủ kiểm tra thành viên, phiên bản quyết toán còn hiệu lực và vai trò người chuyển, người nhận hoặc người tổ chức. Trả amount và payee hoặc null. Không lưu cache. Không cho client đọc trực tiếp tài khoản người khác. Client tạo VietQR tại chỗ.
- #7 nhận `displayName`, `phone`, `avatarUrl` và trả 204. Không cho đổi email, trạng thái, vai trò hoặc sửa hồ sơ khác. Tên và ảnh được cập nhật trong các bản ghi thành viên cùng transaction.
- #30 tìm theo tiền tố email hoặc tên, tối đa 40 tài khoản trên mỗi trường. Tên được thử các cách viết: nguyên văn, chữ thường, chữ hoa, hoa đầu câu, hoa đầu mỗi từ (DEF-27). #31 nhận lý do từ 10 đến 500 ký tự. Ghi trạng thái và nhật ký theo batch, sau khi gửi email thành công mới đánh dấu `ok`. Khi gửi thất bại vẫn phản hồi 200 với `result: 'email-failed'`. Chỉ Admin có quyền đọc `GET /admin/audit` (100 thao tác mới nhất), mỗi dòng kèm [PROP] `actor`, `target` dạng "Tên (email)" đọc từ `users` lúc xem, bỏ trống khi tài khoản không còn.
- [PROP] Màn hình khôi phục gọi `sendPasswordResetEmail` của Firebase Auth. Phản hồi giống nhau cho tài khoản có sẵn, chưa tồn tại và bị vô hiệu hoá. Không bổ sung API nhận mật khẩu mới.
- #25b (F-S2-07, DEC-21): schema `commentSchema` ở `packages/shared/src/comment.ts` (`text` từ 1 đến 500 ký tự). `GET /trips/:tripId/comments` trả tối đa 50 bình luận mới nhất (`createdAt` giảm dần), gồm `id`, `authorId`, `authorName`, `authorAvatarUrl` (nếu có), `text`, `createdAt`. `POST` lưu `authorId`, `text`, `createdAt` từ phiên đăng nhập (bỏ qua tên/id giả từ client), trả `201`. `DELETE /trips/:tripId/comments/:commentId` chỉ cho người viết hoặc Organizer, trả `204` (`403 forbidden` nếu sai quyền, `404 not-found` nếu không có). Link chỉ để xem (`GET /shared/:code`) không trả bình luận.
- #11b (DEC-23): `DELETE /trips/:tripId` chỉ cho Organizer (`403 not-trip-organizer` với thành viên thường, `403 not-trip-member` với người ngoài, `401 unauthenticated` khi chưa đăng nhập), trả `204`. Giữ document chuyến với `memberIds = [organizerId]`, bỏ `shareCode` và đặt `deleting: true` để chặn mở lại link hoặc tham gia bằng lời mời. Dọn `invites`, `aiRequests` theo `tripId` rồi dùng `listCollections()` và `recursiveDelete` cho từng collection con. Nếu lỗi ở bước này, Organizer có thể xoá lại. Khi dọn thành công, xoá document chuyến rồi dọn thêm một lượt để xử lý ghi muộn. Khi đã gửi DELETE, web về danh sách nếu DELETE hoặc lần tải lại chuyến nhận `403 not-trip-member` hay 404. Các lỗi 403 khác giữ nguyên.
- #22d (DEC-24): `DELETE /trips/:tripId/members/:uid` cho phép thành viên tự rời (`actor === uid`) hoặc Organizer mời thành viên khác ra, trả `204`. Chưa đăng nhập `401`, ngoài chuyến `403 not-trip-member`, thành viên thường mời người khác `403 forbidden`, Organizer tự rời `400 validation-failed`, `uid` không thuộc chuyến `404 not-found`. Nếu `uid` là `payerId` hoặc nằm trong `sharerIds` của bất kỳ khoản chi nào thì trả `400 validation-failed` với thông điệp "Còn khoản chi chung, hãy xử lý trước". Thực hiện trong một transaction: bỏ `uid` khỏi `memberIds`, xoá `members/{uid}` và `payees/{uid}`, đặt `assigneeId = null` cho các công việc đang giao cho `uid`, đánh dấu `settlements/latest` thành `stale` nếu có; khi Organizer mời người khác ra thì thu hồi mọi `invites` đang `active` của chuyến (link mới vẫn mời lại được). Bình luận cũ giữ nguyên và hiển thị tên "Thành viên".
