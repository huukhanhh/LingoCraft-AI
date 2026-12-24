> **Liên kết ngữ cảnh:** [Triển khai chi tiết](../05-development/deploy-vercel.md) · [Tiêu chí phát hành](../00-ai-harness/release-skill.md) · [QA](./test-report.md) · [UAT](./uat-result.md) · [Lỗi](./defect-log.md)

# Checklist triển khai TrekMate

**Từ viết tắt trong file:** QA (kiểm thử), UAT (nghiệm thu), CI (tích hợp liên tục), NFR (yêu cầu phi chức năng). Xem [thuật ngữ](../00-ai-harness/glossary.md).

**Chưa triển khai trong đợt này.** Ứng viên v1.0.0, mã ứng dụng [c0e7be7](https://github.com/huukhanhh/LingoCraft-AI/tree/c0e7be7). Chỉ người có quyền môi trường thực hiện và ghi giờ, URL cùng mã bản dựng. Chưa tạo thẻ phát hành. [CI của mã gốc](https://github.com/huukhanhh/LingoCraft-AI/actions/runs/51515715932) đã đạt. Nếu sửa cấu hình hay mã, chạy lại trên đúng commit mới.

## 1. Preview dành cho QA và UAT

- [ ] Tech Lead kiểm tra đúng repo, nhánh và commit, hai project Vercel có thư mục gốc [apps/api](../apps/api/vercel.json) và [apps/web](../apps/web/vercel.json). Đồng bộ fork nếu dùng.
- [ ] Tách Firebase thử `trekmate-dev`, bật Auth và Firestore, kiểm tra [Rules](../firestore.rules) cùng [index](../firestore.indexes.json), đợi index sẵn sàng. Gán tài khoản thử tối thiểu theo vai trò.
- [ ] Kiểm tra tên biến ở mục 2 cho Preview. Dùng hộp thư thử, dịch vụ và hạn mức riêng. Đặt `WEB_ORIGIN` đúng URL web và cho phép tên miền trong Firebase. Không dùng dữ liệu Production.
- [ ] Dựng API trước web. [Rewrite hiện tại](../apps/web/vercel.json) trỏ cố định đến `trekmate-eight.vercel.app`. Xác minh đích của `/api/*` trên Preview đúng API thử, tách cấu hình nếu cần. Dừng nếu chưa tách được. Ghi cả hai URL vào [sổ](./README.md).
- [ ] Kiểm tra trang chủ và `/api/v1/health` trực tiếp lẫn qua web. Đóng DEF-01 chỉ khi có bằng chứng. Chạy [QA](./test-report.md), [UAT](./uat-plan.md) và chụp ảnh theo mục 5.

## 2. Trước Production

- [ ] PO chốt US và DoD. Có báo cáo đúng phiên bản, mọi ca UAT Must đạt và quyết định PO. Không còn Critical/High mở, kiểm chứng các bản sửa và công bố lỗi còn lại trong [ghi chú](./release-notes.md).
- [ ] CI đạt cho commit thực phát hành. Ghi mã phiên bản ổn định hiện tại, deployment ID của web và API, cấu hình và phương án khôi phục theo từng project.
- [ ] Xác nhận Firebase `trekmate-prod` tại console trước khi áp dụng Rules và index. Người có quyền dùng `firebase deploy --only firestore --project trekmate-prod` khi đã xác nhận ID thực. Bật đăng nhập bằng email, kiểm tra chính sách mật khẩu và miền cho phép. Kiểm tra tương thích dữ liệu và sao lưu nếu cần.
- [ ] Người quản trị khởi tạo tài khoản đầu tiên bằng công cụ quản trị tin cậy, đặt claim `role: admin` và đối chiếu hồ sơ, buộc làm mới phiên. Không tự cấp quyền qua giao diện.
- [ ] API có `WEB_ORIGIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. Kiểm tra `GEMINI_API_KEY`, `GEMINI_MODEL`, `PLACES_API_KEY` để dùng lịch tự động. Rà `AI_DAILY_LIMIT` và `LOG_LEVEL`. Dùng khóa riêng, hạn mức và cảnh báo chi tiêu 80%.
- [ ] Web có `VITE_FIREBASE_CONFIG` và `VITE_MAPS_BROWSER_KEY` giới hạn miền và API. Không đưa khóa máy chủ vào biến `VITE_*`. Không có biến Emulator ở cả hai dự án. Kiểm tra lại rewrite và CORS cho URL Production.

## 3. Phát hành và kiểm tra nhanh trong 15 phút

- [ ] Người có quyền triển khai đúng mã lên Production theo thứ tự API rồi web, dựng lại với biến Production. Ghi nhận giờ bắt đầu, URL và mã triển khai.
- [ ] Phút 0–3. Kiểm trang chủ, tải lại đường dẫn sâu, `GET /api/v1/health` trả HTTP 200 và `status=ok` trực tiếp lẫn qua web. Theo dõi nhật ký lỗi 500.
- [ ] Phút 3–7. Tạo tài khoản thử được phép, nhận OTP và đăng nhập. Địa chỉ `@example.test` chỉ dùng với hộp thư giả lập hoặc tài khoản tạo sẵn. Gửi thật cần hộp thư QA nhận được thư.
- [ ] Phút 7–11. Mở chuyến, tạo lịch và cập nhật việc ở hai cửa sổ. Kiểm tra tài khoản thử ngoài chuyến bị từ chối, tài khoản bị khóa không tiếp tục dùng API. Hoàn nguyên tài khoản sau khi thử.
- [ ] Phút 11–15. Chạy `node scripts/check-bundle-secrets.mjs apps/web/dist` trên bundle Production trong môi trường bảo mật đã cấp biến so khớp. Ghi kết quả NFR-07/08, kiểm cảnh báo và giám sát trang chủ cùng API mỗi 5 phút. Xóa dữ liệu thử theo quy trình.
- [ ] Sau khi đạt, gắn thẻ phiên bản đã chốt vào đúng commit, cập nhật kết quả và thông báo phát hành theo quyền của nhóm.

## 4. Quay lui và kết quả

Khi health lỗi, đăng nhập bị gián đoạn, sai quyền hoặc có nguy cơ mất dữ liệu, Tech Lead dừng phát hành. Dùng Instant Rollback trên Vercel để phục hồi cặp bản ổn định tương thích, web rồi API. Lần phát hành đầu chưa có bản ổn định thì ngừng truy cập và khôi phục cấu hình đã lưu. Vercel không tự trả Firestore, Rules, index hay khóa về trạng thái cũ. Người phụ trách Firebase kiểm tra riêng các thay đổi đó. Chạy lại bước 3, báo PO, ghi sự cố và mã DEF. Không ghi giá trị bí mật.

| Môi trường | URL web và API | Commit, deployment ID | Bắt đầu, kết thúc và múi giờ | Vai trò | Kết quả, sự cố, bản quay lui |
|---|---|---|---|---|---|
| Preview | | | | | |
| Production | | | | | |

## 5. Cập nhật ảnh

Dùng [script Playwright](../scripts/screenshots.mjs) trên bản cùng commit với tài khoản demo sạch. Cần Chromium, Node và `playwright-core`. Trên Linux có thể cài thư viện vào thư mục tạm, chỉ định trình duyệt hiện có rồi chạy từ gốc repo.

```bash
tools_dir="$(mktemp -d)"
npm install --prefix "$tools_dir" playwright-core
NODE_PATH="$tools_dir/node_modules" CHROMIUM_PATH=/usr/bin/chromium \
  node scripts/screenshots.mjs "$WEB_ORIGIN" "$tools_dir/images"
```

Đặt `WEB_ORIGIN` thành địa chỉ gốc của bản cần chụp. Thêm `--public` để chỉ chụp biểu mẫu đăng ký trống không cần màn hình. Ở chế độ có giao diện, tự điều hướng trong cửa sổ mới rồi gõ `CHUP` tại terminal cho mỗi màn và kích thước, Enter để bỏ qua. Dùng thư mục đầu ra mới. Trước khi đưa ảnh vào [screenshots](./screenshots/), xem lại thủ công để loại thông tin liên hệ, liên kết mời, mã QR và thông tin tài chính riêng tư.
