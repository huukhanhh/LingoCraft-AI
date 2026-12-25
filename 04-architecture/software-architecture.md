---
topic: Software Architecture
status: DRAFT
sources: [00-ai-harness/decision-log.md, 03-requirements/prd.md, 03-requirements/user-stories/us-01-auth-and-profile.md, 03-requirements/user-stories/us-02-ai-itinerary-generator.md, 03-requirements/user-stories/us-04-group-task-checklist.md, 04-architecture/db-schema.md, 04-architecture/api-spec.md, 04-architecture/ai-contract.md]
updated: 25/12/2026
---

> **Liên kết ngữ cảnh:** [Architecture Skill](../00-ai-harness/architecture-skill.md) | [Module Solution](../00-ai-harness/architecture-solution.md) | [DB Schema](./db-schema.md) | [API Spec](./api-spec.md) | [AI Contract](./ai-contract.md) | [Decision Log](../00-ai-harness/decision-log.md) | [PRD](../03-requirements/prd.md)

# Kiến trúc giải pháp — TrekMate MVP

**Từ viết tắt trong file:** C4 (mô hình sơ đồ 4 mức: Context, Container, Component, Code), SPA (Single Page Application), FE / BE, API, SDK, ADR (Architecture Decision Record), CI (Continuous Integration), NFR, OTP, SMTP (giao thức gửi email). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- **Ba khối tự viết:** SPA React (`apps/web`), API Express (`apps/api`), gói kiểu dùng chung (`packages/shared`). Cả hai app deploy lên **Vercel**; Express chạy thành một Vercel Function [DEC: DEC-04].
- **Firebase** lo đăng nhập (Auth) và dữ liệu (Firestore). **Mọi thao tác ghi đi qua API**; client chỉ đọc Firestore cho phần cần realtime (checklist, lịch trình, khoản chi).
- **Dịch vụ ngoài gọi từ API:** Gemini (sinh lịch), Nominatim của OpenStreetMap (tìm vị trí địa điểm), SMTP (email OTP, thông báo khoá). Client chỉ tải ảnh bản đồ OpenStreetMap để vẽ, không cần khoá [DEC: DEC-15]. Danh sách ở màn Tìm địa điểm là file `apps/api/data/places.json` lọc sẵn từ Overture Maps, không gọi ra ngoài [DEC: DEC-19].
- Khoá tài khoản có hiệu lực tức thì ở API (`checkRevoked`) và chậm nhất khi ID token hết hạn ở listener Firestore (xem §5, rủi ro R-A1).

## 1. Bối cảnh hệ thống (C4 mức 1)

```mermaid
flowchart LR
    U["Nguoi dung (Traveler)<br/>P1 sinh vien, P2 nguoi di lam"] -->|Trinh duyet mobile, desktop| TM["TrekMate"]
    AD["System Admin"] -->|Trinh duyet| TM
    TM -->|Sinh lich trinh| GEM["Google Gemini API"]
    TM -->|Tim dia diem, ve ban do| MAP["OpenStreetMap"]
    TM -->|Dang nhap, du lieu| FB["Firebase (Auth, Firestore)"]
    TM -->|Gui OTP, thong bao| MAIL["Dich vu email (SMTP)"]
    U -->|Quet VietQR| BANK["App ngan hang cua nguoi dung"]
```

TrekMate không nối với ngân hàng: VietQR chỉ là thông tin chuyển khoản, người dùng tự quét bằng app ngân hàng (BR-07).

## 2. Container (C4 mức 2)

```mermaid
flowchart TB
    subgraph Browser["Trinh duyet"]
        WEB["SPA React + Vite + TS<br/>apps/web"]
    end
    subgraph Vercel["Vercel"]
        STATIC["CDN tinh: ban build SPA"]
        API["Express API (Vercel Function)<br/>apps/api"]
    end
    subgraph Firebase["Firebase"]
        AUTH["Firebase Authentication"]
        FS["Cloud Firestore"]
    end
    WEB -->|Tai trang| STATIC
    WEB -->|Dang nhap SDK| AUTH
    WEB -->|REST /api/v1 + ID token| API
    WEB -->|Doc realtime (onSnapshot), Rules| FS
    WEB -->|Anh ban do (Leaflet)| MAPS["OpenStreetMap tiles"]
    API -->|Admin SDK: verify token, claim, revoke| AUTH
    API -->|Admin SDK: doc, ghi| FS
    API -->|GEMINI_API_KEY| GEM["Gemini API"]
    API -->|1 luot moi giay| PLACES["Nominatim (OpenStreetMap)"]
    API -->|SMTP| MAIL["Email"]
```

