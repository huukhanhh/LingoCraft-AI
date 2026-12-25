---
topic: Decision Log
status: ACTIVE
sources: [03-requirements/open-decisions.md, README.md]
updated: 15/12/2026
---

> **Liên kết ngữ cảnh:** [Open Decisions GĐ3](../03-requirements/open-decisions.md) | [Requirements Contract](./requirements-contract.md) | [Glossary](./glossary.md) | [README](../README.md)

# Nhật ký quyết định (Decision Log)

**Từ viết tắt trong file:** DEC-nn (mã quyết định), PO (Product Owner), MVP (Minimum Viable Product), FE / BE (Frontend / Backend), US (User Story), T1–T6 (tuần 1–6 của đề cương). Nghĩa đầy đủ ở [glossary.md](./glossary.md).

Nơi ghi mọi quyết định đã chốt của PO và nhóm. AI phải đọc file này trước khi sinh tài liệu hoặc code; quyết định ở đây thắng nội dung cũ trong các file khác. Câu hỏi còn mở vẫn nằm ở [open-decisions.md](../03-requirements/open-decisions.md); khi PO trả lời, chuyển câu trả lời sang đây.

## Cách ghi

- Mỗi quyết định một dòng, mã `DEC-nn` tăng dần, không dùng lại mã.
- Ghi người quyết định theo vai trò (PO, Tech Lead, cả nhóm), không ghi tên.
- Đổi quyết định cũ: thêm dòng mới, ghi "thay DEC-nn" ở cột Ghi chú; không xoá dòng cũ.

## Quyết định đã chốt

