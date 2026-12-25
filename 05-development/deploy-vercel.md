> **Liên kết ngữ cảnh:** [05-development](./README.md) | [Dev Setup](./dev-setup.md) | [Software Architecture §7](../04-architecture/software-architecture.md) | [06-release](../06-release/README.md) | [Glossary](../00-ai-harness/glossary.md)

# Deploy lên Vercel và test thử

**Từ viết tắt trong file:** API, SPA (Single Page Application), SMTP (giao thức gửi email), OTP (One-Time Password), CORS (Cross-Origin Resource Sharing), SDK. Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

Người làm: Tech Lead hoặc thành viên giữ tài khoản Google, Vercel của nhóm. Mất khoảng 45 phút lần đầu. Làm theo đúng thứ tự, vì project web cần domain của project api, và api cần domain của web.

## TL;DR

0. Chỉ chủ repo import được vào Vercel; thành viên khác deploy từ fork (§0).
1. Firebase: tạo project, bật đăng nhập email + mật khẩu, tạo Firestore, lấy service account và cấu hình web.
2. Gmail: tạo App Password để gửi mã OTP.
3. Vercel project **api** (Root Directory `apps/api`) với 7 biến môi trường.
4. Vercel project **web** (Root Directory `apps/web`), sửa `apps/web/vercel.json` trỏ về api.
5. Test: `/api/v1/health` → đăng ký → nhận email OTP → xác minh → đăng xuất → đăng nhập.

## 0. Ai được import repo vào Vercel

Vercel chỉ cho **chủ** repo thuộc tài khoản GitHub cá nhân import repo; cộng tác viên (collaborator) không import được [DOC: vercel.com/docs/git/vercel-for-github, mục Personal account repositories, 12/2026]. `huukhanhh/LingoCraft-AI` là repo cá nhân, nên có hai cách:

| Cách | Làm | Lưu ý |
|---|---|---|
| Chủ repo import (khuyến nghị lâu dài) | Chủ repo `huukhanhh` đăng nhập Vercel bằng GitHub và làm bước 3–4 | Mỗi lần merge `main` là Vercel tự deploy |
| Thành viên deploy từ fork (đang dùng) | Trên GitHub bấm **Fork** về tài khoản mình, import **bản fork** vào Vercel | Sau **mỗi lần merge** vào repo gốc, mở bản fork bấm **Sync fork → Update branch**, nếu không Vercel vẫn chạy code cũ |

## 1. Firebase

1. Vào <https://console.firebase.google.com> → **Add project**, đặt tên `trekmate-prod` (không cần Google Analytics).
2. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable** (chỉ bật dòng đầu, không bật Email link). Bật thêm **Google**: đặt tên hiển thị `TrekMate`, chọn email hỗ trợ (người dùng sẽ thấy email này ở màn đăng nhập Google). Có domain web rồi thì thêm vào **Settings → Authorised domains**, thiếu bước này cửa sổ Google báo lỗi.
3. **Build → Firestore Database → Create database**, chọn vùng `asia-southeast1` (Singapore), chế độ **production**. Chọn vùng khác thì đổi `regions` trong `apps/api/vercel.json` theo vùng Vercel gần nhất.
4. Deploy Rules và index từ máy (ở gốc repo):

   ```bash
   npx --yes firebase-tools@15.40.0 login
   npx --yes firebase-tools@15.40.0 deploy --only firestore --project trekmate-prod
   ```

5. **Project settings → Service accounts → Generate new private key** → tải file JSON. File này là **secret**: không commit, không gửi qua chat nhóm.
6. **Project settings → General → Your apps → Web (`</>`)**, đặt tên `trekmate-web`, bỏ qua Hosting. Chép đối tượng `firebaseConfig` (apiKey, authDomain, projectId, appId…). Cấu hình này **không phải secret**.

## 2. Gmail gửi OTP (DEC-10)

1. Dùng một Gmail riêng của nhóm, bật **Xác minh 2 bước** tại <https://myaccount.google.com/security>.
2. Mở <https://myaccount.google.com/apppasswords>, tạo App Password tên `trekmate`, chép 16 ký tự (bỏ dấu cách).

Production **bắt buộc** đủ biến SMTP: thiếu thì API dừng khi khởi động và báo tên biến thiếu (US-AUTH-02).

## 3. Project Vercel `api`

