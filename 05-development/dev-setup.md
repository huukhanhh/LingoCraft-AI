> **Liên kết ngữ cảnh:** [05-development](./README.md) | [Module Setup](../00-ai-harness/build-setup.md) | [Kiến trúc §6–§8](../04-architecture/software-architecture.md) | [Glossary](../00-ai-harness/glossary.md)

# Dev Setup — chạy TrekMate trên máy

**Từ viết tắt trong file:** API, CI, SDK, FE / BE. Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## 1. Cần có

| Công cụ | Phiên bản | Ghi chú |
|---|---|---|
| Node.js | 22 (xem `.nvmrc`) | Dùng `nvm use` nếu có nvm |
| npm | đi kèm Node 22 | Repo dùng npm workspaces, không dùng yarn/pnpm |
| Git | bất kỳ bản mới | |
| Java | 21 trở lên | Chỉ cần khi chạy Firebase Emulator (từ US-SETUP-02) |
| Firebase CLI | không cần cài; script gọi `npx firebase-tools@15.40.0` | Lần đầu chạy tải Emulator (~vài chục MB) |

## 2. Cài và chạy

```bash
git clone https://github.com/huukhanhh/LingoCraft-AI.git
cd LingoCraft-AI
npm ci                              # cài mọi workspace, tự build packages/shared

cp apps/api/.env.example apps/api/.env
npm run dev:api                     # http://localhost:3001/api/v1/health

# terminal khác
npm run dev:web                     # http://localhost:5173 — thấy "API hoạt động"
```

Web gọi `/api/...`; Vite chuyển sang `localhost:3001` khi dev.

## 3. Lệnh thường dùng (chạy ở gốc repo)

| Lệnh | Làm gì |
|---|---|
| `npm run lint` | ESLint cho mọi file TypeScript |
| `npm run format` / `format:check` | Prettier sửa / kiểm định dạng |
| `npm run typecheck` | `tsc --noEmit` cho 3 workspace |
| `npm test` | Vitest cho 3 workspace |
| `npm test -w @trekmate/api` | Chỉ test API (tương tự `@trekmate/web`, `@trekmate/shared`) |
| `npm run build` | Build shared, api, web (`apps/web/dist`) |
| `node scripts/check-bundle-secrets.mjs apps/web/dist` | Kiểm bundle không có secret server (US-SETUP-01-AC02) |
| `npm run emulators` | Bật Firebase Auth + Firestore Emulator (UI ở `localhost:4000`) |
| `npm run test:emulator` | Bật Emulator, chạy test cần Firebase thật (token, Security Rules), rồi tắt |

CI (`.github/workflows/ci.yml`) có 2 job cho mọi PR: `check` (lint → format → typecheck → test → build → kiểm secret) và `emulator` (`npm run test:emulator`).

## 4. Biến môi trường

| Nơi | File mẫu | Bắt buộc hiện tại |
|---|---|---|
| API | `apps/api/.env.example` → `apps/api/.env` | `WEB_ORIGIN`; và Firebase: `FIREBASE_AUTH_EMULATOR_HOST` (máy mình) hoặc `FIREBASE_SERVICE_ACCOUNT` (Vercel, bắt buộc ở production, khi đó không được đặt biến Emulator) |
| Web | `apps/web/.env.example` → `apps/web/.env.local` | VITE_FIREBASE_CONFIG cho bản build. Vite dev mặc định dùng Emulator nếu bỏ trống |

Thiếu biến bắt buộc, API dừng và in: `Thiếu hoặc sai biến môi trường: WEB_ORIGIN. Xem apps/api/.env.example.` Bảng đầy đủ: [software-architecture.md](../04-architecture/software-architecture.md) §7. Biến `VITE_*` nằm trong bundle trình duyệt nên chỉ chứa giá trị công khai.

## 5. Firebase Emulator (từ US-SETUP-02)

```bash
npm run emulators                    # terminal 1: project demo-trekmate, không đụng dữ liệu thật
npm run dev:api                      # terminal 2: .env mẫu đã trỏ sẵn Emulator
```

API gọi Firebase khi có request cần đăng nhập; `/health` chạy được cả khi chưa bật Emulator.

Từ US-AUTH-02: chưa đặt `SMTP_*` trong `apps/api/.env` thì API không gửi email thật mà in mã OTP ra terminal 2, dạng `[dev-mailer] Mã OTP cho an.sv@example.test: 430910`. Muốn thử gửi thật thì điền 4 biến `SMTP_*`, `MAIL_FROM` theo `.env.example`.

Từ US-AUTH-03: `npm run dev:web` không có `VITE_FIREBASE_CONFIG` thì SPA tự đăng nhập vào Auth Emulator (`127.0.0.1:9099`, project `demo-trekmate`), nên chạy đủ luồng đăng ký → nhập mã → USER-01 trên máy mà không cần project Firebase thật. Trên Vercel (project web) phải đặt `VITE_FIREBASE_CONFIG`.

## 6. Deploy (Tech Lead làm)

Làm theo [deploy-vercel.md](./deploy-vercel.md): Firebase, Gmail SMTP, 2 project Vercel (`apps/api`, `apps/web`), biến môi trường và bảng test sau deploy.

## 7. Lỗi hay gặp