| Container | Công nghệ | Trách nhiệm |
|---|---|---|
| SPA | React, Vite, TypeScript, Tailwind CSS, React Router, Firebase JS SDK | Giao diện theo `02-design-system/`, đăng nhập, gọi API, lắng nghe realtime |
| API | Node.js, Express, TypeScript, Zod, Firebase Admin SDK, `@google/genai`, Nodemailer | Kiểm quyền, kiểm BR, ghi dữ liệu, gọi dịch vụ ngoài, giới hạn lượt, log |
| Shared | TypeScript, Zod | Kiểu và schema trong `db-schema.md`, mã lỗi trong `api-spec.md` §5 |
| Firestore | Cloud Firestore | Dữ liệu theo `db-schema.md`; Rules chỉ cho đọc |
| Auth | Firebase Authentication (email + mật khẩu, Google) | Phiên đăng nhập, custom claim `status`, `role` |

## 3. Ranh giới FE ↔ BE

| Việc | Ở đâu | Lý do |
|---|---|---|
| Đăng nhập, đăng xuất, giữ phiên | FE (Firebase Auth SDK) | Không cần BE; SDK tự làm mới token |
| Đăng ký, OTP, kích hoạt tài khoản Google | API | Cần đặt claim, gửi email, lưu OTP băm |
| Mọi thao tác ghi (chuyến, lịch, task, chi, ngân sách, lời mời) | API | Kiểm BR và quyền một chỗ; Rules chặn ghi từ client |
| Đọc tổng quan, danh sách chuyến, lời mời | API | Cần ghép nhiều collection, ẩn dữ liệu không thuộc quyền |
| Đọc checklist, lịch trình, khoản chi | FE đọc Firestore | Realtime ≤ 5 giây (NFR-09) mà không cần WebSocket ở API |
| Sinh lịch AI, tìm vị trí địa điểm | API | Khoá Gemini; giới hạn lượt; giữ nhịp 1 lượt mỗi giây chung cho mọi người dùng (NFR-06, NFR-07) |
| Vẽ bản đồ, marker | FE (Leaflet, ảnh OpenStreetMap) | Không cần khoá; luôn hiện nguồn © OpenStreetMap |
| Tính tổng đã chi, tỷ lệ, màu cảnh báo | FE | Từ dữ liệu realtime; quy tắc BR-02 đặt ở `packages/shared` để FE và test dùng chung |
| Tính quyết toán | API | Kết quả lưu lại và đánh dấu `stale` (BR-05, BR-06) |
| Chuỗi VietQR | FE | Dữ liệu công khai trong chuyến, không cần secret [PROP] |

## 4. Luồng chính

### 4.1 Đăng ký và xác minh OTP (US-AUTH-02, US-AUTH-03)

```mermaid
sequenceDiagram
    participant FE as SPA
    participant API as Express API
    participant AU as Firebase Auth
    participant FS as Firestore
    participant M as Email
    FE->>API: POST /auth/register
    API->>AU: createUser + claim status=pending
    API->>FS: users/{uid}, otpCodes/{uid} (ma bam)
    API->>M: Gui OTP
    FE->>AU: signInWithEmailAndPassword
    FE->>API: POST /auth/otp/verify (ID token)
    API->>FS: Kiem ma, han, so lan
    API->>AU: claim status=active
    FE->>AU: getIdToken(true)
    FE->>FE: Vao USER-01
```

### 4.2 Sinh và áp dụng lịch AI (US-PLAN-01)

Xem sơ đồ và bảng lỗi ở [ai-contract.md](./ai-contract.md). Điểm kiến trúc: yêu cầu AI chạy đồng bộ trong một request ≤ 30 giây; kết quả lưu ở `aiRequests.preview`, Áp dụng là request thứ hai nên bấm lặp không ghi hai lần.

### 4.3 Khoá tài khoản (US-ADMIN-01, US-SETUP-02)

