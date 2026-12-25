> **Liên kết ngữ cảnh:** [05-development](./README.md) | [Module Test](../00-ai-harness/build-test.md) | [User Stories](../03-requirements/user-stories/) | [API Spec §5](../04-architecture/api-spec.md) | [Glossary](../00-ai-harness/glossary.md)

# Test Cases và kết quả

**Từ viết tắt trong file:** TC (Test Case), AC (Acceptance Criteria), US (User Story), API, CI. Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

Cách viết TC, đặt mã và test data: [build-test.md](../00-ai-harness/build-test.md). File này là bằng chứng cho đầu ra T4 "test case + test data" và "kết quả unit/integration test"; T5 dùng làm đầu vào test report và Defect Log.

## 1. Test data

| Bộ dữ liệu | Ở đâu | Dùng cho |
|---|---|---|
| Biến môi trường tối thiểu (`WEB_ORIGIN=http://localhost:5173`, log tắt) | `apps/api/test/helpers.ts` | Mọi test API |
| Response `/health` giả, lỗi mạng giả | `apps/web/test/*.test.tsx` (mock `fetch`) | Test component |
| Token giả theo vai trò (organizer, member, outsider, pending, locked, admin, disabled, expired, revoked), chuyến `trip-x` | `apps/api/test/fakes.ts` | US-SETUP-02 test nhanh |
| Người dùng tạo trên Auth Emulator, chuyến ghi vào Firestore Emulator, dữ liệu mẫu cho Rules | `apps/api/test/emulator/*.ts` | US-SETUP-02 test Emulator |
| Đầu ra Gemini mẫu T1–T8 | `apps/api/test/fixtures/ai/` | US-PLAN-01 (`ai-contract.md` §8) |

Không dùng email, số điện thoại thật; email mẫu dạng `<tên>@example.test`.

## 2. Bảng test case

Loại: **U** unit · **I** integration API (phụ thuộc giả) · **E** integration với Firebase Emulator · **C** component web · **T** test tay.

