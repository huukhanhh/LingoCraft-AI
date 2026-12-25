> **Liên kết ngữ cảnh:** [Báo cáo kiểm thử](./test-report.md) | [Test Cases](../05-development/test-cases.md) | [PRD](../03-requirements/prd.md) | [Module QA](../00-ai-harness/release-qa.md) | [Release Notes](./release-notes.md) | [Glossary](../00-ai-harness/glossary.md)

# Defect Log TrekMate

**Từ viết tắt trong file:** DEF (Defect), AC (Acceptance Criteria), NFR (Non-functional Requirement), PR (Pull Request), TC (Test Case), PO (Product Owner), UAT (User Acceptance Testing). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- 39 lỗi gồm 1 Critical, 4 High, 18 Medium và 16 Low. 37 lỗi `Verified`, 2 lỗi `Fixed` (DEF-36, DEF-39), không còn lỗi `Open`. Lỗi mới mở từ DEF-40.
- DEF-01…27 do Tester tìm khi đối chiếu AC. DEF-28 tìm thấy khi rà mã, DEF-29…31 đã sửa trước đợt đối chiếu; cả bốn ghi lần đầu ở [PR #14](https://github.com/huukhanhh/LingoCraft-AI/pull/14).
- Chưa có lỗi từ người dùng vì chưa chạy UAT.

Bảng DEF-01…28 chuyển từ `05-development/test-cases.md` §4. Bản đầu của file này ở PR #14 dùng mã riêng; mã đó đổi như sau để không trùng: DEF-01 → DEF-29, DEF-02 → DEF-30, DEF-03 → DEF-31, DEF-04 → DEF-28.

## 1. Danh sách

Mã TC tra ở [test-cases.md](../05-development/test-cases.md) §2.

| ID | Tiêu đề | Truy về | Mức độ | Trạng thái | PR sửa | TC kiểm lại | Người phát hiện |
|---|---|---|---|---|---|---|---|
| DEF-01 | Mất mạng rồi mở trang chưa tải thì trắng cả web | US-SYSTEM-01-AC03 | High | Verified | [#17](https://github.com/huukhanhh/LingoCraft-AI/pull/17) | TC-SYS-01-03 | Tester |
| DEF-02 | Banner mất mạng khuất khi đã cuộn xuống | US-SYSTEM-01-AC03 | Medium | Verified | [#17](https://github.com/huukhanhh/LingoCraft-AI/pull/17) | TC-SYS-01-05 | Tester |
| DEF-03 | Ngân sách tải lỗi nhưng Quyết toán báo chưa có khoản chi | US-TRIP-03-AC03 | Medium | Verified | [#17](https://github.com/huukhanhh/LingoCraft-AI/pull/17) | TC-TRIP-03-07 | Tester |
| DEF-04 | Mất phản hồi khi tạo chuyến, phần sửa sau đó bị mất | US-TRIP-02-AC04, AC05 | Medium | Verified | [#17](https://github.com/huukhanhh/LingoCraft-AI/pull/17) | TC-TRIP-02-07 | Tester |
| DEF-05 | Số người sai chỉ báo bằng bong bóng trình duyệt, lỗi cũ không tự xoá | US-TRIP-02-AC03 | Medium | Verified | [#17](https://github.com/huukhanhh/LingoCraft-AI/pull/17) | TC-TRIP-02-05, -06 | Tester |
| DEF-06 | API trả lỗi tạo chuyến bằng tiếng Anh | US-TRIP-02-AC03 | Low | Verified | [#17](https://github.com/huukhanhh/LingoCraft-AI/pull/17) | TC-TRIP-02-09 | Tester |
| DEF-07 | Mở thẳng AUTH-05 báo nhầm đã bị khoá | US-AUTH-05-AC01 | Low | Verified | [#16](https://github.com/huukhanhh/LingoCraft-AI/pull/16) | TC-AUTH-05-04 | Tester |
| DEF-08 | Chuyến chưa có hoạt động vẫn ghi số ngày lịch trình | US-TRIP-03-AC01, AC02 | Low | Verified | [#17](https://github.com/huukhanhh/LingoCraft-AI/pull/17) | TC-TRIP-03-05 | Tester |
| DEF-09 | Cảnh báo trùng giờ so với ngày đang xem, không phải ngày sẽ lưu | US-PLAN-02-AC05 | Medium | Verified | [#18](https://github.com/huukhanhh/LingoCraft-AI/pull/18) | TC-PLAN-02-11 | Tester |
| DEF-10 | Trùng giờ bỏ qua khoảng thời gian chồng nhau | US-PLAN-02-AC05 | Medium | Verified | [#18](https://github.com/huukhanhh/LingoCraft-AI/pull/18) | TC-PLAN-02-10 | Tester |
| DEF-11 | Chỉ một việc giữ được nhãn "Chưa lưu" | US-COLLAB-03-AC03 | Medium | Verified | [#18](https://github.com/huukhanhh/LingoCraft-AI/pull/18) | TC-COLLAB-03-08 | Tester |
| DEF-12 | Yêu cầu AI thứ hai nhận nhầm kết quả của yêu cầu đang chạy | US-PLAN-01, US-SETUP-03 | Medium | Verified | [#18](https://github.com/huukhanhh/LingoCraft-AI/pull/18) | TC-PLAN-01-10 | Tester |
| DEF-13 | Hạn công việc hiện dạng yyyy-mm-dd | US-COLLAB-04-AC01 | Low | Verified | [#18](https://github.com/huukhanhh/LingoCraft-AI/pull/18) | TC-COLLAB-03-08 | Tester |
| DEF-14 | Lời mời đã thu hồi không có đường về | US-COLLAB-01-AC05 | Low | Verified | [#18](https://github.com/huukhanhh/LingoCraft-AI/pull/18) | TC-COLLAB-01-09 | Tester |
| DEF-15 | Chữ "Hết hạn" trên link mời dễ đọc nhầm | US-COLLAB-01-AC01 | Low | Verified | [#18](https://github.com/huukhanhh/LingoCraft-AI/pull/18) | TC-COLLAB-01-10 | Tester |
| DEF-16 | Mất phản hồi khi thêm khoản chi, số tiền sửa sau đó bị bỏ | US-BUDGET-03-AC01, AC07 | Medium | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-BUDGET-03-05, -06 | Tester |
| DEF-17 | Form ngân sách, hồ sơ chỉ báo lỗi bằng bong bóng tiếng Anh | US-BUDGET-01-AC04, 03-AC02, 05; US-AUTH-06-AC02 | Medium | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-BUDGET-01-05, 03-07, 05-05, TC-AUTH-06-06 | Tester |
| DEF-18 | Số điện thoại sai hiện nguyên biểu thức kiểm tra | US-AUTH-06 | Medium | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-AUTH-06-06 | Tester |
| DEF-19 | Khoá Google Maps bị từ chối mà không có thông báo | US-PLAN-03-AC03 | Medium | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-PLAN-03-07 | Tester |
| DEF-20 | Áp dụng tuyến làm giờ bị ngược mà không nhắc | US-PLAN-03-AC06 | Medium | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-PLAN-03-05 | Tester |
| DEF-21 | Thanh tiến độ xanh cả khi vượt hạn mức | US-BUDGET-02-AC03…05 | Low | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-BUDGET-02-06 | Tester |
| DEF-22 | Ảnh đại diện không vuông bị méo | US-AUTH-06-AC01 | Low | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | Chromium | Tester |
| DEF-23 | VietQR ghi số tiền không định dạng, thiếu link quay về | US-BUDGET-05-AC01, AC03, AC04 | Low | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-BUDGET-05-06, -07 | Tester |
| DEF-24 | Ngày chi dạng yyyy-mm-dd; tab không sáng ở màn con | US-BUDGET-03 | Low | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-BUDGET-03-08, TC-SYS-01-06 | Tester |
| DEF-25 | Màn hạn mức thiếu số tiền mỗi người và nút Huỷ | US-BUDGET-01 (A-9, BUD-01) | Low | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-BUDGET-01-05 | Tester |
| DEF-26 | Tuyến đã ngắn nhất vẫn cho Áp dụng | US-PLAN-03-AC05, AC07 | Low | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-PLAN-03-06 | Tester |
| DEF-27 | Nhật ký chỉ có mã tài khoản; tìm tên phân biệt hoa thường | US-ADMIN-01, 02 | Low | Verified | [#19](https://github.com/huukhanhh/LingoCraft-AI/pull/19) | TC-ADMIN-02-04, TC-ADMIN-01/02 | Tester |
| DEF-28 | Lần gọi Places lỗi hoặc quá giờ không có log riêng (NFR-12) | NFR-12, US-SETUP-03-AC01 | Medium | Verified | [#21](https://github.com/huukhanhh/LingoCraft-AI/pull/21) | TC-PLAN-01-11, -12 | Rà mã (PR #14) |
| DEF-29 | API trả lỗi 500 trên Vercel, không dùng được | US-SETUP-01-AC01 | Critical | Verified | [#12](https://github.com/huukhanhh/LingoCraft-AI/pull/12), [#15](https://github.com/huukhanhh/LingoCraft-AI/pull/15) | TC-SETUP-01-13, -14, -15, -10 | Developer |
| DEF-30 | Thiếu biến môi trường nhưng API vẫn khởi động | US-SETUP-01-AC03 | High | Verified | [#12](https://github.com/huukhanhh/LingoCraft-AI/pull/12) | TC-SETUP-01-11, -12 | Developer (review PR) |
| DEF-31 | Mở lại lịch AI đã áp dụng bị tính thêm lượt | US-SETUP-03-AC03 | Medium | Verified | [#13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) | TC-PLAN-01 T6 | Developer |
| DEF-32 | Chưa có khoá Places thì không tạo được lịch AI | US-PLAN-01 | High | Verified | [#23](https://github.com/huukhanhh/LingoCraft-AI/pull/23) | TC-PLAN-01-13, -17 | Tester |
| DEF-33 | Gemini thật trả lời quá 20 giây, không tạo được lịch 3 ngày | US-PLAN-01, NFR-01 | High | Verified | [#25](https://github.com/huukhanhh/LingoCraft-AI/pull/25) | TC-PLAN-01-18, -19, -20 | Tester |
| DEF-34 | Lịch AI có ngày chỉ 1–2 hoạt động, lặp địa điểm, sai tên | US-PLAN-01-AC01 | Medium | Verified | [#26](https://github.com/huukhanhh/LingoCraft-AI/pull/26) | TC-PLAN-01-21, -22, -23 | Tester |
| DEF-35 | Sửa ngày chuyến xong, tiêu đề còn hiện ngày cũ gần 2 giây | US-TRIP-02 | Low | Verified | [#27](https://github.com/huukhanhh/LingoCraft-AI/pull/27) | TC-TRIP-02-11, TC-TRIP-03-08 | Tester |
| DEF-36 | Bị khoá khi đang đăng nhập, tải lại trang thì về Đăng nhập mà không nói lý do | US-AUTH-05, US-ADMIN-01 | Low | Fixed | [87fc28a](https://github.com/huukhanhh/LingoCraft-AI/commit/87fc28a14b7ca42a99b1b99793e38bc21884ed61) | TC-AUTH-05-10…16, 20 | Tester |
| DEF-37 | Đăng nhập xong vào lại trang mở từ trước, không vào Chuyến đi của tôi | US-AUTH-01-AC01, FR-33 | Medium | Verified | [#43](https://github.com/huukhanhh/LingoCraft-AI/pull/43) | TC-AUTH-01-09, -19, TC-AUTH-05-01 | PO |
| DEF-38 | Đăng nhập Google chậm, hiện tên miền Firebase, có lúc kẹt ở tab trắng | FR-33 | Medium | Verified | [#50](https://github.com/huukhanhh/LingoCraft-AI/pull/50), [#51](https://github.com/huukhanhh/LingoCraft-AI/pull/51) | TC-AUTH-08-16…18 | PO |
| DEF-39 | Mở web chỉ thấy khung xám khi Firebase khôi phục phiên chậm | US-AUTH-05 | Low | Fixed | [24bb54a](https://github.com/huukhanhh/LingoCraft-AI/commit/24bb54ac0d56c5c15e7aede738836d5618b2d57b) | TC-AUTH-05-17…18 | PO |

## 2. Tái hiện, mong đợi

Mọi lỗi tái hiện bằng tài khoản `@example.test` hoặc dữ liệu giả lập. Môi trường chung: Chromium, web và API chạy cục bộ với Firebase Emulator; AI, địa điểm, bản đồ là bản giả.

### Đợt 1: commit 97f1e39, 390 px

| ID | Thực tế | Bước tái hiện | Mong đợi |
|---|---|---|---|
| DEF-01 | Mất mạng rồi mở tab chưa tải thì cả trang trắng, có mạng lại vẫn trắng | Mở tổng quan chuyến → tắt mạng → bấm Ngân sách. `#root` rỗng, console `Failed to fetch dynamically imported module` | Còn banner mất mạng, có nút Thử lại. Nguyên nhân: `routes.tsx` dùng `lazy()` nhưng không có ErrorBoundary. Theo suy luận từ code, tab mở sẵn từ trước một lần deploy cũng dễ gặp lỗi này khi file chunk cũ không còn |
| DEF-02 | Banner mất mạng nằm đầu trang, cuộn xuống thì không thấy | Trang chuyến ở 390 px, cuộn cuối trang → tắt mạng. Banner ở toạ độ -490 px | Banner luôn trong khung nhìn |
| DEF-03 | Ngân sách tải lỗi nhưng trang Quyết toán ghi "Chưa có khoản chi để tính" | Trả `budget: null` cho `GET /trips/:id` → mở `/settlement` | Báo lỗi và nút tải lại như trang Ngân sách, Khoản chi |
| DEF-04 | Server đã tạo chuyến nhưng mất phản hồi; người dùng sửa tên rồi gửi lại thì nhận chuyến với tên cũ, phần sửa mất không báo | Chặn phản hồi POST `/trips` lần đầu, đổi tên, bấm lại → tiêu đề vẫn tên cũ | Không mất phần sửa âm thầm (đổi khoá idempotency khi nội dung đổi sẽ tạo hai chuyến, nên cần chọn cách xử lý) |
| DEF-05 | Số người 0, 21, 2.5 chỉ báo bằng bong bóng của trình duyệt, theo ngôn ngữ trình duyệt. Lỗi ngày về của lần gửi trước vẫn nằm lại dù đã sửa đúng | Form tạo chuyến: gửi với ngày sai → sửa ngày → nhập 21 → bấm Tạo | Lỗi tiếng Việt dưới ô Số người, lỗi cũ được xoá |
| DEF-06 | API trả lỗi tiếng Anh: "Too small: expected number to be >=1", "Invalid input: expected int…", "Invalid ISO date" | POST `/trips` với `travelerCount` 0 hoặc 2.5, `startDate` rỗng | Thông báo tiếng Việt trong schema |
| DEF-07 | Mở thẳng `/auth/account-status` thì báo "Tài khoản đã bị khoá" dù không bị khoá | Mở URL không có `reason` | Chỉ báo khoá khi có lý do; lưu ý `LoginPage` và `RequireActive` đang chuyển tới đây không kèm `reason` |
| DEF-08 | Chuyến chưa có hoạt động vẫn ghi "Lịch trình 4 ngày" | Tạo chuyến mới, mở tổng quan | Nêu rõ chưa có lịch trình |

### Đợt 2: commit 2a89575, 360, 390 và 1280 px

| ID | Thực tế | Bước tái hiện | Mong đợi |
|---|---|---|---|
| DEF-09 | Cảnh báo trùng giờ so với ngày đang xem, không phải ngày chọn trong ô "Ngày thứ" | Đang xem Ngày 2, thêm hoạt động, chọn Ngày thứ 1, giờ 08:00 trong khi Ngày 1 đã có việc 08:00: không cảnh báo. Giờ 07:00 chỉ trùng Ngày 2: lại cảnh báo | So với đúng ngày sẽ lưu |
| DEF-10 | Chỉ cảnh báo khi giờ bắt đầu giống hệt, bỏ qua khoảng thời gian chồng nhau | Có việc 09:00 dài 120 phút, thêm việc 10:00: không cảnh báo | Cảnh báo khi hai khoảng giờ chồng nhau (AC ghi "trùng giờ"; nếu nhóm chỉ muốn giờ bắt đầu thì ghi rõ vào AC) |
| DEF-11 | Chỉ nhớ một nhãn "Chưa lưu" | Mất mạng, đổi trạng thái việc 1 rồi việc 2: việc 1 mất nhãn dù chưa lưu | Mỗi việc chưa lưu đều giữ nhãn |
| DEF-12 | Yêu cầu AI thứ hai trong lúc yêu cầu đầu đang chạy nhận kết quả của yêu cầu đầu dù đầu vào khác, không báo gì | Cùng người, cùng chuyến: gửi A (ẩm thực, thư thả), 0,5 giây sau gửi B (phượt, dày đặc). B nhận 202 với `requestId` của A | Chỉ dùng lại khi `inputHash` giống nhau; khác thì báo đang có yêu cầu chạy. Không được trừ thêm lượt |
| DEF-13 | Hạn công việc hiện dạng 2026-12-27, các màn khác dùng 27/12/2026 | Tạo việc có hạn | dd/mm/yyyy |
| DEF-14 | Lời mời đã thu hồi hoặc sai chỉ có nút Thử lại, bấm bao nhiêu cũng vậy | Mở link đã thu hồi | Có đường về "Chuyến đi của tôi" |
| DEF-15 | Link mời ghi "Hết hạn 14:54:10 31/12/2026", dễ đọc nhầm là đã hết hạn | Tạo link mời | Ví dụ "Hiệu lực đến 14:54, 31/12/2026" |

### Đợt 3: commit 1aa8ec0, 360 px, thêm một màn ở 1280 px

| ID | Bước tái hiện và thực tế | Mong đợi |
|---|---|---|
| DEF-16 | Thêm khoản chi 1.200.000 ₫, máy chủ đã lưu nhưng phản hồi bị mất, màn báo lỗi mạng. Sửa số thành 1.300.000 rồi Lưu: form đóng như thành công nhưng danh sách vẫn là 1.200.000 ₫. Do `Idempotency-Key` giữ nguyên khi nội dung đã đổi | Đổi nội dung thì không được bỏ im lặng: dùng key mới sau khi tải lại danh sách, hoặc API báo lỗi khi cùng key khác nội dung. Vẫn không được tạo hai khoản khi bấm lại cùng nội dung |
| DEF-17 | Hạn mức 0, tiền 0 / âm / 1,5, số tài khoản sai, tên trống: chỉ có bong bóng tiếng Anh của trình duyệt, trong trang không có lỗi | Lỗi tiếng Việt dưới trường |
| DEF-18 | Số điện thoại "abc": hiện nguyên văn `Invalid string: must match pattern /^[+0-9 ()-]{0,22}$/` | Thông báo tiếng Việt dễ hiểu |
| DEF-19 | Google Maps tải được script nhưng từ chối khoá (sai domain, chưa bật billing): Google gọi `window.gm_authFailure`, web không khai báo hàm này nên không có thông báo | Hiện "Bản đồ tạm thời không khả dụng" và danh sách. Mất mạng hoàn toàn thì đã đúng |
| DEF-20 | Áp dụng tuyến cho ngày có giờ sẵn: lịch thành 08:00, 11:00, 14:00, 09:30 mà không cảnh báo | [hỏi PO] Đề xuất: giữ hành vi, thêm dòng "Giờ của các hoạt động không đổi, hãy kiểm tra lại" khi xem trước nếu giờ bị ngược |
| DEF-21 | Thanh tiến độ luôn xanh lá, kể cả khi chữ báo đỏ "Vượt 300.000 ₫" | Màu thanh theo mức: xanh, vàng, đỏ |
| DEF-22 | Ảnh không vuông hiện thành hình bầu dục cao 198 px ở màn hồ sơ | Tròn 96 × 96, cắt vừa khung như ở danh sách thành viên |
| DEF-23 | Màn VietQR ghi "400000" thay vì "400.000 ₫". Khi người nhận chưa có ngân hàng hoặc quyết toán cũ thì màn không có link quay về | Hiện "400.000 ₫" (nút sao chép vẫn chép 400000); luôn có "← Quyết toán" |
| DEF-24 | Ngày chi hiện `2026-12-24`; tab "Ngân sách" không sáng ở màn khoản chi, quyết toán và đặt hạn mức | `24/12/2026`; tab sáng ở mọi màn con |
| DEF-25 | Màn đặt hạn mức không có "≈ …/người" và không có nút Huỷ | Hiện mỗi người khi nhập, có Huỷ |
| DEF-26 | Tuyến đã ngắn nhất vẫn hiện "10.0 km → 10.0 km" kèm Áp dụng | "Thứ tự hiện tại đã hợp lý", không có Áp dụng |
| DEF-27 | Nhật ký chỉ ghi mã tài khoản dài, không có tên hay email; tìm "nam khoá" không ra "Nam Khoá" | Hiện email hoặc tên; tìm không phân biệt hoa thường |

### Các lỗi còn lại

**DEF-28.** Rà mã ở commit c0e7be7, kiểm bằng test.

1. Cho Places trả 403, mất kết nối hoặc không trả lời quá 8 giây trong lúc tạo lịch AI.
2. Thực tế: API bỏ qua lỗi, không có dòng log nào cho lần gọi đó. Mong đợi (NFR-12): mỗi lần gọi có thời gian, kết quả và lỗi, không có khoá hay token.

**DEF-29.** Bản chạy trên Vercel ngày 23 và 24/12/2026, không phụ thuộc trình duyệt.

1. Mở `https://trekmate-eight.vercel.app/api/v1/health`.
2. Thực tế: lỗi 500. Có hai nguyên nhân lần lượt: Vercel chọn nhầm file khởi động (sửa ở PR #12), rồi một thư viện chỉ có bản ESM không nạp được trên máy chủ Vercel (sửa ở PR #15). Mong đợi: 200, `status` là `ok`. Đã kiểm lại đạt trên URL thật ngày 24/12/2026.

**DEF-30.** Kiểm khởi động API ở commit [2f039b1](https://github.com/huukhanhh/LingoCraft-AI/commit/2f039b1).

1. Đặt chế độ production, bỏ `SMTP_HOST` hoặc nhập `FIREBASE_SERVICE_ACCOUNT` sai định dạng.
2. Thực tế: API vẫn khởi động và trả lỗi 500 cho mọi yêu cầu. Mong đợi: dừng khởi động, log chỉ ghi tên biến thiếu.

**DEF-31.** Kiểm trước khi merge PR #13, Firebase Emulator, hạn mức thử 1 lượt.

1. Tạo lịch AI cho chuyến 4 ngày, bấm Áp dụng, rồi gửi lại đúng yêu cầu đó trong 24 giờ.
2. Thực tế: API trả 429. Mong đợi: trả bản xem trước cũ, không tính lượt.

**DEF-32.** Web thật, commit 884bfd8, Chrome, 24/12/2026. API có `GEMINI_API_KEY`, `GEMINI_MODEL`, chưa có `PLACES_API_KEY`.

1. Tạo chuyến 3 ngày, mở **✦ Tạo lịch bằng AI**, bấm **Tạo gợi ý**.
2. Thực tế: API trả 503 trước khi gọi Gemini. Mong đợi (ai-contract §7): vẫn trả lịch, địa điểm chưa xác minh.

**DEF-33.** Web thật, commit 0890cfd, model Flash dòng 3.8, chưa có khoá Places, 24/12/2026.

1. Tạo lịch AI cho chuyến Đà Nẵng 3 ngày, 2 người, nhịp vừa phải.
2. Thực tế: một lần Google trả 503 sau 2,9 giây, hai lần quá giờ ở 21 giây; không lần nào ra lịch. Mong đợi (NFR-01): có kết quả trong 30 giây. Chưa rõ do model chậm hay Google đang quá tải.
3. Kiểm lại trên commit 91b3c97 với Flash-Lite: 3, 5, 7 ngày mất 3,3, 4,6 và 10,9 giây. Flash dòng 3.8 với giới hạn 27 giây chưa thử lại. Ngày 25/12/2026 gặp lại lỗi 503 của Google, API gọi lại một lần và ra lịch sau 5,3 giây.

**DEF-34.** Web thật, commit 91b3c97, model Flash-Lite, chưa có khoá Places, 24/12/2026.

1. Tạo lịch AI cho chuyến Đà Nẵng 3, 5 và 7 ngày, 2 người, nhịp vừa phải.
2. Thực tế: có ngày chỉ 1 hoặc 2 hoạt động; chuyến 7 ngày có Bảo tàng Điêu khắc Chăm ở ngày 1 và "Bảo tàng, Đường 2 Tháng 9" ở ngày 6; Chùa Linh Ứng bị viết sai. Mong đợi (ai-contract §6): 3–5 hoạt động mỗi ngày, không trùng nơi.
3. Phần sửa bắt được ngày thiếu và tên khác dấu. Một nơi có hai tên khác hẳn nhau, tên và địa chỉ sai chỉ giảm nhờ prompt; kiểm chắc được khi có khoá Places.
4. Kiểm lại ngày 25/12/2026 trên commit acb271d: ba lịch (3 và 7 ngày nhịp vừa phải, 7 ngày dày đặc) đều đủ hoạt động, không lặp nơi. Vẫn có chỗ viết sai tên Chùa Linh Ứng, ghi ở Known Issues của [Release Notes](./release-notes.md).

**DEF-35.** Web thật, commit acb271d, Chrome, 25/12/2026.

1. Mở Tổng quan, bấm **Sửa thông tin chuyến**, đổi ngày rồi bấm **Lưu thay đổi**.
2. Thực tế: form đóng sau 1,4 giây nhưng tiêu đề hiện ngày cũ tới giây 3,2. Mong đợi: form đóng khi ngày mới đã hiện.
3. Kiểm lại trên commit fd555c4, hai lần: ngày mới hiện ở giây 3,7 và 2,3, form đóng sau đó ở giây 4,8 và 3,2.

**DEF-36.** Máy test với Firebase Emulator, Chromium, 25/12/2026, gặp 3/3 lần.

1. Người dùng đang đăng nhập. Admin khoá tài khoản đó. Người dùng tải lại trang.
2. Thực tế: về màn Đăng nhập, không báo lý do. Mong đợi: tới màn báo tài khoản bị khoá. Đăng nhập lại thì báo khoá đúng (3/3), nên không vi phạm AC.
3. Nguyên nhân: khi khôi phục phiên, Firebase SDK nhận lỗi `user-disabled` rồi tự xoá phiên và không báo lỗi cho ứng dụng. Ứng dụng không thể kết luận tài khoản bị khoá khi chỉ biết phiên không còn.
4. Bản sửa ghi một cờ khi /me trả active. Khi mở lại `/app/trips` mà mất phiên, báo kết thúc một lần và hướng dẫn đăng nhập lại. Chủ động đăng xuất ở bất kỳ tab nào sẽ xoá cờ.

**DEF-37.** Web thật, 25/12/2026, PO gặp khi đăng nhập bằng Google.

1. Trong một tab đã từng mở trang có mã QR, đăng nhập bằng Google.
2. Thực tế: vào lại trang QR cũ. Mong đợi: vào Chuyến đi của tôi.
3. Nguyên nhân: web nhớ mọi trang mở lúc chưa đăng nhập và dùng lại cho bất kỳ tài khoản nào, không giới hạn thời gian. Cách sửa: chỉ quay lại lời mời, hoặc trang đang xem khi phiên của chính tài khoản đó hết hạn, trong 30 phút.
4. PO kiểm lại trên web thật ngày 25/12/2026: đạt.

**DEF-38.** Web thật, 25/12/2026, PO gặp khi đăng nhập bằng Google.

1. Bấm **Tiếp tục với Google**.
2. Thực tế: cửa sổ mở chậm, lúc tải hiện địa chỉ `trekmate-prod.firebaseapp.com`. Mong đợi: mở thẳng trang chọn tài khoản của Google.
3. Nguyên nhân: `signInWithPopup` chờ tải khung ẩn của Firebase rồi mới mở cửa sổ, và cửa sổ đi qua trang trung gian của Firebase. Lần sửa đầu (PR #50): mở cửa sổ bằng thư viện Google Identity Services.
4. PO thử lại: hết tên Firebase, nhưng cửa sổ kẹt ở trang trắng `accounts.google.com/gsi/transform` một lúc rồi mới vào. Đây là trang của thư viện, dùng để chuyển kết quả từ cửa sổ về web. Vì sao kẹt thì chưa rõ; đo từ máy của PO, máy chủ Google trả lời nhanh.
5. Lần sửa hai (PR #51): bỏ cửa sổ và thư viện. Cả tab chuyển sang trang Google rồi quay thẳng về `/auth/google` của web. Thiếu `VITE_GOOGLE_CLIENT_ID` thì dùng cửa sổ của Firebase.
6. PO kiểm lại trên web thật ngày 25/12/2026: đạt.

**DEF-39.** Web thật ngày 25/12/2026. Firebase Auth trả lời `accounts:lookup` sau 29,1 giây khi mở lần đầu và 0,25 giây khi tải lại. Điện thoại hoạt động bình thường.

1. Mở vùng riêng khi Firebase khôi phục phiên chậm. Người dùng chỉ thấy khung xám trong lúc chờ.
2. Sau 8 giây, báo kết nối chậm qua vùng trạng thái và cho phép tải lại. Nếu tiếp tục chờ, trang tự mở khi có dữ liệu.

Kiểm tra bản sửa DEF-36 và DEF-39 trên Chrome với Firebase Emulator tại `/app/trips`, chiều rộng 360 và 1280 px.

## 3. Quy tắc cập nhật

- Trạng thái: `Open` → `In progress` → `Fixed` (có PR) → `Verified` (kiểm lại đạt), hoặc `Won't fix` khi PO đồng ý và ghi lý do.
- Mỗi lỗi ghi URL, commit, trình duyệt, kích thước màn hình, bước tái hiện, mong đợi theo AC.
- Không đưa email thật, link mời, mã QR hay số tài khoản vào ảnh lỗi.
