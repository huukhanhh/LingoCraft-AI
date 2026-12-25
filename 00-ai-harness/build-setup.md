> **Liên kết ngữ cảnh:** [Build Skill](./build-skill.md) | [Conventions](./build-conventions.md) | [Kiến trúc §7–§8](../04-architecture/software-architecture.md) | [Dev Setup](../05-development/dev-setup.md) | [Glossary](./glossary.md)

# Module: Setup (môi trường, repo, CI, deploy)

**Từ viết tắt trong file:** CI, PR, FE / BE, API, SDK, SPA (Single Page Application), ESM (ECMAScript Modules), DEC-nn. Nghĩa đầy đủ ở [glossary.md](./glossary.md).

Module dựng và giữ nền chạy được cho mọi story: cấu trúc monorepo, công cụ, biến môi trường, Firebase Emulator, CI, deploy Vercel. Khung đã dựng ở PR GĐ4 đầu tiên (US-SETUP-01); các story sau chỉ **thêm**, không dựng lại.

## Mục tiêu

Một thành viên mới clone repo, làm theo `05-development/dev-setup.md`, chạy được web + API + test trong 15 phút mà không hỏi ai.

## Cấu trúc đã chốt (DEC-07, kiến trúc §8)

| Đường dẫn | Là gì | Ghi chú |
|---|---|---|
| `package.json` | npm workspaces gốc, script `lint`, `typecheck`, `test`, `build`, `format` | `postinstall` build `packages/shared` |
| `packages/shared` | Kiểu, Zod schema, mã lỗi, quy tắc nghiệp vụ dùng chung | Build ra `dist/` (ESM + `.d.ts`); web và api import `@trekmate/shared` |
| `apps/api` | Express 5 + TypeScript | `src/index.ts` phải import trực tiếp từ `express` (import kiểu `Express` là đủ) và export app mặc định. Giữ `createApp({ env })` ở `src/create-app.ts` để Vercel không chọn nhầm `src/app.ts`. Chạy trên máy qua `src/dev.ts` |
| `apps/web` | React + Vite + TypeScript + Tailwind CSS v4 | Token ở `src/styles/index.css` (`@theme`); dev proxy `/api` → `localhost:3001` |
| `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `.firebaserc` | Firebase Rules, index, Emulator | Project `demo-trekmate` để Emulator không đụng project thật |
| `scripts/check-bundle-secrets.mjs` | Kiểm bundle FE không có secret server (US-SETUP-01-AC02) | Chạy trong CI sau build |
| `.github/workflows/ci.yml` | CI: lint → format → typecheck → test → build → kiểm secret | Chạy mỗi PR và mỗi push vào `main` |
| `tsconfig.base.json`, `eslint.config.js`, `.prettierrc.json`, `.editorconfig`, `.nvmrc` | Cấu hình chung | Node 22 |

## Phiên bản

Phiên bản thư viện ghi trong `package.json` và khoá bằng `package-lock.json`. Khi thêm hoặc nâng thư viện:

1. **Tra phiên bản hiện hành** bằng `npm view <gói> version` và peer dependency bằng `npm view <gói> peerDependencies`. Không lấy số phiên bản từ trí nhớ của AI.
2. Kiểm tương thích chéo. Ví dụ đã gặp: `typescript-eslint` yêu cầu `typescript` < 6.1, nên repo ghim `typescript ~6.0.3` dù đã có bản mới hơn.
3. Một PR riêng cho việc nâng thư viện, không trộn với story.

## Biến môi trường

| Quy tắc | Vì sao |
|---|---|
| Biến của API khai báo trong `apps/api/src/config/env.ts` (Zod) **và** `apps/api/.env.example` trong cùng PR | Thiếu biến thì server dừng, báo tên biến, không in giá trị (US-SETUP-01-AC03) |
| Biến của web phải có tiền tố `VITE_` và chỉ chứa giá trị công khai | Mọi `VITE_*` nằm trong bundle trình duyệt |
| `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT`, `SMTP_*` chỉ ở API | Kiến trúc §7; thêm tên mới vào danh sách `SERVER_ONLY` của `scripts/check-bundle-secrets.mjs` |
| File `.env`, `.env.local` không commit (`.gitignore`) | Secret thật chỉ ở máy và trong Vercel Environment Variables |

Bảng biến đầy đủ: `04-architecture/software-architecture.md` §7. Biến mới không có ở đó thì cập nhật bảng trong cùng PR (module `build-docs`).

## Firebase Emulator

- Test cần Firebase thật nằm ở `apps/api/test/emulator/`, chạy bằng `npm run test:emulator` (gọi `firebase emulators:exec` qua `npx`, cần Java 21+); `npm test` không cần Emulator `[DOC: web – firebase.google.com/docs/emulator-suite, 12/2026]`.
- Khi chạy API với Emulator đặt `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`; Admin SDK tự nối, không cần service account.
- Test Rules dùng `@firebase/rules-unit-testing` cho mỗi dòng ma trận quyền ở `db-schema.md` §5 (`test/emulator/rules.emulator.test.ts`). Sửa `firestore.rules` thì thêm TC ở file này.
- Phụ thuộc ngoài của API (Firebase, sau này Gemini, SMTP) đi qua `AppDeps` trong `src/lib/deps.ts`; test nhanh dùng bản giả ở `test/fakes.ts`, test Emulator dùng bản thật.

## Deploy (Vercel, kiến trúc §6)

| Project Vercel | Root Directory | Ghi chú |
|---|---|---|
| web | `apps/web` | Framework Vite; `apps/web/vercel.json` rewrite `/api/*` sang project api và mọi đường dẫn khác về `index.html` |
| api | `apps/api` | Vercel nhận diện Express từ `src/index.ts` export app mặc định `[DOC: web – vercel.com/docs/frameworks/backend/express, 12/2026]` |

- Cả hai project dùng cài đặt monorepo của Vercel (cài từ gốc repo để có `@trekmate/shared`). Kiểm ở lần deploy đầu `[TBD: xác nhận khi Tech Lead tạo project]`.
- Sau khi có URL project api, Tech Lead sửa `destination` của `/api/:path*` trong `apps/web/vercel.json` cho khớp (hiện `https://trekmate-eight.vercel.app`). Các bước deploy: `05-development/deploy-vercel.md`.
- Biến môi trường nhập trong Vercel Project Settings, tách Preview và Production.
- Chỉ người có quyền trên Vercel của nhóm mới deploy production. Agent không tự deploy.

## Kiểm tra trước khi báo xong

- [ ] `npm ci` từ repo sạch chạy được.
- [ ] `npm run lint && npm run typecheck && npm test && npm run build` xanh.
- [ ] `npm run dev:api` và `npm run dev:web` chạy; trang chủ hiện "API hoạt động".
- [ ] `05-development/dev-setup.md` khớp các bước thật.
