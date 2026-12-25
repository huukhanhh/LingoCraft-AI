> **Liên kết ngữ cảnh:** [Hướng dẫn deploy](../05-development/deploy-vercel.md) | [Release Skill §5](../00-ai-harness/release-skill.md) | [Báo cáo kiểm thử](./test-report.md) | [Kết quả UAT](./uat-result.md) | [Kiến trúc §7](../04-architecture/software-architecture.md) | [Glossary](../00-ai-harness/glossary.md)

# Deploy Checklist TrekMate v1.0.0

**Từ viết tắt trong file:** CI (Continuous Integration), UAT (User Acceptance Testing), OTP (One-Time Password), NFR (Non-functional Requirement), PO (Product Owner), SMTP (giao thức gửi email). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

**Chưa phát hành v1.0.0.** Web và API đang chạy bản thử trên Production. Người có quyền thực hiện rồi tự đánh dấu; cột "Đã biết" chỉ ghi bằng chứng có sẵn tới 24/12/2026.

## Phiên bản

| Mục | Giá trị |
|---|---|
| Phiên bản | v1.0.0 (chưa gắn tag) |
| Commit phát hành | [TBD: Tech Lead chốt sau UAT] |
| Người thực hiện | Tech Lead |
| Ngày | [TBD] |

## Trước deploy

| Xong | Việc | Đã biết |
|---|---|---|
| ☐ | Đạt [tiêu chí phát hành](../00-ai-harness/release-skill.md) §5, có test report và UAT | Chưa đủ, xem [test-report.md](./test-report.md) §8 |
| ☐ | CI xanh trên commit phát hành | `main` đang xanh |
| ☐ | Firebase `trekmate-prod`: bật đăng nhập email và mật khẩu, Google; thêm domain web vào Authorised domains | Email và mật khẩu đã chạy. Google và domain đã bật ngày 25/12/2026, chưa đăng nhập thử trên web thật |
| ☐ | Đăng `firestore.rules`; đăng `firestore.indexes.json` và chờ index sẵn sàng | Rules của commit f118282 đã đăng, file không đổi từ đó. `firestore.indexes.json` rỗng, không có index nào phải chờ |
| ☐ | API đủ biến bắt buộc: `WEB_ORIGIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT`, `SMTP_*`, `MAIL_FROM` | Đủ, API khởi động được |
| ☐ | API có `GEMINI_API_KEY`, `GEMINI_MODEL` riêng cho Production, có giới hạn chi tiêu và cảnh báo 80% | Hai biến Gemini đã chạy được, tạo được lịch |
| ☐ | Bản đồ: có dòng © OpenStreetMap, log `geocode` không có 403, 429 | Không cần khoá (DEC-15). Đạt trên ea8e825: 10 lượt tìm đều trả 200 |
| ☐ | Không có biến Emulator trên hai project | Đã xem trên Vercel ngày 25/12/2026: không có trên cả hai project |
| ☐ | Tài khoản Admin đầu tiên có claim `role: admin`, đặt bằng script | Đạt 25/12/2026: Admin vào được trang Quản trị. Cách đặt ở [deploy-vercel.md](../05-development/deploy-vercel.md) §5 |

## Deploy

| Xong | Việc |
|---|---|
| ☐ | Bấm **Sync fork** ở repo đang nối với Vercel, kiểm tra đúng commit phát hành |
| ☐ | Deploy project API trước, chờ xong rồi tới project web |
| ☐ | Thêm hoặc đổi biến môi trường xong thì **Redeploy** để biến có hiệu lực |
| ☐ | Gắn tag `v1.0.0` vào commit phát hành: `git tag v1.0.0 <commit>` rồi `git push origin v1.0.0` |

## Sau deploy (trong 15 phút)

| Xong | Việc | Đã biết với bản 884bfd8 |
|---|---|---|
| ☐ | [`/api/v1/health`](https://trekmate-eight.vercel.app/api/v1/health) trả `ok` | Đã trả `ok` |
| ☐ | Đăng ký bằng hộp thư thử, nhận OTP, đăng nhập | Chưa thử lại; chạy được ở bản trước PR #16 |
| ☐ | Tạo chuyến, mở lịch trình; tài khoản ngoài chuyến mở link chuyến bị chặn | Tài khoản ngoài chuyến bị chặn (403), 25/12/2026 |
| ☐ | Tạo một lịch AI, mở bản đồ | Lịch AI đã chạy ở bản 91b3c97; bản đồ đã chạy ở bản ea8e825 |
| ☐ | Khoá một tài khoản thử: phiên cũ bị từ chối, có email báo | Email báo khoá, mở khoá đã nhận trên web thật, 25/12/2026. Phiên cũ bị từ chối mới đạt trên Emulator, xem ở UAT-14 |
| ☐ | Chạy `node scripts/check-bundle-secrets.mjs apps/web/dist` trên bản build Production | CI đã chạy với bản build của CI |
| ☐ | Bật giám sát trang chủ và `/health` mỗi 5 phút (NFR-02) | Chưa cài |
| ☐ | Xoá dữ liệu thử | |

Email `@example.test` không nhận được thư, nên bước OTP trên web thật cần một hộp thư thử của nhóm. Không ghi địa chỉ đó vào tài liệu.

## Rollback

- **Khi nào:** `/health` lỗi, không đăng nhập được, sai quyền hoặc có nguy cơ mất dữ liệu.
- **Ai quyết:** Tech Lead, báo PO ngay sau đó.
- **Cách làm:** trên Vercel, mở từng project → **Deployments** → chọn bản ổn định trước → **Instant Rollback**; web trước, API sau. Rồi chạy lại phần "Sau deploy".
- **Không tự quay lại:** dữ liệu Firestore, Rules, index và khoá. Người giữ Firebase kiểm tra riêng.
- Ghi sự cố vào [Defect Log](./defect-log.md).

## Kết quả

| Môi trường | URL web, API | Commit | Giờ hoàn tất | Sự cố |
|---|---|---|---|---|
| Production v1.0.0 | | | | |

## Chụp lại ảnh hướng dẫn

Chạy [`scripts/screenshots.mjs`](../scripts/screenshots.mjs) khi giao diện đổi; cách chạy ghi ở đầu file. Script tự tạo dữ liệu minh hoạ trên Firebase Emulator, không dùng tài khoản thật.