```mermaid
sequenceDiagram
    participant AD as Admin (SPA)
    participant API as Express API
    participant AU as Firebase Auth
    participant FS as Firestore
    participant U as SPA nguoi bi khoa
    AD->>API: POST /admin/users/:uid/lock {reason}
    API->>AU: disabled=true, claim status=locked, revokeRefreshTokens
    API->>FS: users.status=locked, adminAuditLogs
    API-->>AD: 200
    U->>API: Bat ky request nao
    API->>AU: verifyIdToken(checkRevoked)
    API-->>U: 401/403 account-locked
    U->>U: Dang xuat, AUTH-05
```

### 4.4 Checklist realtime (US-COLLAB-03, US-COLLAB-04)

```mermaid
sequenceDiagram
    participant A as SPA thanh vien A
    participant API as Express API
    participant FS as Firestore
    participant B as SPA thanh vien B
    B->>FS: onSnapshot trips/{id}/tasks
    A->>API: PATCH /trips/:id/tasks/:taskId {status}
    API->>API: Kiem quyen (A-1), BR-09
    API->>FS: Ghi task
    FS-->>B: Thay doi (<= 5 giay, NFR-09)
```

## 5. Bảo mật

- **Xác thực:** mọi endpoint trừ `/health`, `/auth/register` cần ID token; API gọi `verifyIdToken(token, true)` để phát hiện token bị thu hồi hoặc user bị vô hiệu.
- **Phân quyền:** custom claim `role`, `status` chỉ API đặt (BR-12); quyền trong chuyến kiểm bằng `memberIds` và `organizerId` đọc từ Firestore, không tin client gửi.
- **Rules:** từ chối ghi mọi collection; cho đọc khi token có `status == 'active'` và uid thuộc `memberIds` ([db-schema.md](./db-schema.md) §5).
- **Secret:** `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT`, `SMTP_*` chỉ ở biến môi trường của project API trên Vercel.
- **Dữ liệu cá nhân:** OTP lưu băm; log không chứa mật khẩu, OTP, token, nội dung prompt (NFR-12).
- **Rủi ro R-A1:** listener Firestore ở FE vẫn đọc được tới khi ID token cũ hết hạn (thời hạn token do Firebase đặt, tra khi chạy) sau khi bị khoá. Giảm thiểu: FE gọi `GET /me` khi mở app và mỗi lần API trả `account-locked` thì đăng xuất ngay. Đã chấp nhận cho MVP [DEC: DEC-11].

## 6. Đáp ứng NFR

| NFR | Cơ chế | Nơi kiểm |
|---|---|---|
| NFR-01 AI < 30 giây | Timeout 27 giây cho Gemini, huỷ khi quá; tìm vị trí chạy sau ở yêu cầu riêng | Log `durationMs`, test T4 ai-contract |
| NFR-02 Uptime ≥ 99,5% | Vercel; `GET /health` cho dịch vụ giám sát gọi mỗi 5 phút | Báo cáo giám sát T5 |
| NFR-03 Toạ độ thật | Toạ độ chỉ từ OpenStreetMap, `verified` do server gán | Test T1, T2 ai-contract |
| NFR-04 Dự toán ≤ 10% | Không thuộc kiến trúc; đo ở T5 | — |
| NFR-05 CSAT | Không thuộc kiến trúc; khảo sát UAT | — |
| NFR-06 Chi phí | Giới hạn 5 lượt / ngày, cache 24 giờ, lưu kết quả tìm vị trí, bản đồ miễn phí, log token | `aiUsage`, log |
| NFR-07 Secret ở server | Ranh giới §3, biến môi trường §7 | Rà bundle FE trong CI (tìm chuỗi khoá) |
| NFR-08 Khoá có hiệu lực ngay | `checkRevoked`, `disabled`, claim | Test Supertest với token cũ |
| NFR-09 Realtime ≤ 5 giây | Firestore listener | Test hai trình duyệt (Playwright) |
| NFR-10 360px, zoom 200% | Tailwind mobile-first theo design tokens | Test UI ở T4 |
| NFR-11 WCAG AA | Token màu đã kiểm tương phản, component có ARIA | Kiểm tra bằng công cụ ở T5 |
| NFR-12 Log | Logger có `requestId`, lọc trường nhạy cảm | Rà log mẫu |