1. <https://vercel.com/new> → **Import** repo `LingoCraft-AI` (hoặc bản fork, xem §0).
2. **Project Name** `trekmate-api`. **Root Directory** → Edit → chọn `apps/api`. **Framework Preset**: Express (Vercel tự nhận). Không sửa Build, Output, Install: `apps/api/vercel.json` đã đặt lệnh cài từ gốc repo (`cd ../.. && npm ci`), lệnh này build luôn `packages/shared`.
3. Mở **Environment Variables**, thêm cho môi trường **Production** và **Preview**:

| Biến | Giá trị |
|---|---|
| `WEB_ORIGIN` | `https://trekmate-web.vercel.app` (domain web ở bước 4; sửa lại nếu Vercel cấp tên khác) |
| `FIREBASE_PROJECT_ID` | `trekmate-prod` |
| `FIREBASE_SERVICE_ACCOUNT` | Dán **toàn bộ** nội dung file JSON ở bước 1.5 |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_USER` | Gmail của nhóm |
| `SMTP_PASS` | App Password 16 ký tự |
| `MAIL_FROM` | `TrekMate <gmail-cua-nhom@gmail.com>` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Khoá và tên model Gemini API (dòng Flash) dùng để tạo lịch |
| `AI_DAILY_LIMIT` | Tuỳ chọn, mặc định 5 lượt mỗi người mỗi ngày theo giờ Việt Nam |

**Không** thêm `FIREBASE_AUTH_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST`: production có hai biến này thì API từ chối khởi động (US-SETUP-02).

4. **Deploy**. Xong thì mở `https://<domain-api>/api/v1/health`, phải thấy `{"status":"ok","service":"trekmate-api",…}`.
   - Báo 500 `FUNCTION_INVOCATION_FAILED` → mở **Logs**, tìm dòng `Thiếu hoặc sai biến môi trường: …`, thêm đúng biến được nêu rồi **Redeploy**.
   - Báo `Cannot find module '@trekmate/shared'` → **Settings → Build and Deployment → Root Directory**, bật **Include source files outside of the Root Directory in the Build Step**, rồi Redeploy.

## 4. Project Vercel `web`

1. Kiểm `apps/web/vercel.json`: dòng `destination` của `/api/:path*` phải là domain api ở bước 3. Hiện trỏ `https://trekmate-eight.vercel.app` (project api đầu tiên, 23/12/2026). Đổi project api thì sửa dòng này, mở PR, merge vào `main` (và Sync fork nếu deploy từ fork, xem §0).
2. <https://vercel.com/new> → Import lại cùng repo (hoặc cùng bản fork). **Project Name** `trekmate-web`, **Root Directory** `apps/web`, **Framework Preset**: Vite.
3. Biến môi trường (Production và Preview):