| TC | Truy về | Loại | Mô tả | File | Kết quả |
|---|---|---|---|---|---|
| TC-SETUP-01-01 | US-SETUP-01-AC01 | I | `GET /api/v1/health` trả 200, `status: ok` | `apps/api/test/health.test.ts` | ✅ |
| TC-SETUP-01-02 | api-spec §1 Request ID | I | Response có `X-Request-Id`; giữ id hợp lệ, thay id xấu | `apps/api/test/health.test.ts` | ✅ |
| TC-SETUP-01-03 | api-spec §1 CORS | I | Chỉ cho origin `WEB_ORIGIN` | `apps/api/test/health.test.ts` | ✅ |
| TC-SETUP-01-04 | US-SETUP-01-AC03 | U | Thiếu `WEB_ORIGIN` → dừng, nêu tên biến | `apps/api/test/env.test.ts` | ✅ |
| TC-SETUP-01-05 | US-SETUP-01-AC03 | U | Biến sai định dạng → báo tên, không in giá trị | `apps/api/test/env.test.ts` | ✅ |
| TC-SETUP-01-06 | US-SETUP-01-AC03 | U | Đủ biến → giá trị mặc định đúng | `apps/api/test/env.test.ts` | ✅ |
| TC-SETUP-01-07 | US-SETUP-01-AC01 | C | Trang chủ hiện "API hoạt động" khi `/health` ok | `apps/web/test/routes.test.tsx` | ✅ |
| TC-SETUP-01-08 | US-SETUP-01-AC01 | C | Trang chủ báo "Không kết nối được API" khi mất kết nối | `apps/web/test/routes.test.tsx` | ✅ |
| TC-SETUP-01-09 | US-SETUP-01-AC02 | T + CI | `scripts/check-bundle-secrets.mjs apps/web/dist` không thấy tên hoặc giá trị secret server | CI bước cuối | ✅ máy 15/12/2026 |
| TC-SETUP-01-10 | US-SETUP-01-AC01 | T | Trên URL Vercel: trang chủ và `/api/v1/health` thành công | — | ✅ 24/12/2026, bản 884bfd8 |
| TC-SETUP-01-11, -12 | US-SETUP-01-AC03 | I | Thiếu `SMTP_HOST` hoặc service account sai JSON → dừng khởi động, log máy chủ chỉ nêu tên biến | `apps/api/test/entry.test.ts` | ✅ |
| TC-SETUP-01-13, -14 | US-SETUP-01-AC01 | U, I | Chỉ `src/index.ts` là ứng viên entry và có import trực tiếp từ `express`. Đủ biến production → app export mặc định trả 200 tại `/api/v1/health` | `apps/api/test/entry.test.ts` | ✅ |
| TC-SETUP-01-15 | US-SETUP-01-AC01 | I | Mọi thư viện của API nạp được khi tắt `require()` module ESM, giống runtime của Vercel | `apps/api/test/entry.test.ts` | ✅ |
| TC-SETUP-01-16 | US-COLLAB-01-AC05 | I | API trả `Cache-Control: no-store`, cả khi trả lỗi | `apps/api/test/health.test.ts` | ✅ |
| TC-SYS-01-01 | US-SYSTEM-01 (một phần) | C | Đường dẫn lạ → SYS-01 trạng thái 404 | `apps/web/test/routes.test.tsx` | ✅ |
| TC-SETUP-02-01 | US-SETUP-02-AC01 | I | Thiếu header Authorization → 401 `unauthenticated` | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-02 | US-SETUP-02-AC01 | I | Header sai dạng, token hỏng → 401 `unauthenticated`, không có dữ liệu | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-03 | US-SETUP-02-AC01 | I | Token hết hạn, bị thu hồi → 401 `session-expired` | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-04 | US-SETUP-02-AC01 | I | Không phiên thì không đọc Firestore | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-05 | US-SETUP-02-AC02 | I | Tài khoản disabled còn token → 403 `account-locked` | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-06 | US-SETUP-02-AC02 | I | Claim `locked` → 403 `account-locked` ở mọi nhóm quyền, kể cả `/me` | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-07 | api-spec §2 `accountStatus` | I | `pending` chỉ qua route cho phép pending, còn lại `account-pending` | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-08, -09 | US-SETUP-02-AC03 | I | User gọi API quản trị → 403 `forbidden`; Admin → 200 | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-10 | US-SETUP-02-AC04 | I | Người ngoài đọc chuyến → 403 `not-trip-member`, body không có tên, id chuyến | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-11 | US-SETUP-02-AC04 | I | Chuyến không tồn tại trả giống hệt người ngoài | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-12, -13 | US-SETUP-02-AC04 | I | Thành viên đọc được, chỉ Organizer sửa; Admin không phải thành viên cũng bị chặn | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-14…16 | BR-12 | U | Claim thiếu hoặc lạ không nâng quyền | `apps/api/test/deps.test.ts` | ✅ |
| TC-SETUP-02-17…20 | US-SETUP-01-AC03 | U | Biến Firebase: thiếu, production bật Emulator, service account không phải JSON | `apps/api/test/env.test.ts` | ✅ |
| TC-SETUP-02-26, -27 | api-spec §2 `auth` | U | Mã `auth/*` ra đúng lý do; lỗi mạng, lỗi nội bộ Firebase không bị coi là lỗi token | `apps/api/test/deps.test.ts` | ✅ |
| TC-SETUP-02-28 | api-spec §5 `internal` | I | Firebase gián đoạn → 500 `internal`, không 401 (FE không đăng xuất nhầm người dùng) | `apps/api/test/guards.test.ts` | ✅ |
| TC-SETUP-02-21 | US-SETUP-02-AC01 | E | Token thật của Emulator → 200; không token → 401 | `apps/api/test/emulator/auth.emulator.test.ts` | ✅ |
| TC-SETUP-02-22 | US-SETUP-02-AC02 | E | Khoá đúng thứ tự api-spec #31 (disable → claim → revoke), token cũ → 403 `account-locked` (không phải `session-expired`) | `apps/api/test/emulator/auth.emulator.test.ts` | ✅ |
| TC-SETUP-02-23 | api-spec §2 `auth` | E | Chỉ thu hồi phiên → 401 `session-expired` | `apps/api/test/emulator/auth.emulator.test.ts` | ✅ |
| TC-SETUP-02-24 | US-SETUP-02-AC03 | E | Claim role user gọi API quản trị → 403 | `apps/api/test/emulator/auth.emulator.test.ts` | ✅ |
| TC-SETUP-02-25 | US-SETUP-02-AC04 | E | Đọc `trips/{id}` thật; người ngoài 403 không lộ tên, thành viên 200 | `apps/api/test/emulator/auth.emulator.test.ts` | ✅ |
| TC-AUTH-02-01…03 | US-AUTH-02-AC01, AC04 | U | Schema đăng ký: chuẩn hoá email, biên tên 2–50 và mật khẩu ≥ 8, bỏ trường `role` | `packages/shared/test/auth.test.ts` | ✅ |
| TC-AUTH-02-04 | US-AUTH-02-AC01 | I | Email mới → 201, claim pending/user, `users/{uid}`, OTP băm (5 lần, hạn 10 phút), gửi đúng mã | `apps/api/test/register.test.ts` | ✅ |
| TC-AUTH-02-05, -06 | US-AUTH-02-AC02 | I | Email đã có (kể cả khác hoa thường) → 409 `email-already-in-use` tại trường email, không tạo, không gửi | `apps/api/test/register.test.ts` | ✅ |
| TC-AUTH-02-07 | US-AUTH-02-AC03 | I | SMTP lỗi → 502 `email-send-failed`, tài khoản còn, xoá mã chưa gửi | `apps/api/test/register.test.ts` | ✅ |
| TC-AUTH-02-08 | US-AUTH-02-AC04, BR-12 | I | Body có `role: admin` → vẫn role user, pending | `apps/api/test/register.test.ts` | ✅ |
| TC-AUTH-02-09, -10 | api-spec #2 | I | Input sai → 400 kèm `fields`; bước ghi lỗi → 500 và dọn tài khoản dở dang | `apps/api/test/register.test.ts` | ✅ |
| TC-AUTH-02-11 | NFR-12 | I | Log không chứa mật khẩu, mã OTP | `apps/api/test/register.test.ts` | ✅ |
| TC-AUTH-02-12, -13 | software-architecture §7 | U | Production thiếu `SMTP_*` → báo tên biến; máy mình không cần SMTP | `apps/api/test/env.test.ts` | ✅ |
| TC-AUTH-02-14…16 | A-2, ADR-04 | U | Mã 6 số, băm theo uid, so khớp; nội dung email; mailer dev in mã, môi trường khác báo lỗi | `apps/api/test/otp-mailer.test.ts` | ✅ |
| TC-AUTH-02-17…19 | US-AUTH-02-AC01…04 | E | Firebase thật: Auth user, claim, `users`, `otpCodes`; email trùng → 409; SMTP lỗi → 502 | `apps/api/test/emulator/register.emulator.test.ts` | ✅ |
| TC-AUTH-02-20…24 | US-AUTH-02-AC01…03, AUTH-02 | C | Màn AUTH-02: thành công → AUTH-03 (bấm lặp gọi 1 lần); email trùng báo tại trường; email lỗi không nói "đã gửi mã"; lỗi nhập không gọi API; mất mạng giữ dữ liệu | `apps/web/test/register-page.test.tsx` | ✅ |
| TC-AUTH-02-25 | DEC-13, AUTH-02 | C | Nút chỉ ghi "Đăng ký"; nút Hiện mở riêng từng ô mật khẩu | `apps/web/test/register-page.test.tsx` | ✅ |
| TC-AUTH-03-01 | US-AUTH-03 | U | Schema mã: đúng 6 chữ số, giữ số 0 đầu | `packages/shared/test/auth.test.ts` | ✅ |
| TC-AUTH-03-02 | US-AUTH-03-AC01 | I | Mã đúng, còn hạn → 200 active, kích hoạt, xoá mã | `apps/api/test/otp-flow.test.ts` | ✅ |
| TC-AUTH-03-03 | US-AUTH-03-AC02 | I | Mã sai → 400 `otp-invalid`, `attemptsLeft` giảm dần, vẫn pending | `apps/api/test/otp-flow.test.ts` | ✅ |
| TC-AUTH-03-04 | US-AUTH-03-AC03 | I | Mã quá 10 phút → 400 `otp-expired`, không trừ lượt | `apps/api/test/otp-flow.test.ts` | ✅ |
| TC-AUTH-03-05, -06 | US-AUTH-03-AC04 | I | Sai 5 lần → lần 6 dù đúng mã vẫn 429 `otp-attempts-exceeded`; gửi mã mới thì đủ 5 lượt lại | `apps/api/test/otp-flow.test.ts` | ✅ |
| TC-AUTH-03-07, -08 | US-AUTH-03-AC05 | I | Gửi lại trước 60 giây → 429 kèm `retryAfterSec`; sau 60 giây → mã mới, mã cũ hết dùng | `apps/api/test/otp-flow.test.ts` | ✅ |
| TC-AUTH-03-09, -10 | US-AUTH-02-AC03 | I | Lần gửi trước lỗi → gửi lại được ngay; gửi lại mà SMTP lỗi → 502, không giữ mã | `apps/api/test/otp-flow.test.ts` | ✅ |
| TC-AUTH-03-11…13 | api-spec #3–4 | I | Không token 401, bị khoá 403; đã active gọi lại không ghi gì; mã sai định dạng không trừ lượt | `apps/api/test/otp-flow.test.ts` | ✅ |
| TC-AUTH-03-14, -15 | NFR-12, A-2 | I, U | Log không có mã; biên hạn 10 phút và chờ 60 giây | `apps/api/test/otp-flow.test.ts` | ✅ |
| TC-AUTH-03-16…18 | US-AUTH-03-AC01, AC04, AC05 | E | Firebase thật: claim và `users.status` active, token mới; 8 lần đoán song song chỉ 5 lần được tính (transaction); gửi lại quá sớm 429 | `apps/api/test/emulator/otp.emulator.test.ts` | ✅ |
| TC-AUTH-03-19…26 | US-AUTH-03-AC01…AC05, AUTH-03 | C | Màn AUTH-03: đúng mã → USER-01 rỗng; sai mã, hết hạn, quá 5 lần hiện đúng chữ; đếm ngược Gửi lại 60 giây; server báo quá sớm thì khoá theo `retryAfterSec`; chưa đăng nhập; mã thiếu số | `apps/web/test/verify-email-page.test.tsx` | ✅ |
| TC-AUTH-03-27 | US-AUTH-02, US-AUTH-03 | Tay | Chạy đầu-cuối trên Chromium 390 px với Emulator: đăng ký → nhập sai (còn 4 lần) → nhập mã từ terminal → USER-01 "Bạn chưa có chuyến nào"; tải lại vẫn giữ phiên (23/12/2026, Claude Code thay Thành viên 1) | — | ✅ |
| TC-AUTH-01-01 | AUTH-01-AC01 | U | Schema đăng nhập: email sai định dạng, thiếu mật khẩu → lỗi tại trường | `packages/shared/test/auth.test.ts` | ✅ |
| TC-AUTH-01-02…06 | US-AUTH-01-AC01, AC03, AC04 | I | `GET /me`: active trả hồ sơ, status, role theo claim; pending 200; locked hoặc disabled 403; không token 401, thu hồi 401 | `apps/api/test/me.test.ts` | ✅ |
| TC-AUTH-01-07 | US-AUTH-01-AC01, AC03 | E | `GET /me` với token thật: pending trước, active sau khi xác minh | `apps/api/test/emulator/otp.emulator.test.ts` | ✅ |
| TC-AUTH-01-08…16 | US-AUTH-01-AC01…AC04, AUTH-01-AC01…AC03 | C | Màn AUTH-01: active → USER-01; mở `/app/*` chưa đăng nhập → AUTH-01 rồi vào USER-01; sai thông tin báo chung; pending → AUTH-03; bị khoá (disable hoặc claim) → AUTH-05; lỗi tại trường; bấm lặp 1 lần; Đăng xuất; chặn đường dẫn ra ngoài | `apps/web/test/login-page.test.tsx` | ✅ |
| TC-AUTH-01-19 | US-AUTH-01-AC01, DEF-37 | C | Trang đang xem khi hết phiên chỉ mở lại cho đúng tài khoản đó, trong 30 phút; mở trang lúc chưa đăng nhập thì không nhớ | `apps/web/test/mvp.test.tsx` | ✅ |
| TC-AUTH-01-17 | US-AUTH-01, FR-03 | Tay | Chromium 390 px với Emulator: mở `/app/trips` chưa đăng nhập → AUTH-01; pending mở `/app/trips` → AUTH-03; xác minh → USER-01; Đăng xuất; sai mật khẩu báo chung; đăng nhập lại → USER-01 (23/12/2026, Claude Code thay Thành viên 1) | — | ✅ |
| TC-AUTH-01-18 | AUTH-01 | C | Mật khẩu ẩn sẵn; Hiện / Ẩn không gửi form, không mất dữ liệu | `apps/web/test/login-page.test.tsx` | ✅ |
| TC-AUTH-05-04 | US-AUTH-05-AC01, DEF-07 | C | Mở thẳng AUTH-05 không có lý do → AUTH-01, không báo nhầm đã bị khoá | `apps/web/test/login-page.test.tsx` | ✅ |
| TC-AUTH-05-10 | DEF-36 | C | Từng active rồi mất phiên → ended và hướng dẫn đăng nhập lại | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-11 | DEF-36 | C | Chủ động đăng xuất, kể cả từ tab khác → đăng nhập | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-12 | DEF-36 | C | Chưa từng có phiên → đăng nhập | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-13 | DEF-36 | C | Chỉ báo ended một lần khi mở vùng riêng | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-14 | DEF-36 | C | Mở lời mời khi mất phiên → giữ đường dẫn sau đăng nhập | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-15 | DEF-36 | C | expired và locked giữ nội dung riêng, không báo ended lần nữa | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-16 | DEF-36 | C | Mất mạng khi gọi /me → cho thử lại và giữ cờ phiên | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-17 | DEF-39 | C | Chờ 7.999 ms chưa báo, đủ 8 giây có thông báo cho trình đọc màn hình và nút Thử lại. Dữ liệu về thì vào trang | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-18 | DEF-39 | C | Hồ sơ trả nhanh → không xuất hiện thông báo muộn | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-05-19 | DEC-25 | C | Hai số tiền 12 chữ số không ngắt dòng và có thể xếp dọc | `apps/web/test/stay-budget.test.tsx` | ✅ |
| TC-AUTH-05-20 | DEF-36 | C | Tải lại khi đang chuyển sang màn thông báo → vẫn thấy lý do mất phiên | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-AUTH-08-01…04 | FR-33, DEC-18 | I, U | `POST /auth/google`: phiên Google lần đầu thì kích hoạt; phiên không phải Google 403; không xin được OTP; chỉ tin email Google đã xác minh | `apps/api/test/google.test.ts` | ✅ |
| TC-AUTH-08-05 | DEC-18 | I | `GET /me` đánh dấu email đã xác minh cho tài khoản cũ; lỗi thì vẫn trả hồ sơ | `apps/api/test/me.test.ts` | ✅ |
| TC-AUTH-08-06…08 | FR-33, DEC-18 | E | Email mới có hồ sơ, claim active, không đổi vai trò Admin; tài khoản dở dang bị thay, mật khẩu và phiên cũ hết hiệu lực; tài khoản đã xác minh vào đúng chỗ và giữ mật khẩu | `apps/api/test/emulator/google.emulator.test.ts` | ✅ |
| TC-AUTH-08-12…15 | FR-33, DEC-18, US-AUTH-03 | E | Gọi thẳng Firebase: tạo tài khoản không qua API, nối Google của người lạ, đổi email trước hoặc sau OTP đều không chiếm được email của người khác | `apps/api/test/emulator/google.emulator.test.ts` | ✅ |
| TC-AUTH-08-09, -10 | FR-33 | C | Nút Google vào danh sách chuyến; đóng cửa sổ thì im lặng, bị chặn thì báo, bị khoá → AUTH-05 | `apps/web/test/login-page.test.tsx` | ✅ |
| TC-AUTH-08-11 | FR-33 | Tay | Chromium 1280 px với Emulator, thay cửa sổ Google bằng tài khoản giả: lần đầu, lần sau, `next`, link mời, đăng ký dở dang, bị khoá, API lỗi không để lại phiên. Cửa sổ Google thật chưa thử | — | ✅ |
| TC-AUTH-08-16…18 | FR-33, DEF-38 | U, C | Địa chỉ trang Google và nơi quay về; thiếu client ID thì dùng cửa sổ Firebase; kết quả đọc một lần, xoá khỏi địa chỉ, bỏ kết quả lạ; quay về thì vào chuyến, huỷ thì im lặng, bị khoá hoặc lỗi thì báo | `apps/web/test/google-redirect.test.tsx` | ✅ |
| TC-AUTH-08-19, -20 | FR-33 | U, C | Tải lại trang giữa lúc đăng nhập Google thì bỏ phiên dở dang, giữ phiên đang dùng; lỗi không hiện lại khi tải lại trang đăng nhập | `apps/web/test/google-redirect.test.tsx` | ✅ |
| TC-AUTH-04-03 | US-AUTH-04-AC01 | C | Email trống hoặc sai dạng → lỗi tiếng Việt tại ô, không gửi | `apps/web/test/recovery.test.tsx` | ✅ |
| TC-SYS-01-03, -04 | US-SYSTEM-01-AC03, DEF-01 | C | Tải trang lỗi vì mất mạng: còn khung ngoài, có mạng thì tự tải tiếp; chỉ tải lại cả web khi có mạng mà vẫn lỗi | `apps/web/test/lazy-page.test.tsx` | ✅ |
| TC-SYS-01-05 | US-SYSTEM-01-AC03, DEF-01, DEF-02 | Tay | Bản build, Chromium 390 px: cuộn xuống rồi tắt mạng → banner ở đầu khung nhìn; mở trang chưa tải → báo lỗi; có mạng lại → trang tự hiện (24/12/2026, Claude Code) | — | ✅ |
| TC-TRIP-02-05, -06 | US-TRIP-02-AC02, AC03, DEF-05 | C | 0, 21, 2.5 người và ngày đảo ngược báo tiếng Việt tại trường, không gọi API; sửa trường thì lỗi mất | `apps/web/test/mvp.test.tsx` | ✅ |
| TC-TRIP-02-07, -08 | US-TRIP-02-AC04, AC05, DEF-04 | C | Mất phản hồi, sửa tên rồi gửi lại: cùng khoá và lưu tên mới; không sửa thì không gọi thêm | `apps/web/test/mvp.test.tsx` | ✅ |
| TC-TRIP-02-09 | US-TRIP-02-AC03, DEF-06 | U | Lỗi trong schema tạo chuyến đều là tiếng Việt | `packages/shared/test/mvp.test.ts` | ✅ |
| TC-TRIP-03-05…07 | US-TRIP-03-AC01…03, DEF-03, DEF-08 | C | Chưa có hoạt động → "Chưa có lịch trình"; ngân sách lỗi chỉ báo ở vùng ngân sách, Quyết toán và VietQR báo lỗi kèm Thử lại | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-TRIP-02-10 | US-TRIP-02-AC02 | C | Sửa ngày đi cũng xoá lỗi ở ô Ngày về | `apps/web/test/mvp.test.tsx` | ✅ |
| TC-TRIP-02-11 | US-TRIP-02-AC02, DEF-35 | C | Lưu ngày chuyến xong, form chỉ đóng khi thông tin mới đã tải | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-TRIP-03-08 | US-TRIP-03, US-SETUP-02, DEF-35 | C | Hai lần tải chuyến trả lời lệch thứ tự: không hiện lại bản cũ, mất quyền xem thì không hiện lại chuyến | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLAN-02-09, -11 | US-PLAN-02-AC04, AC05, DEF-09 | C | Tên trống, thời lượng sai báo tại trường; cảnh báo trùng giờ theo ngày sẽ lưu | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLAN-02-10 | US-PLAN-02-AC05, DEF-10 | U | Chồng giờ tính theo thời lượng, liền kề thì không cảnh báo | `packages/shared/test/mvp.test.ts` | ✅ |
| TC-PLAN-01-10 | US-PLAN-01, US-SETUP-03, DEF-12 | E | Yêu cầu AI khác đầu vào khi đang chạy → 409 `ai-in-progress`, không trừ lượt; cùng đầu vào thì dùng chung | `apps/api/test/emulator/mvp.emulator.test.ts` | ✅ |
| TC-PLAN-01-14 | US-PLAN-01 | U | Thiếu biến Gemini báo `ai-unavailable`, không gọi dịch vụ nào | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-15 | NFR-12, US-SETUP-03-AC01 | U | Gemini trả 400, 404, 429, 500: giữ mã HTTP và mã lý do cho log, không trả cho client | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-16 | NFR-01 | U | Dòng Gemini 3 trở lên nhận mức suy luận thấp, dòng cũ thì không | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-17 | US-PLAN-01, DEF-32 | E | Chưa tìm vị trí vẫn tạo và áp dụng được lịch AI | `apps/api/test/emulator/mvp.emulator.test.ts` | ✅ |
| TC-PLAN-01-18 | US-PLAN-01-AC04, DEF-33 | U | Gemini trả 503 thì gọi lại đúng một lần; hết quota thì không gọi lại | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-19 | NFR-01, DEF-33 | U | Gemini có tối đa 27 giây | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-20 | NFR-01, NFR-12, DEF-33 | U | Còn dưới 12 giây thì không gọi lại; log quá giờ ghi số lần gọi | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-21 | US-PLAN-01-AC01, DEF-34 | U | Gửi số hoạt động tối thiểu theo nhịp độ; ngày thiếu thì xin lại đúng một lần, log ghi lý do | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-22 | US-PLAN-01-AC01, DEF-34 | U | Lần xin lại vẫn thiếu, 503, sai schema hoặc quá giờ: trả lịch của lần đầu | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-23 | US-PLAN-01-AC01, DEF-34 | U | Cùng một nơi viết khác dấu, chữ hoa hoặc địa chỉ thì chỉ giữ lần đầu | `apps/api/test/gemini.test.ts` | ✅ |
| TC-PLAN-01-24…26 | US-PLAN-01-AC03, BR-11, DEC-15 | U | So tên với kết quả Nominatim: nhận đúng nơi và tên gọi khác, loại khách sạn, quán, cửa hàng, đường mượn tên và tên chỉ khớp một phần | `apps/api/test/geocoder.test.ts` | ✅ |
| TC-PLAN-01-27 | US-PLAN-01-AC01, DEC-15 | E | Vị trí tìm dần, cách nhau hơn 1 giây, có User-Agent riêng; chuyến sau dùng kết quả đã lưu; áp dụng trước rồi tìm nốt | `apps/api/test/emulator/geocoder.emulator.test.ts` | ✅ |
| TC-PLAN-01-28 | DEC-15 | E | Hai máy chủ cùng tìm vẫn không quá 1 lượt mỗi giây | `apps/api/test/emulator/geocoder.emulator.test.ts` | ✅ |
| TC-PLAN-01-29 | US-PLAN-01-AC03, NFR-12 | E | Nominatim trả 429 thì ngừng gọi, lịch vẫn áp dụng được; log không có tên địa điểm | `apps/api/test/emulator/geocoder.emulator.test.ts` | ✅ |
| TC-PLAN-01-30 | US-PLAN-01-AC03, BR-11 | E | Không thấy đúng nơi thì không có toạ độ và không hỏi lại; sửa địa điểm thì xoá dấu đã hỏi | `apps/api/test/emulator/geocoder.emulator.test.ts` | ✅ |
| TC-PLAN-01-31 | US-SETUP-02 | E | Người ngoài chuyến không gọi được tìm vị trí | `apps/api/test/emulator/geocoder.emulator.test.ts` | ✅ |
| TC-PLAN-01-32…34 | US-PLAN-01, DEC-15 | C | Web gọi tới khi hết, không bớt thì dừng; hoạt động tự thêm thì không gọi; bản xem trước hiện ngay và áp dụng được khi đang tìm | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLAN-01-35 | BR-11, DEC-15 | U | Xét mọi kết quả, tên trùng hẳn thắng tên dài hơn dù xếp sau | `apps/api/test/geocoder.test.ts` | ✅ |
| TC-PLAN-01-36 | US-PLAN-01-AC02, DEC-16 | C | Xem lại lịch đã tạo và áp dụng, không gọi tạo lịch | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLAN-01-37 | US-PLAN-01-AC06, DEC-16 | C | Dùng lại lịch đã áp dụng thì hỏi trước khi thay lịch hiện tại | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLAN-01-38 | US-PLAN-01-AC05, DEC-16 | C | Hết lượt thì mở sẵn lịch đã tạo dưới lời báo | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLAN-01-39 | US-PLAN-01-AC02, AC05, AC07, DEC-16 | E | Hết lượt vẫn xem và áp dụng lại được; gửi lặp không ghi lại; danh sách không lặp; người ngoài 403; đổi số người thì ẩn lịch cũ | `apps/api/test/emulator/mvp.emulator.test.ts` | ✅ |
| TC-PLAN-01-40 | F-S2-04, DEC-22 | E | Chuyến khác mở và áp dụng lịch mẫu: không gọi Gemini, không trừ lượt, chi phí theo số người; tự tạo vẫn ra lịch mới | `apps/api/test/emulator/samples.emulator.test.ts` | ✅ |
| TC-PLAN-01-41 | F-S2-04 | C | Hết lượt thì mở sẵn lịch mẫu; xem trước rồi áp dụng | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLAN-01-42 | F-S2-04 | U | Chỉ điểm đến đúng tên khu vực mới dùng chung lịch mẫu | `apps/api/test/places.test.ts` | ✅ |
| TC-PLAN-01-43 | F-S2-04 | E | Có ghi chú, ngân sách, điểm đến riêng thì không lưu; khác số ngày, quá hạn 404; người ngoài 403 | `apps/api/test/emulator/samples.emulator.test.ts` | ✅ |
| TC-SETUP-03-03 | US-SETUP-03-AC03 | E | Đổi model hoặc phiên bản prompt thì không dùng lại lịch cũ trong 24 giờ | `apps/api/test/emulator/mvp.emulator.test.ts` | ✅ |
| TC-COLLAB-01-09, -10 | US-COLLAB-01-AC01, AC05, DEF-14, DEF-15 | C | Lời mời đã thu hồi có đường về; link mời ghi "Hiệu lực đến" | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-SHARE-01-01, -02 | FR-34, DEC-17 | E | Chỉ Organizer tạo và tắt link; tạo lại trả mã cũ; khách xem được đúng các trường cho phép, không có chi phí; tắt thì 404, bật lại ra mã mới | `apps/api/test/emulator/mvp.emulator.test.ts` | ✅ |
| TC-SHARE-01-03, -04 | FR-34 | C | Tạo link gọi đúng API; đang chia sẻ thì hiện link; Tắt link hỏi lại trước | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-SHARE-01-05, -06 | FR-34 | C | Trang công khai đổi ngày được, không có nút sửa; link đã tắt báo rõ, không mời thử lại | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLACE-01-01 | FR-35, DEC-19 | U | Nhận khu vực từ điểm đến: có dấu, không dấu, nhiều nơi, "Vịnh Hạ Long" và "Vinh Ha Long" không thành Vinh, viết liền "Hanoi" | `apps/api/test/places.test.ts` | ✅ |
| TC-PLACE-01-02, -03 | FR-35 | U | Dữ liệu: toạ độ trong Việt Nam, mã không trùng; lọc theo loại, khu vực chọn tay thắng điểm đến | `apps/api/test/places.test.ts` | ✅ |
| TC-PLACE-01-07 | FR-35 | U | 21 nơi nổi tiếng lệch dưới 2,6 km so với toạ độ thật; Mũi Né, Tràng An, Lăng Bác không lạc sang tỉnh khác | `apps/api/test/places.test.ts` | ✅ |
| TC-PLACE-01-04 | FR-35, BR-11 | E | Organizer thêm vào lịch, vị trí lấy từ server; Member 403; sai ngày 400, sai mã 404; không gọi dịch vụ ngoài | `apps/api/test/emulator/places.emulator.test.ts` | ✅ |
| TC-PLACE-01-05, -06 | FR-35 | C | Lọc tên không dấu, thêm vào ngày đang chọn, đổi loại và khu vực; điểm đến lạ thì mời chọn khu vực | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-STAY-01-01…02 | DEC-25 | U | Tính đêm qua năm nhuận, trừ đúng các khoản lưu trú, tỷ lệ tuỳ chỉnh, chia theo số người, làm tròn xuống từng mức | `packages/shared/test/stay-budget.test.ts` | ✅ |
| TC-STAY-01-03…04 | DEC-25 | U | Chuyến trong ngày, thiếu dữ liệu, chưa đặt ngân sách, chi vừa hết hoặc vượt hạn mức | `packages/shared/test/stay-budget.test.ts` | ✅ |
| TC-STAY-01-05…06 | DEC-25 | C | Lưu trú hiện hai mức trên danh sách, giải thích nguồn và phân biệt với giá phòng. Chuyến một ngày ẩn gợi ý | `apps/web/test/stay-budget.test.tsx` | ✅ |
| TC-STAY-01-07…08, -12 | DEC-25 | C | Link Ngân sách khi chưa đặt hoặc tỷ lệ 0%, báo hết khi chi vượt, phân biệt mức dương dưới 1.000 ₫ | `apps/web/test/stay-budget.test.tsx` | ✅ |
| TC-STAY-01-09…11 | DEC-25 | C | Ẩn ở ba loại khác, vẫn dùng danh sách khi ngân sách lỗi, tính lại sau khi thêm khoản chi | `apps/web/test/stay-budget.test.tsx` | ✅ |
| TC-COLLAB-03-07, -08 | US-COLLAB-03-AC03, AC06, DEF-11, DEF-13 | C | Mobile chọn từng trạng thái; nhiều việc cùng giữ nhãn "Chưa lưu"; hạn dạng dd/mm/yyyy | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-COLLAB-04-07 | US-COLLAB-04-AC02 | C | Tên công việc trống báo tại trường, không gọi API | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-BUDGET-01-05 | US-BUDGET-01-AC04, DEF-17, DEF-25 | C | Hạn mức 0 báo tại trường; nhập số thì hiện "≈ …/người"; có Huỷ | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-BUDGET-02-06 | US-BUDGET-02-AC03…05, DEF-21 | C | Thanh tiến độ xanh, vàng, đỏ theo mức đã chi | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-BUDGET-03-05, -06 | US-BUDGET-03-AC01, AC07, DEF-16 | C | Mất phản hồi: sửa số rồi lưu lại → lưu số mới, một khoản; huỷ rồi thêm khoản khác → khoá khác | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-BUDGET-03-07, -08 | US-BUDGET-03-AC02, AC05, DEF-17, DEF-24 | C | Khoản chi sai báo tại trường, không gọi API; ngày chi dd/mm/yyyy | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-BUDGET-05-05…07 | US-BUDGET-05-AC01, AC03, AC04, DEF-17, DEF-23 | C | Thông tin nhận tiền sai báo tại trường; VietQR ghi "400.000 ₫", sao chép 400000; luôn có link về Quyết toán | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-SYS-01-06 | DEF-24 | C | Tab chuyến đi sáng ở mọi màn con | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-SYS-01-07…09 | NFR-11 | C | Bấm Sửa thì focus vào ô đầu, lưu xong về nút ⋯; menu ⋯ đóng bằng Esc hoặc khi focus ra ngoài; đổi màn thì focus vào nội dung và trang về đầu | `apps/web/test/ui.test.tsx` | ✅ |
| TC-SYS-01-10 | US-SYSTEM-01 | C | Lỗi khi vẽ trang vẫn còn thông báo và nút tải lại | `apps/web/test/ui.test.tsx` | ✅ |
| TC-SYS-01-11…15 | US-SYSTEM-01 | C | Dữ liệu chuyến gọi cùng lúc với hồ sơ, chỉ gọi một lần; tài khoản chưa xác minh, gọi lỗi, đổi màn hoặc đổi tài khoản thì không dùng lại câu trả lời cũ | `apps/web/test/require-active.test.tsx` | ✅ |
| TC-TRIP-03-09 | US-TRIP-03 | U | Đếm ngược và ngày mở sẵn: trước, trong, sau chuyến | `apps/web/test/ui.test.tsx` | ✅ |
| TC-PLAN-02-12 | US-PLAN-02 | U | Ngày trên URL sai thì về ngày 1; ngày qua tháng mới tính đúng | `apps/web/test/ui.test.tsx` | ✅ |
| TC-COLLAB-03-09 | US-COLLAB-03 | C | Đang sửa việc mà người khác đổi trạng thái: thẻ ở yên, chữ đang gõ còn; huỷ xong mới sang cột mới | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-PLAN-03-05…08 | US-PLAN-03-AC01…03, AC05, AC06, DEF-19, DEF-20, DEF-26 | C | Nhắc khi giờ bị ngược; tuyến đã ngắn nhất không có Áp dụng; không tải được ảnh bản đồ thì báo và còn danh sách; ghim đánh số chọn được bằng chuột, Enter và Space, có nguồn © OpenStreetMap | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-AUTH-06-06 | US-AUTH-06-AC02, DEF-17, DEF-18 | C | Tên trống, số điện thoại sai báo tiếng Việt tại trường | `apps/web/test/admin.test.tsx` | ✅ |
| TC-ADMIN-02-04 | US-ADMIN-02, DEF-27 | C | Nhật ký ghi tên và email | `apps/web/test/admin.test.tsx` | ✅ |
| TC-AUTH-03-28, -29 | AUTH-03 (prototype 6 ô) | C | Ô mã 6 ô: gõ từng số tự sang ô kế, Backspace về ô trước, dán cả mã chia đều; thiếu một ô → báo nhập đủ, không gọi API | `apps/web/test/verify-email-page.test.tsx` | ✅ |
| TC-RULES-01…06 | db-schema §5, DEC-09 | E | Rules: `users` chính chủ; `trips` và 7 collection con chỉ thành viên active; client không ghi; 5 collection chỉ API; collection con lạ bị chặn | `apps/api/test/emulator/rules.emulator.test.ts` | ✅ |
| TC-API-VAL-01…03 | api-spec §2 `validate` | I | Sai → 400 `validation-failed` kèm `fields`; bỏ trường lạ (`organizerId`); kiểm quyền chạy trước validate | `apps/api/test/guards.test.ts` | ✅ |
| TC-API-ERR-01 | api-spec §1, §5 | I | Route lạ → 404 `not-found`, đúng dạng lỗi | `apps/api/test/errors.test.ts` | ✅ |
| TC-API-ERR-02 | api-spec §5 | I | `AppError` → đúng HTTP status và trường thêm | `apps/api/test/errors.test.ts` | ✅ |
| TC-API-ERR-03 | api-spec §1, NFR-12 | I | Lỗi lạ → 500 `internal`, không lộ message gốc, stack | `apps/api/test/errors.test.ts` | ✅ |
| TC-API-ERR-04 | api-spec §5 | I | Body JSON hỏng → 400 `validation-failed` | `apps/api/test/errors.test.ts` | ✅ |
| TC-WEB-API-01 | api-spec §1 Xác thực | C | `api()` gắn `Authorization: Bearer` khi có token | `apps/web/test/api-client.test.ts` | ✅ |
| TC-WEB-API-02 | api-spec §5 | C | Lỗi đúng dạng → `ApiError` giữ `code`, trường thêm | `apps/web/test/api-client.test.ts` | ✅ |
| TC-WEB-API-03 | api-spec §5 | C | Mã lạ hoặc mất mạng → `internal` | `apps/web/test/api-client.test.ts` | ✅ |
| TC-SHARED-01…03 | api-spec §5 | U | Mã lỗi viết thường gạch nối, HTTP 4xx/5xx, `isErrorCode` | `packages/shared/test/errors.test.ts` | ✅ |
| TC-PRINT-01-01…06 | F-S2-08, DEC-20 | C | Link "In hoặc lưu PDF" hiện cho mọi thành viên; trang in đủ thông tin chuyến và mọi ngày theo thứ tự; bấm In gọi `window.print()`; ngày trống ghi "Chưa có hoạt động"; chuyến chưa có lịch có link quay về Lịch trình; CSS `@media print` khổ A4, ẩn điều hướng và chống cắt đôi hoạt động | `apps/web/test/print-page.test.tsx` | ✅ |
| TC-COMMENT-01-01…06 | F-S2-07, DEC-21 | E | Chưa đăng nhập 401, ngoài chuyến 403; gửi/xem mới nhất trước với tên từ phiên đăng nhập; rỗng hoặc > 500 ký tự 400; người viết và Organizer xoá được, thành viên khác 403; giới hạn 50 bình luận mới nhất; `/shared/:code` không trả bình luận | `apps/api/test/emulator/comments.emulator.test.ts` | ✅ |
| TC-COMMENT-01-07…12 | F-S2-07, DEC-21 | C | Mục Bình luận cuối trang Tổng quan hiện tên, giờ, nội dung; lỗi rỗng/quá dài hiện dưới ô nhập và giữ chữ; gửi/lỗi mạng; quyền hiện nút Xoá và xác nhận trước khi xoá; lỗi tải có Thử lại | `apps/web/test/comments.test.tsx` | ✅ |
| TC-TRIP-DELETE-01-01…04 | DEC-23 | E | Chưa đăng nhập 401, thành viên thường/người ngoài 403 giữ nguyên dữ liệu; Organizer xoá trả 204, mất khỏi danh sách mọi thành viên, link mời và link chia sẻ hết dùng, dọn sạch 8 collection con, `invites` và `aiRequests` mà không ảnh hưởng chuyến khác | `apps/api/test/emulator/trip-delete.emulator.test.ts` | ✅ |
| TC-TRIP-DELETE-01-05…09 | DEC-23 | C | Chỉ Organizer thấy nút Xoá chuyến; hộp xác nhận cảnh báo đầy đủ, phải gõ đúng tên chuyến mới bấm được; xoá xong về Chuyến đi của tôi; mất mạng báo lỗi và bấm lại được; Huỷ đóng hộp không gọi API | `apps/web/test/delete-trip.test.tsx` | ✅ |
| TC-TRIP-DELETE-01-10 | DEC-23 | E | Xoá 402 lời mời qua nhiều batch, xoá lần nữa nhận 403, chặn ghi muộn lời mời, bình luận và thông tin nhận tiền | `apps/api/test/emulator/trip-delete.emulator.test.ts` | ✅ |
| TC-TRIP-DELETE-01-11 | DEC-23 | E | Giả lỗi recursiveDelete, Member mất quyền, link chia sẻ và lời mời hết dùng. Organizer xoá lại được và không sót dữ liệu | `apps/api/test/emulator/trip-delete.emulator.test.ts` | ✅ |
| TC-TRIP-DELETE-01-12…14 | DEC-23 | C | DELETE hoặc tải lại sau khi mất phản hồi nhận 403 not-trip-member hoặc 404 thì về danh sách. Giữ lỗi 403 khác | `apps/web/test/delete-trip.test.tsx` | ✅ |
| TC-TRIP-DELETE-01-15 | DEC-23 | C | So tên theo NFC, gộp khoảng trắng, trim, phân biệt hoa thường | `apps/web/test/delete-trip.test.tsx` | ✅ |
| TC-TRIP-LEAVE-01-01…06 | DEC-24 | E | Chưa đăng nhập 401, ngoài chuyến 403, thành viên mời người khác 403; Organizer không rời được 400; còn tên trong khoản chi (người trả/người chia) báo "Còn khoản chi chung, hãy xử lý trước"; tự rời mất quyền xem, xoá `members`/`payees`, bỏ giao việc, bình luận cũ hiện "Thành viên"; mời ra thu hồi link mời đang chờ, link mới vẫn mời lại được | `apps/api/test/emulator/trip-members.emulator.test.ts` | ✅ |
| TC-TRIP-LEAVE-01-07…12 | DEC-24 | C | Thành viên thấy nút Rời chuyến, Organizer thấy nút Mời ra cạnh từng người khác; cả hai hỏi xác nhận trước; tự rời về Chuyến đi của tôi, mời ra tải lại chuyến; hiện lỗi khoản chi chung và mất mạng thử lại được; tab đang mở mất quyền lập tức hiện 403 | `apps/web/test/members-page.test.tsx` | ✅ |
| TC-TRIP-LEAVE-01-13…14 | DEC-24 | C | Cho phép tên dài xuống dòng, tên truy cập “Mời ra: Bình”, thông báo kết quả và focus tiêu đề | `apps/web/test/members-page.test.tsx` | ✅ |
| TC-TRIP-LEAVE-01-15…16 | DEC-24 | C | Tự rời nhận 403 not-trip-member hoặc 404, hoặc GET mất quyền trước khi DELETE trả lời, đều về danh sách | `apps/web/test/members-page.test.tsx` | ✅ |
| TC-TRIP-LEAVE-01-17 | DEC-24 | C | Quyết toán cũ hiện “Thành viên” ở số dư và khoản chuyển của người đã rời | `apps/web/test/trip-pages.test.tsx` | ✅ |
| TC-TRIP-LEAVE-01-18 | DEC-23 | C | Huỷ xoá chuyến trả focus về nút Xoá chuyến | `apps/web/test/delete-trip.test.tsx` | ✅ |
| TC-TRIP-LEAVE-01-19 | DEC-24 | E | Sau khi rời, transaction lưu thông tin nhận tiền và tạo bình luận đều trả 403 not-trip-member, không ghi dữ liệu | `apps/api/test/emulator/trip-members.emulator.test.ts` | ✅ |