## 7. Deploy và môi trường

```mermaid
flowchart LR
    GH["GitHub: PR vao main"] --> CI["GitHub Actions: lint, typecheck, test (Emulator)"]
    CI --> PV["Vercel Preview (moi PR)"]
    GH -->|merge main| PROD["Vercel Production"]
    PROD --> W["Project web: apps/web"]
    PROD --> A["Project api: apps/api"]
    W -->|rewrite /api/* | A
```

- Hai project Vercel trỏ cùng repo, Root Directory lần lượt `apps/web` và `apps/api`. Project web rewrite `/api/*` sang project api để FE gọi cùng domain, tránh CORS [PROP].
- Express được Vercel nhận diện khi có `src/index.ts` export app mặc định; chạy thành một Vercel Function, `express.static()` không dùng được [DOC: web – vercel.com/docs/frameworks/backend/express, 12/2026]. Giới hạn thời gian chạy của function tra khi cấu hình và phải ≥ 30 giây cho NFR-01 [TBD].
- API chạy ở Singapore (`sin1`, đặt trong `apps/api/vercel.json`), cùng vùng với Firestore `asia-southeast1`. Không đặt thì Vercel dùng Washington (`iad1`), mỗi lần đọc dữ liệu phải đi vòng qua Mỹ [DOC: vercel.com/docs/functions/configuring-functions/region, 12/2026].
- Hai Firebase project: `trekmate-dev` (Emulator và Preview) và `trekmate-prod` [PROP].

| Biến môi trường | Ở đâu | Dùng cho |
|---|---|---|
| `VITE_FIREBASE_CONFIG` | web | Firebase JS SDK (không phải secret) |
| `VITE_GOOGLE_CLIENT_ID` | web | Chuyển thẳng sang trang Google (công khai, tuỳ chọn) |
| `FIREBASE_SERVICE_ACCOUNT` | api | Admin SDK; bắt buộc ở production (JSON một dòng) |
| `FIREBASE_PROJECT_ID`, `FIREBASE_AUTH_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST` | api | Chạy với Emulator ở máy và CI; production cấm biến Emulator (US-SETUP-02) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | api | ai-contract §2 |
| `NOMINATIM_URL` | api | Tuỳ chọn, mặc định `https://nominatim.openstreetmap.org`; đổi khi dùng máy chủ Nominatim khác |
| `SMTP_HOST`, `SMTP_PORT` (mặc định 465), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | api | OTP, thông báo khoá. Production bắt buộc (trừ `SMTP_PORT`); máy mình bỏ trống thì mã OTP in ra terminal |
| `WEB_ORIGIN` | api | CORS |
| `AI_DAILY_LIMIT` | api | Mặc định 5 (A-14) |

## 8. Cấu trúc repo code

```text
apps/
  web/                       SPA React + Vite
    src/
      app/                   router, provider, layout
      pages/                 mỗi Screen ID một thư mục (auth/, user/, trip/, budget/, admin/, sys/)
      components/            component theo component-library-v2
      lib/                   firebase.ts, api-client.ts, realtime hooks
  api/                       Express
    src/
      index.ts               export app (Vercel nhận diện)
      routes/                auth, me, trips, ai-plans, items, invites, tasks, budget, expenses, admin
      middleware/            auth, account-status, trip-access, validate, error-handler
      services/              gemini, geocoder, plans, items, trips, mail, otp, budget, admin
      lib/                   firebase-admin.ts, logger.ts
    test/                    Supertest + Emulator, fixtures/ai/
    seed/                    dữ liệu seed
packages/
  shared/                    types, zod schemas, error codes, budget rules (BR-01, BR-02, BR-05)
firestore.rules
firestore.indexes.json
firebase.json                cấu hình Emulator
package.json                 npm workspaces
```

## 9. ADR