| Triệu chứng | Cách sửa |
|---|---|
| `Cannot find module '@trekmate/shared'` | Chạy `npm install` ở gốc (postinstall build shared) hoặc `npm run build -w @trekmate/shared` |
| Trang chủ báo "Không kết nối được API" | Chưa chạy `npm run dev:api`, hoặc `WEB_ORIGIN` sai cổng |
| `Thiếu hoặc sai biến môi trường` | Tạo `apps/api/.env` từ `.env.example` |
| `npm run test:emulator` báo lỗi Java | Cài JDK 21 trở lên (firebase-tools sắp yêu cầu 25) |
| ESLint báo `'process' is not defined` ở file mới | File nằm ngoài các nhóm file trong `eslint.config.js`; thêm đường dẫn vào nhóm Node |


## 8. Chạy thử MVP theo vai trò

1. Chạy Node theo `.nvmrc`, Java 21+, cài bằng `npm ci`. Cấu hình file API từ mẫu, bật Auth và Firestore Emulator trước khi chạy API và web. Dùng cùng project demo-trekmate. Khi không đặt `VITE_FIREBASE_CONFIG`, Vite dev nối Auth 9099 và Firestore 8080 trên máy **trình duyệt**. Nếu dùng máy từ xa cần chuyển tiếp cả hai cổng đó.
2. Ở môi trường development, bỏ trống SMTP để đọc OTP tại terminal của API. Production cần `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` và `MAIL_FROM`. `SMTP_PORT` mặc định 465. Nếu SMTP gửi OTP thất bại, API trả 502, giữ tài khoản pending và xoá mã để cho phép gửi lại ngay. Sau khi gửi thành công, chờ 60 giây trước lần gửi tiếp theo. Không dùng email thật trong bộ test.
3. Với Firebase thật, bật đăng nhập Email/Password, khai báo JSON công khai của ứng dụng web trong `VITE_FIREBASE_CONFIG`, khai báo service account riêng cho API và bỏ hai biến Emulator. Phải áp dụng phiên bản `firestore.rules` của nhánh trước khi lưu thông tin ngân hàng. Chỉ dùng thông tin thử nghiệm trong quá trình review.
4. Lịch AI cần `GEMINI_MODEL`, `GEMINI_API_KEY` ở API. Vị trí địa điểm tìm qua Nominatim của OpenStreetMap, không cần khoá; giữ đúng [quy định](https://operations.osmfoundation.org/policies/nominatim/), không chạy test tự động vào dịch vụ thật. Thiếu cấu hình Gemini, dùng Tự thêm hoạt động. Bản thử giới hạn 5 yêu cầu mỗi ngày theo giờ Việt Nam, điều chỉnh bằng `AI_DAILY_LIMIT`.
5. Mở hai phiên trình duyệt riêng. Người tổ chức lưu sở thích, tạo chuyến, lập lịch và gửi link mời. Thành viên mở link, đăng nhập rồi tham gia. Thử giao việc và đổi trạng thái. Thành viên không sửa được lịch. Trang chuyến dùng listener Firestore và đọc lại qua API khi chưa đồng bộ.
6. Đặt hạn mức, ghi một khoản chi và tính quyết toán. Kiểm tra số dư, sửa khoản chi rồi kiểm tra kết quả cũ không mở được QR. VietQR được tạo tại trình duyệt, không gọi ngân hàng và không xác nhận giao dịch.
7. Để chạy tự động không cần khóa dịch vụ, dừng bộ Emulator thủ công rồi dùng `npm run test:emulator`. Bộ test MVP dùng Firebase Emulator, thay đầu gửi thư, Gemini và Nominatim bằng dữ liệu giả chỉ trong test. Chỉ chạy trên project demo.

Trước khi phát hành cần thử SMTP, Gemini, tìm vị trí với cấu hình của nhóm, kiểm tra phân quyền bằng Rules đã triển khai, thử hai trình duyệt trên Firebase thật và đối chiếu QR với ứng dụng ngân hàng mà không chuyển tiền. Không dùng số liệu từ dịch vụ giả để báo cáo chất lượng dịch vụ thật.

### Kiểm tra hồ sơ, bản đồ và quản trị

- Trong **Sở thích → Sửa hồ sơ**, thử ảnh JPG/PNG/WebP dưới 2 MB. Sau khi lưu, mở lại trang thành viên để kiểm tra tên và ảnh. Số điện thoại chỉ nằm trong hồ sơ cá nhân.
- Trong **Lịch trình → Xem bản đồ**, kiểm tra ghim đánh số và dòng © OpenStreetMap. Không tải được bản đồ thì vẫn xem được danh sách. Đề xuất tuyến cần ít nhất ba địa điểm đã xác minh, giữ nguyên điểm đầu và chỉ ước tính khoảng cách đường chim bay.
- Với tài khoản quản trị thử do Tech Lead cấp trong Firebase (claim và hồ sơ cùng có role admin, status active), mở `/admin/users`. Thử khoá và mở khoá một tài khoản thử, kiểm tra lý do cùng kết quả gửi email ở `/admin/audit`. Không có màn hình nâng quyền. Test tự tạo tài khoản quản trị trong Emulator.
- **Quên mật khẩu** dùng mẫu thư đặt lại mật khẩu của Firebase Auth. Bật bảo vệ chống dò email trong Firebase và kiểm tra tên miền, mẫu thư, đường dẫn khôi phục trước khi phát hành. Thư này tách riêng khỏi SMTP dùng cho OTP và thông báo quản trị.