### 2.1. Đối chiếu các luồng trên nhánh feat/trekmate-mvp-integration

Các nhóm dưới đây trỏ tới bài kiểm thử cụ thể. Một bài tích hợp có nhiều bước và có thể kiểm tra nhiều tiêu chí. Không dùng số bài kiểm thử làm số AC đã nghiệm thu.

| TC | Tiêu chí và dữ liệu | Kết quả mong đợi | Bằng chứng |
|---|---|---|---|
| TC-AUTH-02/03/07 | US-AUTH-01/02/03/07, email ngẫu nhiên ở example.test, OTP 6 chữ số | Pending không xem chuyến, sai mã còn 4 lần, mã hết hạn bị từ chối, mã hợp lệ kích hoạt tài khoản và lưu sở thích | [API](../apps/api/test/emulator/mvp.emulator.test.ts), [web](../apps/web/test/mvp.test.tsx) |
| TC-AUTH-05 | US-AUTH-01/05, tài khoản khoá, hết phiên, người dùng theo link mời | Đăng xuất một lần khi bị khoá, về đúng trang khi đăng nhập lại sau khi hết phiên, kể cả đang ở lời mời (TC-COLLAB-01-11), giữ đích đến qua xác minh | [Web](../apps/web/test/login-page.test.tsx) |
| TC-AUTH-04 | US-AUTH-04-AC01/02, Firebase thành công, email không tồn tại hoặc bị khoá, mất mạng | Gọi SDK với email, giữ thông báo chung, cho thử lại khi mất mạng | [Component với SDK giả](../apps/web/test/recovery.test.tsx) |
| TC-AUTH-06 | US-AUTH-06-AC01…05, tên trống, UID khác, ảnh sai định dạng | Lỗi 400 hoặc 403. Tên mới đến danh sách thành viên, số điện thoại chỉ trong hồ sơ, email không đổi | [API](../apps/api/test/emulator/mvp.emulator.test.ts), Chromium |
| TC-ADMIN-01/02 | US-ADMIN-01-AC02…06, US-ADMIN-02-AC01, lý do thiếu, tự khoá và lỗi SMTP | Nút xác nhận bị chặn khi thiếu lý do, API từ chối sai quyền, khoá có hiệu lực dù email lỗi. Mở khoá và đăng nhập lại được | [API](../apps/api/test/emulator/mvp.emulator.test.ts), [web](../apps/web/test/admin.test.tsx) |
| TC-ADMIN-01-07, -08 | US-ADMIN-01, BR-12 | E | `scripts/set-admin.mjs` chỉ ghi khi có `--confirm`, giữ trạng thái; từ chối tài khoản chưa xác minh hoặc không tồn tại | `apps/api/test/emulator/set-admin.emulator.test.ts` | ✅ |
| TC-TRIP | US-TRIP-01/02/03, 0 hoặc 21 người, ngày đảo ngược, yêu cầu lặp | Chặn dữ liệu sai, không tạo trùng, trạng thái rỗng tách khỏi lỗi mạng, 403 không lộ tên chuyến | [Schema](../packages/shared/test/mvp.test.ts), [web](../apps/web/test/mvp.test.tsx), API |
| TC-PLAN-01 T1…T8 | US-PLAN-01, US-SETUP-03, [mẫu 4 ngày](../apps/api/test/fixtures/ai/plan.ts), JSON lỗi, hết thời gian, thiếu ngày, sai quyền, hạn mức thử 1 lượt | Chỉ lấy toạ độ từ OpenStreetMap, hoàn lượt khi dịch vụ không khả dụng, mở lại sau khi áp dụng không trừ lượt trong 24 giờ, hỏi trước khi ghi đè, áp dụng một lần | [Gemini](../apps/api/test/gemini.test.ts), [API](../apps/api/test/emulator/mvp.emulator.test.ts) |
| TC-ITEM, TC-PLAN-03 | US-PLAN-02/03, hai giờ đảo thứ tự, tuyến 3 điểm và 1 điểm chưa xác minh | Chỉ người tổ chức sửa lịch. Giữ điểm đầu, rút ngắn tuyến mẫu, bỏ qua vị trí chưa xác minh. Bản đồ lỗi vẫn có danh sách | [Thuật toán](../apps/web/test/route.test.ts), API, Chromium |
| TC-COLLAB | US-COLLAB-01…04, mời hết hạn, thu hồi, mở lặp, đủ 20 người, giao việc ngoài nhóm | Từ chối đúng quyền, không thêm trùng, người được giao cập nhật được nhưng không xoá được | [API](../apps/api/test/emulator/mvp.emulator.test.ts), Chromium |
| TC-BUDGET-01…05 | US-BUDGET-01…05, tổng 1.000.001 đ, chi hộ, nhóm 1–20 người, chia 100.000 đ cho hai người | Tổng phân bổ đúng đến đồng, cân bằng số dư, thu 50.000 đ. Sửa chi phí khiến QR cũ trả 409 | [Phép tính](../packages/shared/test/budget.test.ts), API, Chromium |
| TC-RULES-07/08 | US-BUDGET-05-AC06, US-ADMIN-01-AC01, tài khoản khác và claim cũ | Chặn đọc chéo thông tin nhận tiền hoặc đọc chuyến khi đã bị khoá | [Firebase Rules](../apps/api/test/emulator/rules.emulator.test.ts), chạy trên CI |
| TC-WEB | US-SYSTEM-01-AC01…04, US-COLLAB-03-AC02, hai phiên Chromium | Trang 404, chặn truy cập chuyến người khác, giữ nội dung khi offline, đồng bộ công việc trong 5 giây | [Routes](../apps/web/test/routes.test.tsx), [ảnh 1280 px](./screenshots/overview.png), [ảnh 390 px](./screenshots/tasks.png) |