| ID | Quyết định | Phương án loại | Hệ quả | Nguồn |
|---|---|---|---|---|
| ADR-01 | BE là Express trên Vercel Function | Firebase Cloud Functions | Giữ kiến trúc nhóm đã trình bày; test bằng Supertest; phụ thuộc giới hạn thời gian function của Vercel | [DEC: DEC-04] |
| ADR-02 | FE React + Vite + TypeScript | React + JavaScript | Kiểu dùng chung với BE qua `packages/shared` | [DEC: DEC-05] |
| ADR-03 | Mọi ghi qua API, client chỉ đọc Firestore | Client ghi thẳng qua Rules | Quy tắc nghiệp vụ ở một chỗ; Rules đơn giản; mỗi thao tác ghi thêm một lượt mạng | [DEC: DEC-09] |
| ADR-04 | OTP tự làm: mã 6 số băm trong Firestore, gửi qua SMTP (Nodemailer) | Link xác minh email có sẵn của Firebase | Đúng yêu cầu "OTP" của Scope 1; nhóm tự lo hạn, số lần thử, chống spam; SMTP Gmail cho MVP | [DEC: DEC-10], A-2 |
| ADR-05 | Model Gemini qua biến môi trường | Ghim tên model trong code | Đổi model không cần sửa code | [DEC: DEC-06] |
| ADR-06 | Monorepo npm workspaces trong repo này | Repo code riêng | Một PR chứa cả code, test, tài liệu | [DEC: DEC-07] |
| ADR-07 | Toạ độ chỉ từ dịch vụ bản đồ, không từ AI | Tin toạ độ AI trả | Đúng Luật 1 và NFR-03; phải tìm vị trí sau khi có lịch | [DEC: skill.md Luật 1] |
| ADR-08 | OpenStreetMap: Leaflet cho bản đồ, Nominatim công cộng để tìm vị trí | Google Places và Maps (đòi thẻ thanh toán); bỏ bản đồ | Không tốn tiền, không cần khoá. Đổi lại: 1 địa điểm mỗi giây chung cho mọi người dùng, không có cam kết uptime, một số địa điểm nhỏ không có trên bản đồ. Phải theo [quy định Nominatim](https://operations.osmfoundation.org/policies/nominatim/) và [quy định ảnh bản đồ](https://operations.osmfoundation.org/policies/tiles/). Đông người dùng thì chuyển sang máy chủ Nominatim riêng hoặc dịch vụ trả phí | [DEC: DEC-15] |

## Giả định

- Gmail SMTP có giới hạn số email gửi mỗi ngày; đủ cho MVP và UAT `[TBD: tra hạn mức khi cấu hình]` (DEC-10).
- Firebase gói Spark có đủ cho Admin SDK, Auth, Firestore ở quy mô MVP `[TBD: tra hạn mức khi tạo project]`.

## Báo lại cho giai đoạn trước

| ID | File | Vấn đề | Đề xuất |
|---|---|---|---|
| ARCH-R1 | `03-requirements/product-backlog.md` | US-SETUP-01 ghi "deploy Vercel" nhưng chưa nói hai project | Ghi chú ở story khi làm |
| ARCH-R2 | `00-ai-harness/glossary.md` | Dòng GĐ ghi "GĐ4 Architecture" khác cách chia 5 giai đoạn hiện tại | Đã sửa cùng PR này |

## Bàn giao

- **GĐ4 (Vibe Code):** dựng cấu trúc §8, cấu hình §7, middleware theo `api-spec.md` §2; story đầu tiên US-SETUP-01 chứng minh deploy chạy được.
- **GĐ5:** số liệu NFR theo cột "Nơi kiểm" ở §6.

## Ghi chú triển khai [PROP]

Bản đồ dùng Leaflet và ảnh OpenStreetMap trên trình duyệt. Chỉ hoạt động có `placeId` và toạ độ đã xác minh mới có ghim. Ước tính chiều dài tuyến mở theo đường chim bay bằng công thức Haversine. Thử đảo đoạn theo 2-opt và giữ nguyên điểm đầu cùng vị trí của hoạt động thiếu toạ độ. Chỉ ghi thứ tự qua API khi người tổ chức chọn Áp dụng. Chưa tính đường bộ hay thời gian di chuyển.

Web lắng nghe thay đổi chuyến, thành viên, lịch và công việc qua Firestore. Nếu các luồng chưa có ảnh chụp dữ liệu từ máy chủ, giao diện đọc lại chuyến qua API mỗi ba giây khi có mạng. Dừng lắng nghe và dừng bộ hẹn giờ khi chuyển chuyến.
