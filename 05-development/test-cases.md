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
| TC-SETUP-01-10 | US-SETUP-01-AC01 | T | Trên URL Vercel: trang chủ và `/api/v1/health` thành công | — | ⏳ chờ tạo project Vercel |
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

### 2.1. Đối chiếu các luồng trên nhánh feat/trekmate-mvp

Các nhóm dưới đây trỏ tới bài kiểm thử cụ thể. Một bài tích hợp có nhiều bước và có thể kiểm tra nhiều tiêu chí. Không dùng số bài kiểm thử làm số AC đã nghiệm thu.

| TC | Tiêu chí và dữ liệu | Kết quả mong đợi | Bằng chứng |
|---|---|---|---|
| TC-AUTH-02/03/07 | US-AUTH-01/02/03/07, email ngẫu nhiên ở example.test, OTP 6 chữ số | Pending không xem chuyến, sai mã còn 4 lần, mã hết hạn bị từ chối, mã hợp lệ kích hoạt tài khoản và lưu sở thích | [API](../apps/api/test/emulator/mvp.emulator.test.ts), [web](../apps/web/test/mvp.test.tsx) |
| TC-AUTH-04 | US-AUTH-04-AC01/02, Firebase thành công, email không tồn tại hoặc bị khoá, mất mạng | Gọi SDK với email, giữ thông báo chung, cho thử lại khi mất mạng | [Component với SDK giả](../apps/web/test/recovery.test.tsx) |
| TC-AUTH-06 | US-AUTH-06-AC01…05, tên trống, UID khác, ảnh sai định dạng | Lỗi 400 hoặc 403. Tên mới đến danh sách thành viên, số điện thoại chỉ trong hồ sơ, email không đổi | [API](../apps/api/test/emulator/mvp.emulator.test.ts), Chromium |
| TC-ADMIN-01/02 | US-ADMIN-01-AC02…06, US-ADMIN-02-AC01, lý do thiếu, tự khoá và lỗi SMTP | Nút xác nhận bị chặn khi thiếu lý do, API từ chối sai quyền, khoá có hiệu lực dù email lỗi. Mở khoá và đăng nhập lại được | [API](../apps/api/test/emulator/mvp.emulator.test.ts), [web](../apps/web/test/admin.test.tsx) |
| TC-TRIP | US-TRIP-01/02/03, 0 hoặc 21 người, ngày đảo ngược, yêu cầu lặp | Chặn dữ liệu sai, không tạo trùng, trạng thái rỗng tách khỏi lỗi mạng, 403 không lộ tên chuyến | [Schema](../packages/shared/test/mvp.test.ts), [web](../apps/web/test/mvp.test.tsx), API |
| TC-PLAN-01 T1…T8 | US-PLAN-01, US-SETUP-03, [mẫu 4 ngày](../apps/api/test/fixtures/ai/plan.ts), JSON lỗi, hết thời gian, thiếu ngày, sai quyền, hạn mức thử 1 lượt | Chỉ lấy toạ độ từ Places, hoàn lượt khi dịch vụ lỗi, dùng cache, hỏi trước khi ghi đè, áp dụng một lần | [Gemini](../apps/api/test/gemini.test.ts), [API](../apps/api/test/emulator/mvp.emulator.test.ts) |
| TC-ITEM, TC-PLAN-03 | US-PLAN-02/03, hai giờ đảo thứ tự, tuyến 3 điểm và 1 điểm chưa xác minh | Chỉ người tổ chức sửa lịch. Giữ điểm đầu, rút ngắn tuyến mẫu, bỏ qua vị trí chưa xác minh. Thiếu khoá vẫn có danh sách | [Thuật toán](../apps/web/test/route.test.ts), API, Chromium |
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
| 23/12/2026 | feat/trekmate-mvp | `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build` | Đạt, 63/63 gồm 9 shared, 37 API và 17 web. Quét bundle sau build không tìm thấy tên biến máy chủ hoặc 5 giá trị thử |
| 23/12/2026 | feat/trekmate-mvp | `npm run test:emulator -w @trekmate/api -- mvp` | 9/9 ca tích hợp MVP với Auth Emulator và Firestore mô phỏng gRPC |
| 23/12/2026 | feat/trekmate-mvp | Chromium, hai phiên độc lập | Đạt các bước thử bên dưới, gồm màn hình 360, 390 và 1280 px |
| 23/12/2026 | [PR #7](https://github.com/huukhanhh/LingoCraft-AI/pull/7) sau khi đồng bộ PR #6 | `npm test -w @trekmate/api` và chạy lại nhóm tích hợp MVP | API 40/40, tích hợp MVP 9/9. Tổng bộ mặc định tăng từ 63 lên 66 ca do 3 ca mới từ PR #6 |

[GitHub Actions trên eca7e03](https://github.com/huukhanhh/LingoCraft-AI/actions/runs/51289666901) đã chạy thành công hai job `check` và `emulator`. Bộ Firebase Emulator gồm 5 ca xác thực, 9 ca MVP và 8 ca Security Rules. Xem [kiểm tra mới nhất của PR #7](https://github.com/huukhanhh/LingoCraft-AI/pull/7/checks) sau khi đồng bộ với PR #6.

### 3.1. Cách tái hiện trên trình duyệt

1. Dùng hai tài khoản thử và chuyến Huế, từ 15 đến 18/05/2028, hai người. Nhập mật khẩu xác nhận sai, thử mã OTP sai rồi đúng. Kiểm tra ảnh không hợp lệ, lưu ảnh hợp lệ và tải lại hồ sơ. Người dùng thường vào quản trị phải thấy 403.
2. Chọn Ẩm thực. Thử ngày về trước ngày đi, sau đó sửa ngày để tạo chuyến. Thêm hoạt động bằng tay, xem lịch AI mẫu và xác nhận thay thế. Tắt cấu hình Maps, kiểm tra danh sách và thông báo khi chưa đủ 3 điểm.
3. Ở phiên thứ hai kiểm tra quyền trước khi tham gia. Mở link mời sau khi đăng xuất, đăng nhập và tham gia. Giao việc thuê xe, đánh dấu hoàn thành từ phiên thứ hai. Phiên đầu thấy thay đổi sau khoảng 3 giây trên đường dự phòng đọc API. Ngắt mạng khi thêm việc và kiểm tra tên việc vẫn còn trong form.
4. Đặt hạn mức 1.000.000 đ, nhập khoản chi 120.000 đ, tính quyết toán rồi mở mã VietQR với thông tin giả. Không chuyển tiền.

### 3.2. Giới hạn của kết quả tại máy

- Máy không tải được JAR Firestore chính thức (HTTP 403). Kết quả gRPC ở trên không bao gồm đánh giá Rules. Kiểm tra kết quả đầy đủ của `npm run test:emulator` trên GitHub Actions.
- Thư, Gemini và Places dùng dữ liệu thử. Cần thử lại với hạ tầng thật theo [dev-setup.md](./dev-setup.md) trước khi phát hành. Chưa nghiệm thu độ trễ, uptime, tỷ lệ xác minh địa điểm, UAT hoặc triển khai production.
- Một số gói Firebase cảnh báo phiên bản Node cao hơn Node 22 của repo. Vite báo tệp JavaScript chính khoảng 929 kB sau rút gọn, 282 kB sau gzip. Cần đo lần tải đầu trên thiết bị thật.

## 4. Lỗi phát hiện chưa sửa

| ID | TC | Mô tả | Mức độ | Trạng thái |
|---|---|---|---|---|
| — | — | Chưa có | — | — |

T5 chuyển bảng này thành Defect Log (module GĐ5 `release-qa`).