| ID | Ngày | Quyết định | Phương án bị loại | Người chốt | Ảnh hưởng | Ghi chú |
|---|---|---|---|---|---|---|
| DEC-01 | 15/12/2026 | Tên sản phẩm duy nhất là **TrekMate**. Tên repo LingoCraft-AI giữ nguyên | SmartTrip, TripMate | PO | Mọi file; xử lý R-2 | |
| DEC-02 | 15/12/2026 | Phạm vi MVP chuẩn là **3 Scope** trong README (Tài khoản & phân quyền; Lịch trình & công việc; Ngân sách & chi phí) | Phạm vi M1–M7 của repo thử nghiệm cá nhân | PO | PRD, backlog | |
| DEC-03 | 15/12/2026 | Cắt backlog code còn khoảng **55 điểm** cho T3–T4: giữ lõi Scope 1 và Scope 2. US-PLAN-03 (bản đồ tối ưu tuyến), US-BUDGET-04/05 (quyết toán, VietQR), US-ADMIN-01 chuyển thành "làm nếu kịp" ở T5 | Giữ 25 story Must, 95 điểm, 4 sprint | PO | `product-backlog.md` cần cập nhật | Đề cương chỉ có T3, T4 để code |
| DEC-04 | 15/12/2026 | Backend **Node.js + Express**, deploy Vercel Functions, truy cập Firestore và Auth qua Firebase Admin SDK | Firebase Cloud Functions | PO | Kiến trúc, API | ADR chi tiết ở `04-architecture/` |
| DEC-05 | 15/12/2026 | Frontend **React + Vite + TypeScript + Tailwind CSS** | React + Tailwind dùng JavaScript | PO | Cấu trúc code FE | |
| DEC-06 | 15/12/2026 | Tài liệu ghi "Gemini API (dòng Flash)"; tên model cụ thể chỉ chốt trong AI contract và đặt ở biến môi trường `GEMINI_MODEL` | Ghim "Gemini 1.5 Flash" (Google đã ngừng model này) | PO | README, 01-discovery, skill.md; xử lý R-3 | |
| DEC-07 | 15/12/2026 | Code đặt **cùng repo** này: `apps/web` (FE), `apps/api` (BE) | Repo code riêng | PO | Cấu trúc repo T3 | |
| DEC-08 | 15/12/2026 | `00-ai-harness/` là nguồn chuẩn của mọi skill. `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md` chỉ trỏ về đây | Mỗi công cụ AI một bộ hướng dẫn riêng | PO | Cách nhóm dùng AI | |
| DEC-09 | 15/12/2026 | Mọi thao tác ghi dữ liệu đi qua API Express; client chỉ đọc Firestore cho phần realtime (ADR-03) | Client ghi thẳng Firestore qua Security Rules | PO | `04-architecture/*`, Rules | |
| DEC-10 | 15/12/2026 | OTP tự làm (mã 6 số băm trong Firestore), gửi email qua SMTP Gmail bằng mật khẩu ứng dụng cho MVP; đổi dịch vụ qua biến môi trường `SMTP_*` (ADR-04) | Link xác minh có sẵn của Firebase; dịch vụ gửi mail trả phí | PO | US-AUTH-02, US-AUTH-03, US-ADMIN-01 | |
| DEC-11 | 15/12/2026 | Chấp nhận rủi ro R-A1: tài khoản vừa bị khoá còn đọc realtime tới khi ID token cũ hết hạn; FE đăng xuất ngay khi API trả `account-locked` | Kiểm thêm trạng thái trong mọi listener | PO | `software-architecture.md` §5 | |
| DEC-12 | 15/12/2026 | Chuyến không tồn tại trả 403 `not-trip-member` giống hệt người ngoài chuyến, để không dò được tripId nào có thật | Trả 404 `not-found` | PO | `api-spec.md` §2, `apps/api/src/middleware/trip-access.ts` | PR #4 |
| DEC-13 | 24/12/2026 | Nút ở màn đăng ký (AUTH-02) chỉ ghi "Đăng ký"; nhóm màn AUTH dùng ảnh chụp thật, form một cột trên mobile, chia đôi với ảnh từ 1024 px | Nút "Đăng ký và nhận mã"; form trơn không ảnh như prototype | PO | `apps/web/src/pages/auth/`, `apps/web/src/components/AuthLayout.tsx` | Chữ nút trong prototype đã đổi theo; bố cục có ảnh thì chưa (DEV-R3) |
| DEC-14 | 25/12/2026 | Tối ưu giao diện sau khi đăng nhập: trên điện thoại, 5 mục của chuyến nằm ở thanh dưới đáy (Tổng quan, Lịch trình, Công việc, Thành viên, Ngân sách); lịch trình dạng dòng thời gian, từ 1024 px có bản đồ và chi phí ước tính của ngày ở cột phải; Sửa, Xoá, đổi thứ tự nằm trong nút ⋯ của thẻ; trang chủ và danh sách chuyến dùng ảnh chụp thật | Bốn mục ở thanh dưới đáy theo `ui-ux-skill.md` §2 (Bản đồ mở từ Lịch trình); hàng nút trên từng thẻ | PO giao tối ưu, Developer chọn phương án | `apps/web/src/`, `06-release/user-guide.md` | Nâng DEC-13 ra toàn app |
| DEC-15 | 25/12/2026 | Bản đồ và tìm vị trí địa điểm dùng **OpenStreetMap** thay Google Maps Platform: Leaflet hiện bản đồ, Nominatim tìm vị trí. Không cần khoá, không cần thẻ thanh toán. Lịch AI trả về ngay, vị trí được tìm dần khoảng 1 địa điểm mỗi giây | Gắn thẻ thanh toán để dùng Google Places và Maps; bỏ bản đồ | PO | `04-architecture/*` (ADR-08), `apps/web/src/pages/trip/`, `apps/api/src/services/geocoder.ts` | Phải theo [quy định Nominatim](https://operations.osmfoundation.org/policies/nominatim/) và [quy định ảnh bản đồ](https://operations.osmfoundation.org/policies/tiles/). Nơi nào tài liệu 01–03 ghi Google Maps, Places thì hiểu theo quyết định này |
| DEC-16 | 25/12/2026 | Màn tạo lịch AI có danh sách **Lịch đã tạo** của chuyến: xem lại và áp dụng không tốn lượt, kể cả lịch đã từng áp dụng. Hết lượt thì danh sách mở sẵn dưới lời báo | Chỉ dựa vào dùng lại kết quả 24 giờ: phải nhập đúng yêu cầu cũ mới thấy lại lịch | PO | `apps/web/src/pages/trip/PastPlans.tsx`, `api-spec.md` 12b, US-PLAN-01 | Hiện 10 lịch gần nhất [PROP], chỉ lịch còn khớp điểm đến, số ngày, số người |
| DEC-17 | 25/12/2026 | Làm tiếp nhóm "Sau MVP" mức Should, bắt đầu từ link chỉ để xem (FR-34). Ai có link đều xem được tên chuyến, điểm đến, ngày đi và lịch trình, không cần đăng nhập. Không trả thành viên, công việc, chi phí. Mỗi chuyến một link, Organizer tạo và tắt, không tự hết hạn [PROP] | Cho xem cả chuyến; bắt đăng nhập mới xem được | PO chốt làm tiếp; phạm vi dữ liệu là đề xuất | `apps/api/src/services/trips.ts`, `apps/web/src/pages/trip/SharedPage.tsx`, `04-architecture/*` | Khác link mời: người xem không thành thành viên |
| DEC-18 | 25/12/2026 | Thêm đăng nhập bằng Google (FR-33) cạnh email và mật khẩu. Google đã xác minh email nên không cần OTP. Cùng email thì vào cùng tài khoản. Tài khoản chưa kích hoạt mà chủ email vào bằng Google: xoá tài khoản đó và tạo tài khoản mới, vì không biết ai đã tạo nó | Bắt OTP cả với Google; tạo tài khoản riêng cho mỗi cách đăng nhập | PO chốt bật Google; cách xử lý tài khoản dở dang là đề xuất | `apps/api/src/services/auth/google.ts`, `apps/api/src/lib/deps.ts`, `apps/web/src/components/GoogleButton.tsx` | Tài khoản xác minh OTP trước DEC-18 được đánh dấu `emailVerified` ở lần gọi `GET /me` kế tiếp, để Firebase giữ mật khẩu khi nối với Google |
| DEC-19 | 25/12/2026 | Tìm địa điểm theo loại quanh điểm đến (FR-35) dùng danh sách lọc sẵn từ dữ liệu mở Overture Maps, đóng gói cùng API: 79 khu vực, bốn loại (tham quan, ăn uống, cà phê, lưu trú). Không có bộ lọc chi phí vì không nguồn miễn phí nào có mức giá | Hỏi Nominatim theo loại (quy định cấm tải địa điểm theo khu vực); máy chủ Overpass công cộng (báo quá tải khi thử); Google Places (đòi thẻ) | PO chốt làm tiếp nhóm Should; nguồn dữ liệu và danh sách khu vực là đề xuất | `scripts/build-places.py`, `apps/api/data/places.json`, `apps/api/src/services/places.ts`, `apps/web/src/pages/trip/PlacesPage.tsx` | Dữ liệu bản 2026-12-16.0, giấy phép CDLA-Permissive-2.0, Apache-2.0, CC0; chạy lại script khi cần bản mới |
| DEC-20 | 25/12/2026 | In hoặc lưu PDF lịch trình (F-S2-08) dùng trang in riêng (`/app/trips/:tripId/print`), `window.print()` và CSS `@media print` khổ A4; mọi thành viên chuyến đều thấy link "In hoặc lưu PDF" trên trang Lịch trình | Thêm thư viện tạo PDF phía client hoặc server | PO, Developer | `apps/web/src/pages/trip/PrintPage.tsx`, `apps/web/src/pages/trip/ItineraryPage.tsx`, `apps/web/src/app/routes.tsx`, `apps/web/src/styles/index.css` | Không tăng kích thước bundle; bản in ẩn thanh điều hướng, nút bấm và không cắt đôi hoạt động giữa hai trang |
| DEC-21 | 25/12/2026 | Bình luận trong chuyến (F-S2-07) đặt cuối trang Tổng quan, lưu ở `trips/{tripId}/comments/{commentId}` với `authorId`, `text` (1–500 ký tự), `createdAt`. Web đọc/ghi hoàn toàn qua API (50 bình luận mới nhất, tải lại khi mở trang hoặc sau khi gửi/xoá), không sửa `firestore.rules`. Link chỉ để xem (`/share/...`) không trả bình luận | Đọc trực tiếp realtime bằng Firestore listener (phải sửa `firestore.rules`); trả kèm bình luận ở link chia sẻ | PO, Developer | `packages/shared/src/comment.ts`, `apps/api/src/routes/comments.ts`, `apps/api/src/services/comments.ts`, `apps/web/src/pages/trip/Comments.tsx`, `04-architecture/*` | Người viết xoá được bình luận của mình, Người tổ chức xoá được mọi bình luận |
| DEC-22 | 25/12/2026 | Dùng lại lịch AI giữa các chuyến (F-S2-04): lịch tạo thành công thành lịch mẫu cho chuyến khác cùng điểm đến và số ngày, người dùng tự chọn mở, không gọi Gemini, không tốn lượt. Lịch có ghi chú, có ngân sách, hoặc điểm đến không đúng tên một khu vực thì không lưu. Giữ 90 ngày, hiện 6 mẫu mới nhất [PROP] | Tự trả lịch mẫu thay cho Gemini khi người dùng bấm Tạo gợi ý; nhóm soạn sẵn lịch mẫu | PO chốt làm; điều kiện lưu và thời hạn là đề xuất | `apps/api/src/services/plan-samples.ts`, `apps/web/src/pages/trip/SamplePlans.tsx`, `04-architecture/*` | DEC-20, DEC-21 dành cho in lịch trình và bình luận |
| DEC-24 | 25/12/2026 | Thành viên tự rời chuyến hoặc Người tổ chức mời thành viên khác ra qua `DELETE /trips/:tripId/members/:uid` (trả 204) trong một transaction: bỏ `uid` khỏi `memberIds`, xoá `members/{uid}` và `payees/{uid}`, chuyển công việc đang giao thành chưa giao (`assigneeId = null`), đánh dấu `settlements/latest` thành `stale` nếu có. Chặn Organizer tự rời (dùng Xoá chuyến) và chặn người còn tên trong khoản chi (`payerId`/`sharerIds`) với thông báo "Còn khoản chi chung, hãy xử lý trước". Khi mời ra, thu hồi các link mời đang chờ để không vào lại bằng link cũ (link mới vẫn mời lại được). Bình luận cũ giữ nguyên với tên "Thành viên" | Xoá kèm khoản chi hoặc bình luận của người rời; cho rời bất chấp khoản chi chung | PO, Developer | `apps/api/src/services/trip-members.ts`, `apps/api/src/routes/trips.ts`, `apps/web/src/pages/trip/MembersPage.tsx`, `04-architecture/*` | DEC-23 dành cho xoá chuyến |

## Đã xử lý từ open-decisions

| Mục | Xử lý | Ngày |
|---|---|---|
| R-2 Tên "SmartTrip Web", link sai tên file | Đổi thành TrekMate, sửa link theo tên file thật | 15/12/2026 |
| R-3 Ghim tên model Gemini 1.5 Flash | Theo DEC-06 | 15/12/2026 |