| Biến | Giá trị |
|---|---|
| `VITE_FIREBASE_CONFIG` | JSON **một dòng** từ bước 1.6, ví dụ `{"apiKey":"AIza…","authDomain":"trekmate-prod.firebaseapp.com","projectId":"trekmate-prod","appId":"1:…"}` |
| `VITE_GOOGLE_CLIENT_ID` | Tuỳ chọn, chỉ đặt cho Production. Client ID loại Web ở [Google Cloud → Clients](https://console.cloud.google.com/auth/clients) của project Firebase. **Trước khi đặt**, thêm `https://<domain web>/auth/google` vào **Authorised redirect URIs** của client đó. Có biến này thì nút Google chuyển thẳng sang trang Google; bỏ trống thì mở cửa sổ của Firebase |

Biến `VITE_*` nằm trong bundle trình duyệt: **không** đặt khoá Gemini, SMTP, service account ở project web.

4. **Deploy**. Nếu domain web khác `trekmate-web.vercel.app`, sửa `WEB_ORIGIN` ở project api cho khớp rồi Redeploy api.

### Bản đồ không cần khoá

Bản đồ và tìm vị trí dùng OpenStreetMap (DEC-15), chạy ngay sau khi deploy. Không đặt biến nào, không gắn thẻ thanh toán. Nếu trước đây đã đặt `PLACES_API_KEY` hoặc `VITE_MAPS_BROWSER_KEY` thì xoá được.

Kiểm: tạo lịch AI cho một chuyến ngắn, chữ "Đang tìm vị trí…" đổi dần thành link **Bản đồ**; mở **Lịch trình → Xem bản đồ** thấy các ghim đánh số và dòng © OpenStreetMap.

Nhóm phải giữ đúng [quy định Nominatim](https://operations.osmfoundation.org/policies/nominatim/) (1 lượt mỗi giây, lưu kết quả, ghi nguồn) và [quy định ảnh bản đồ](https://operations.osmfoundation.org/policies/tiles/). Đây là dịch vụ cộng đồng, không cam kết luôn hoạt động.

| Hiện tượng | Nguyên nhân thường gặp |
|---|---|
| Vài địa điểm "Chưa có vị trí" | OpenStreetMap chưa có nơi đó, hoặc tên AI ghi khác tên trên bản đồ. Sửa tên địa điểm trong lịch thì ứng dụng tìm lại |
| Mọi địa điểm đều "Chưa có vị trí" | Xem dòng `geocode` trong Logs của project api: `httpStatus` 403 hoặc 429 là bị từ chối, ứng dụng tự nghỉ 10 phút rồi tìm lại khi mở Lịch trình |
| "Bản đồ tạm thời không khả dụng" | Mạng chặn `tile.openstreetmap.org` hoặc máy chủ ảnh bản đồ đang lỗi |
| Hoạt động tự thêm bằng tay không có ghim | Đúng thiết kế: chỉ địa điểm trong lịch AI được tìm vị trí |

## 5. Test sau khi deploy

Dùng một email thật mà mình mở được hộp thư (không dùng `@example.test`). Làm trên điện thoại (390 px) và máy tính.

| # | Làm | Kết quả đúng | Story |
|---|---|---|---|
| 1 | Mở `https://<web>/` | Thẻ "API hoạt động · phiên bản 0.1.0" | US-SETUP-01 |
| 2 | Bấm **Bắt đầu ngay** → điền form → **Đăng ký** | Sang màn "Xác minh email", nút Gửi lại đếm ngược 60 giây | US-AUTH-02 |
| 3 | Mở hộp thư (xem cả Spam) | Email "TrekMate: mã xác minh …" có mã 6 số | US-AUTH-02 |
| 4 | Nhập sai một mã | "Mã không đúng. Bạn còn 4 lần thử." | US-AUTH-03 |
| 5 | Dán mã đúng vào ô đầu → **Xác thực** | Mã tự chia vào 6 ô, vào "Chuyến đi của tôi", thấy "Bạn chưa có chuyến nào" | US-AUTH-03 |
| 6 | **Đăng xuất** → đăng nhập với mật khẩu sai | "Email hoặc mật khẩu không đúng." | US-AUTH-01 |
| 7 | Đăng nhập đúng | Vào "Chuyến đi của tôi" | US-AUTH-01 |
| 8 | Đăng xuất, mở thẳng `https://<web>/app/trips` | Bị chuyển về Đăng nhập; đăng nhập xong quay lại `/app/trips` | US-AUTH-01 |
| 9 | Đăng ký email thứ hai, **không** xác minh; đăng nhập lại bằng email đó | Bị chuyển sang Xác minh email | US-AUTH-01-AC03 |
| 10 | Firebase Console → Authentication → chọn user ở bước 9 → **Disable account** → đăng nhập lại | Màn "Tài khoản đã bị khoá" | US-AUTH-01-AC04 |
| 11 | Firebase Console → Firestore | Có `users/{uid}` với `status: active` cho user đã xác minh; **không** thấy mã OTP gốc trong `otpCodes` | NFR-12 |

Áp dụng `firestore.rules` của cùng phiên bản trước khi thử dữ liệu nhóm và tài khoản nhận tiền. Chạy tiếp [các luồng MVP](./dev-setup.md#8-chạy-thử-mvp-theo-vai-trò) với hai tài khoản thử ở hai phiên trình duyệt. Kiểm tra email quản trị, Gemini, Places, bản đồ và nội dung VietQR. Dừng ở bước đọc QR, không chuyển tiền.

Ghi kết quả (ngày, người chạy, đạt hay không, ảnh chụp nếu lỗi) vào `05-development/test-cases.md` §3 và lỗi chưa sửa vào §4. Ghi URL web, api vào `06-release/README.md` mục "Bản phát hành" và đóng DEV-R1 trong `05-development/README.md`.

### Đặt Admin đầu tiên

Giao diện không cấp được quyền Admin. Người giữ service account làm ở gốc repo, sau khi tài khoản đó đã đăng ký và xác minh email:

```bash
FIREBASE_SERVICE_ACCOUNT="$(cat <đường dẫn file JSON>)" node scripts/set-admin.mjs <email>
```

Lệnh trên chỉ hiện project và tài khoản sẽ đổi. Đúng rồi thì chạy lại, thêm `--confirm` ở cuối. Sau đó đăng xuất và đăng nhập lại, đầu trang sẽ có mục **Quản trị**.

Trên Windows PowerShell, đặt biến trước rồi chạy lệnh:

```powershell
$env:FIREBASE_SERVICE_ACCOUNT = Get-Content -Raw <đường dẫn file JSON>
node scripts/set-admin.mjs <email>
Remove-Item Env:FIREBASE_SERVICE_ACCOUNT
```

Kiểm kỹ email trước khi thêm `--confirm`: chưa có lệnh gỡ quyền Admin, và API không cho khoá tài khoản Admin.

## 6. Lỗi hay gặp khi deploy

| Triệu chứng | Nguyên nhân | Cách sửa |
|---|---|---|
| `<api>/api/v1/health` báo 500 `FUNCTION_INVOCATION_FAILED` | (1) Code trước PR #12: Vercel chọn nhầm `src/app.ts` làm entry. (2) Thiếu hoặc sai biến môi trường: API dừng khởi động (US-SETUP-01-AC03) | Sync fork lên `main` mới rồi Redeploy. Vẫn lỗi thì mở **Logs** của project api, tìm dòng `Thiếu hoặc sai biến môi trường: …`, thêm hoặc sửa đúng các biến được nêu tên, **Redeploy** (biến mới chỉ có hiệu lực sau khi deploy lại) |
| Logs của api báo `ERR_REQUIRE_ESM … jose … jwks-rsa` | Runtime của Vercel không cho thư viện CommonJS `require()` module ESM; `jwks-rsa` (đi kèm `firebase-admin`) kéo bản `jose` chỉ có ESM | Đã giữ `jose` 5 cho `jwks-rsa` bằng `overrides` ở `package.json` gốc. Không xoá mục này khi nâng `firebase-admin`; TC-SETUP-01-15 kiểm |
| Web báo "Không kết nối được API" | `apps/web/vercel.json` trỏ sai domain api, fork chưa Sync, hoặc api chưa deploy xong | Kiểm `apps/web/vercel.json` trên `main`, mở thẳng `<api>/api/v1/health` |
| Đăng ký báo "Tài khoản đã tạo nhưng chưa gửi được…" | Sai `SMTP_USER` / `SMTP_PASS`, hoặc chưa bật xác minh 2 bước | Tạo lại App Password, sửa biến, Redeploy api; bấm **Gửi lại mã** sau đó |
| Đăng ký báo "Hệ thống đang gặp sự cố" | Service account sai project, hoặc chưa tạo Firestore | Xem **Logs** của project api; kiểm `FIREBASE_SERVICE_ACCOUNT` đúng `trekmate-prod` |
| Màn Xác minh báo "Bạn cần đăng nhập để xác minh" | `VITE_FIREBASE_CONFIG` thiếu hoặc sai | Sửa biến ở project web, Redeploy web (biến `VITE_*` chỉ có hiệu lực sau khi build lại) |
| Trang Google báo `redirect_uri_mismatch` | `https://<domain web>/auth/google` chưa có trong Authorised redirect URIs, hoặc vừa thêm và Google chưa áp dụng (5 phút tới vài giờ) | Thêm rồi chờ. Cần ngay thì xoá `VITE_GOOGLE_CLIENT_ID` và Redeploy để dùng lại cửa sổ của Firebase |
| Đăng nhập đúng mà báo sai | Chưa bật Email/Password trong Firebase Authentication | Bước 1.2 |
| Bấm Đăng ký không có gì xảy ra, Console trình duyệt báo `auth/invalid-api-key` | Dán thiếu hoặc sai `apiKey` | Chép lại `firebaseConfig` ở bước 1.6 |

[DOC: vercel.com/docs/monorepos, vercel.com/docs/frameworks/backend/express, 12/2026]. Phần cài monorepo trên Vercel (lệnh `installCommand`) đã chạy trên Vercel thật từ 24/12/2026.