## 3. Kết quả theo sprint

| Ngày | Nhánh / PR | Lệnh | Kết quả |
|---|---|---|---|
| 15/12/2026 | Khung GĐ4 (US-SETUP-01), PR #3 | `npm run lint && npm run typecheck && npm test && npm run build` | Lint, typecheck, build xanh. Test: shared 3/3, api 10/10, web 6/6 (19/19 pass) |
| 15/12/2026 | US-SETUP-02 | như trên + `npm run test:emulator` | Lint, typecheck, build xanh. Test: shared 3/3, api 33/33, web 6/6 (42/42); Emulator 11/11 |
| 23/12/2026 | Sửa lỗi sau rà soát (`fix/firebase-outage-windows`) | như trên | Lint, typecheck, build xanh. Test: shared 3/3, api 36/36, web 6/6 (45/45); Emulator 11/11 |
| 23/12/2026 | US-AUTH-02 | như trên + `npm run test:emulator` | Lint, typecheck, build xanh. Test: shared 6/6, api 51/51, web 11/11 (68/68); Emulator 14/14 |
| 23/12/2026 | US-AUTH-03 | như trên + `npm run test:emulator` | Lint, typecheck, build xanh. Test: shared 7/7, api 65/65, web 19/19 (91/91); Emulator 17/17 |
| 23/12/2026 | US-AUTH-01 | như trên + `npm run test:emulator` | Lint, typecheck, build xanh. Test: shared 8/8, api 70/70, web 30/30 (108/108); Emulator 18/18. Kèm ô OTP 6 ô theo prototype |
| 24/12/2026 | `feat/trekmate-mvp-integration` từ `main` f8c7e45 và PR #7 | `npm run test --workspaces --if-present -- --maxWorkers=1` và `npm run test:emulator -w @trekmate/api` với Auth và Firestore Emulator đang chạy | 14/14 shared, 79/79 API, 45/45 web và 29/29 Emulator. Tổng 167/167. Lần chạy song song có ca quá thời gian. Khi chạy lại tuần tự giữ nguyên giới hạn và các kiểm tra |
| 24/12/2026 | Cùng nhánh, kiểm tra giao diện | Chromium 360, 390 và 1280 px, hai phiên với tài khoản thử | Đăng ký và OTP, hồ sơ, quản trị, tạo chuyến, AI, bản đồ, lời mời, công việc, mất mạng, ngân sách và QR. Đồng bộ trạng thái trong khoảng 0,69 giây và 1,52 giây ở hai lần đo trên Emulator |
| 24/12/2026 | Kiểm tra hồi quy PR #12 | Cài sạch và build bằng `@vercel/express` trên Cloud | Chọn đúng entry, health 200, đăng ký sai 400, 34 route riêng trả 401 khi chưa đăng nhập. Dừng đúng dự kiến nếu thiếu cấu hình bắt buộc |
| 24/12/2026 | Giao diện AUTH-01…05 (DEC-13) | `npm run lint`, `typecheck`, `test`, `build` và chụp màn hình Chromium 360, 390, 820, 1280 px | Lint, typecheck, build xanh. Test: shared 14/14, api 80/80, web 48/48. Không tràn ngang ở cả 4 cỡ màn hình |
| 24/12/2026 | Sửa DEF-01…08 | `npm run lint`, `typecheck`, `test`, `build` | Lint, typecheck, build xanh. Test: shared 15/15, api 80/80, web 62/62 (157/157) |
| 24/12/2026 | Sửa DEF-09…15 | như trên + `npm run test:emulator` | Lint, typecheck, build xanh. Test: shared 16/16, api 80/80, web 70/70 (166/166); Emulator 30/30 |
| 24/12/2026 | Sửa DEF-16…27 | như trên | Lint, typecheck, build xanh. Test: shared 16/16, api 80/80, web 89/89 (185/185); Emulator 30/30 |
| 24/12/2026 | Sửa DEF-32 | như trên | Lint, typecheck, build xanh. Test: shared 16/16, api 89/89, web 89/89 (194/194); Emulator 31/31 |
| 24/12/2026 | Sửa DEF-33 | như trên | Lint, typecheck, build xanh. Test: shared 16/16, api 93/93, web 89/89 (198/198); Emulator 33/33 |
| 25/12/2026 | Bản đồ OpenStreetMap (DEC-15) | như trên, thêm Chromium 360 và 1280 px với Nominatim, ảnh bản đồ giả | Lint, typecheck, build xanh. Test: shared 16/16, api 129/129, web 114/114 (259/259); Emulator 39/39. Lịch 12 địa điểm tìm xong sau khoảng 18 giây, không tràn ngang |
| 25/12/2026 | Lịch AI đã tạo (DEC-16) | như trên, thêm Chromium 360 và 1280 px | Lint, typecheck, build xanh. Test: shared 16/16, api 129/129, web 117/117 (262/262); Emulator 40/40. Hết lượt, mở lịch cũ và áp dụng lại được, không tràn ngang |
| 25/12/2026 | Link chỉ để xem (FR-34, DEC-17) | như trên, Chromium 360 và 1280 px | Lint, typecheck, build xanh. Test: shared 16/16, api 129/129, web 121/121 (tổng 266), Emulator 41/41. Đi tay: tạo, sao chép, khách mở, tắt link |
| 25/12/2026 | Tìm địa điểm (FR-35, DEC-19) | như trên, Chromium 360 và 1280 px, `vercel build` | Lint, typecheck, build xanh. Test: shared 16/16, api 138/138, web 127/127 (tổng 281), Emulator 49/49. Gói deploy có `places.json`. Đi tay: tìm, lọc, đổi khu vực, thêm vào ngày 2, về lịch trình |
| 25/12/2026 | In hoặc lưu PDF lịch trình (`feat/f-s2-08-in-lich-trinh`, F-S2-08, DEC-20) | `npm run lint && npm run typecheck && npm test && npm run build`, `npx prettier --check .` | Lint, format, typecheck, build xanh. Test: shared 16/16, api 134/134, web 130/130 (tổng 280/280) |
| 25/12/2026 | Bình luận trong chuyến (`feat/f-s2-07-binh-luan`, F-S2-07, DEC-21) | `npm run lint && npm run typecheck && npm test && npm run build`, `npx prettier --check .`, `npm run test:emulator` | Lint, format, typecheck, build xanh. Test: shared 16/16, api 134/134, web 129/129 (tổng 279/279); Emulator 54/54 |
| 25/12/2026 | Ghép in lịch trình và bình luận với bản có Tìm địa điểm | như trên, thêm Chromium 360 và 1280 px, hai tài khoản | Lint, typecheck, build xanh. Test: shared 16/16, api 138/138, web 140/140 (tổng 294), Emulator 55/55. Bản PDF A4 5 trang không cắt đôi hoạt động; gửi, báo lỗi 501 ký tự, xoá bình luận đạt |
| 25/12/2026 | Lịch mẫu (F-S2-04, DEC-22) | như trên, Chromium 360 và 1280 px | Lint, typecheck, build xanh. Test: shared 16/16, api 139/139, web 141/141 (tổng 296), Emulator 57/57. Đi tay với AI giả: chuyến thứ hai mở lịch mẫu và áp dụng |
| 25/12/2026 | Xoá chuyến (`feat/xoa-chuyen`, DEC-23) | `npm run lint && npm run typecheck && npm test && npm run build`, `npx prettier --check .`, `npm run test:emulator` | Lint, format, typecheck, build xanh. Test: shared 16/16, api 139/139, web 153/153 (tổng 308/308); Emulator 59/59 |
| 25/12/2026 | DEC-23 sau khi ghép `eb201cd` | `npm ci`, lint, typecheck, test, build, format:check, test:emulator | Đạt 312/312 (shared 16, API 139, web 157) và 60/60 Emulator. Bản sao sạch, Java 21, Firestore cổng 18081 do 8080 đang dùng. |
| 25/12/2026 | DEC-23 sau review PR #53 | `npm ci`, lint, typecheck, test, build, format:check, test:emulator (Java 21, Firestore 18081) | Đạt 318/318 (shared 16, API 139, web 163) và 61/61 Emulator. Chrome 360 và 1280 px trên Emulator, nhập tên dạng NFD với một khoảng trắng thay cho hai, ngắt phản hồi DELETE sau 204, cả hai về danh sách. |
| 25/12/2026 | Rời chuyến và mời thành viên ra (`feat/roi-chuyen`, DEC-24) | `npm run lint && npm run typecheck && npm test && npm run build`, `npx prettier --check .`, `npm run test:emulator` | Lint, format, typecheck, build xanh. Test: shared 16/16, api 139/139, web 154/154 (tổng 309/309); Emulator 62/62 |
| 25/12/2026 | DEC-24 sau review PR #54 và ghép `32ad4a6` | `npm ci`, lint, typecheck, test, build, format:check, test:emulator (Java 21, cổng 18081) | Đạt 331/331 (shared 16, API 139, web 176) và 67/67 Emulator. Chrome 360 và 1280 px, tên đầy đủ, mời ra có thông báo và focus, tự rời khi phản hồi DELETE trễ 4,5 giây không hiện 403. |
| 25/12/2026 | Task 5 (DEC-25, TC-STAY-01) | `npm ci`, lint, typecheck, test, build, format:check, test:emulator (Java 21, Firestore 18081) | Đạt 344/344 (shared 20, API 139, web 185), Emulator 67/67. Chrome 360 và 1280 px, 4 người, 2 đêm, hạn mức lưu trú 3.000.000 ₫. Sau khi nhập chi phí lưu trú 600.000 ₫ rồi quay lại, mức nhóm giảm từ 1.500.000 xuống 1.200.000 ₫ và mỗi người từ 375.000 xuống 300.000 ₫ mỗi đêm. |
| 25/12/2026 | Task 6 (DEF-36, DEF-39) | `npm ci`, lint, typecheck, test, build, format:check, test:emulator (Java 21, Firestore 18081) | Đạt 356/356 (shared 20, API 139, web 197), Emulator 67/67. Chrome 360 và 1280 px với Firebase Emulator, trì hoãn accounts:lookup và khoá tài khoản rồi tải lại. Ở 320 và 360 px, 499.999.999.000 ₫ và 124.999.999.000 ₫ xếp dọc, không ngắt số hay tràn ngang. Chrome 360 px, khoá tài khoản sau khi trang Lưu trú hiện dữ liệu rồi tải lại → 6/6 lần thấy ended. Khi khoá ngay lúc trang còn tải và lập tức reload, 2/6 lần thấy ended, 4/6 về đăng nhập. Trong 3/4 lần về đăng nhập, Chrome ghi nhận điều hướng locked trước reload (đã vào locked thì phải xoá cờ). Một lần chưa xác định được màn trước reload. |

SMTP, Gemini, Nominatim và ảnh bản đồ dùng dữ liệu hoặc dịch vụ mô phỏng. Đã kiểm tra cả trường hợp bản đồ không tải được. Chưa gửi thư thật, đo chất lượng lịch AI thật, xác minh QR bằng ngân hàng, deploy hay UAT.

Cuối Sprint 1 và Sprint 2 thêm một dòng tổng: số TC, pass/fail, số AC của sprint đã có TC.

## 4. Lỗi phát hiện

Bảng lỗi đã chuyển sang [Defect Log](../06-release/defect-log.md). Lỗi mới ghi ở đó, bắt đầu từ DEF-34.
