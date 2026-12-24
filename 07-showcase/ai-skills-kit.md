> **Liên kết ngữ cảnh:** [Điểm vào](../AGENTS.md) · [Quyết định](../00-ai-harness/decision-log.md) · [Lịch sử phản biện](../00-ai-harness/prompts-and-reviews.md) · [Mục lục](./sdlc-index.md)

# AI Skills Kit của TrekMate

**Từ viết tắt trong file:** AI (trí tuệ nhân tạo), AC (tiêu chí chấp nhận), TC (ca kiểm thử), PR (yêu cầu gộp mã), CI (tích hợp liên tục). Xem [thuật ngữ](../00-ai-harness/glossary.md).

Bộ hướng dẫn của dự án có **7 skill chính, 24 module** trong [00-ai-harness](../00-ai-harness/). Để bắt đầu với Codex, Claude Code hoặc GitHub Copilot, đọc quy tắc chung, chọn đúng skill theo đầu ra, rồi yêu cầu đối chiếu kết quả với tệp nguồn và ca kiểm thử.

## 1. Bản đồ skill

Đếm theo các bước được đánh số trong từng tệp ở c0e7be7. Với Discovery, sơ đồ và nội dung có tám bước dù tiêu đề cũ ghi sáu. UI/UX có thêm bước 0 cho prototype. Các tệp nhật ký, quyết định và thuật ngữ là tài liệu dùng chung.

| Tuần | Skill chính | Module | Luật · bước | Đầu ra và người sử dụng |
|---|---|---|---|---|
| T1–2 | [Discovery](../00-ai-harness/skill.md) | [PO Kit](../00-ai-harness/po-kit.md) | 4 · 1–8 | [Nhu cầu và giá trị](../01-discovery/) · PO |
| T2 | [UI/UX](../00-ai-harness/ui-ux-skill.md) | [Prototype](../00-ai-harness/ui-ux-prototype.md) | 4 · 0–5 | [Màn hình](../02-design-system/) · Designer, Developer |
| T2 | [Requirements](../00-ai-harness/requirements-skill.md) | [Quy ước](../00-ai-harness/requirements-contract.md), [PRD](../00-ai-harness/requirements-prd.md), [US](../00-ai-harness/requirements-user-stories.md) | 4 · 1–6 | [Yêu cầu](../03-requirements/) · PO |
| T2 | [Architecture](../00-ai-harness/architecture-skill.md) | [Giải pháp](../00-ai-harness/architecture-solution.md), [dữ liệu](../00-ai-harness/architecture-data-model.md), [API](../00-ai-harness/architecture-api.md), [AI](../00-ai-harness/architecture-ai-contract.md) | 4 · 1–6 | [Thiết kế kỹ thuật](../04-architecture/) · Tech Lead |
| T3–4 | [Build](../00-ai-harness/build-skill.md) | [Thiết lập](../00-ai-harness/build-setup.md), [quy ước](../00-ai-harness/build-conventions.md), [story](../00-ai-harness/build-story.md), [test](../00-ai-harness/build-test.md), [review](../00-ai-harness/build-review.md), [tài liệu](../00-ai-harness/build-docs.md) | 5 · 0–6 | [Mã](../apps/) và [kết quả](../05-development/) · Developer, Tech Lead |
| T5 | [Release](../00-ai-harness/release-skill.md) | [QA](../00-ai-harness/release-qa.md), [UAT](../00-ai-harness/release-uat.md), [triển khai](../00-ai-harness/release-deploy.md), [hướng dẫn](../00-ai-harness/release-guide.md) | 5 · 1–6 | [Kiểm chứng](../06-release/) · Tester, PO, Tech Lead |
| T6 | [Showcase](../00-ai-harness/showcase-skill.md) | [SDLC](../00-ai-harness/showcase-sdlc.md), [giá trị](../00-ai-harness/showcase-value.md), [kit](../00-ai-harness/showcase-kit.md), [slide](../00-ai-harness/showcase-pitch.md), [retro](../00-ai-harness/showcase-retro.md) | 4 · 1–5 | [Hồ sơ cuối kỳ](./README.md) · PO, Scrum Master |

## 2. Cách giao việc

- Mở [AGENTS.md](../AGENTS.md). [CLAUDE.md](../CLAUDE.md) và [quy tắc Copilot](../.github/copilot-instructions.md) hướng công cụ về cùng bộ tài liệu. Nêu vai trò, mục tiêu, nguồn, đầu ra và điều kiện dừng theo mục Cách gọi của skill.
- Với tuần 1, có thể yêu cầu “Dùng Discovery và PO Kit, xếp thứ tự các vấn đề của P1 và P2. Dẫn nguồn từng nhận định và tách giả thuyết khỏi quan sát.”
- Với tuần 5, có thể yêu cầu “Dùng release-qa cho c0e7be7, đối chiếu US-AUTH-03 với TC và CI. Báo riêng phần cần hộp thư thật. Không điền kết quả UAT.”
- Với tuần 6, có thể yêu cầu “Dùng showcase-value để đối chiếu O2 với mã tính tuyến. Giữ nguyên ngưỡng gốc, ghi nguồn và những gì chưa đo.”
- Kiểm lại đầu ra bằng cách đi từ một mã AC tới mã nguồn, bài kiểm thử và nhật ký chạy. Chỉ cập nhật kết luận của nhóm sau khi người phụ trách xác nhận.

## 3. Cách kiểm soát đầu ra

| Cơ chế | Ví dụ kiểm tra được |
|---|---|
| Một điểm vào | [AGENTS.md](../AGENTS.md) và DEC-08 giữ nội dung chính ở một thư mục, tránh nhân bản theo công cụ. |
| Quyết định đã chốt | [DEC-01 và DEC-03](../00-ai-harness/decision-log.md) thống nhất tên TrekMate và ưu tiên luồng lõi khi tài liệu cũ rộng hơn. |
| Nguồn và mã truy vết | [Quy ước](../00-ai-harness/requirements-contract.md) nối FR-02, US-AUTH-03-AC01 với [ca kiểm OTP](../05-development/test-cases.md). |
| Đọc hợp đồng trước khi viết mã | [API](../04-architecture/api-spec.md) và [lược đồ](../04-architecture/db-schema.md) xác định lỗi phiên, quyền và cấu trúc dữ liệu. |
| Kiểm tự động | [CI](../.github/workflows/ci.yml) chạy [test điểm khởi động](../apps/api/test/entry.test.ts) và [Rules](../apps/api/test/emulator/rules.emulator.test.ts). Không có bằng chứng CI tự phát hiện mọi lỗi trước review. |
| Người kiểm tra | [Quy trình](../00-ai-harness/build-review.md) và [mẫu PR](../.github/pull_request_template.md) yêu cầu bằng chứng. [Trao đổi #12](https://github.com/huukhanhh/LingoCraft-AI/pull/12#issuecomment-7993783328) ghi nhận vấn đề cấu hình. |
| Ghi lại sai sót | [Nhật ký](../00-ai-harness/prompts-and-reviews.md) lưu đầu vào, rủi ro và cách người duyệt điều chỉnh. |

## 4. Kết quả thực tế

Có 11 dòng công việc trong nhật ký tại c0e7be7, gồm 4 dòng khám phá, 3 dòng thiết kế và yêu cầu, 4 dòng phát triển. Một dòng có thể ghi nhiều tài liệu hoặc rủi ro dự phòng. Không thể suy số lần gọi mô hình hay thời gian tiết kiệm từ số dòng.

| Vấn đề đã ghi | Cơ chế phát hiện | Cách xử lý và bằng chứng |
|---|---|---|
| Phiên bản TypeScript mới nhất không khớp phụ thuộc của bộ lint | [Build Setup](../00-ai-harness/build-setup.md) yêu cầu tra phiên bản | Kiểm tra thông tin gói và ghim phiên bản tương thích trong [package.json](../package.json). |
| Có thể nhầm tài khoản bị khóa với phiên hết hạn | [Build Test](../00-ai-harness/build-test.md) đối chiếu AC02, thứ tự SDK | TC-SETUP-02-22 chạy Emulator và kiểm mã lỗi 403, [PR #4](https://github.com/huukhanhh/LingoCraft-AI/pull/4). |
| Bản sửa làm mất import Express, test chỉ kiểm tên tệp vẫn xanh | Review đầu ra bằng bộ dựng Vercel | Giữ import, thêm TC-SETUP-01-13, [PR #12](https://github.com/huukhanhh/LingoCraft-AI/pull/12). |
| Mở lại lịch sau khi áp dụng có thể bị tính thêm lượt | Kiểm thử luồng ở hạn mức một lượt | Giữ mốc cache khi mở lại, [PR #13](https://github.com/huukhanhh/LingoCraft-AI/pull/13) và [DEF-31](../06-release/defect-log.md). |

## 5. Tái sử dụng cho dự án khác

1. Giữ cấu trúc mục tiêu, đầu vào, luật, quy trình, ranh giới và cách gọi. Đổi tên, phạm vi, công nghệ và vai trò trong `AGENTS.md`, các tệp chỉ dẫn công cụ và `decision-log.md`.
2. Thay dữ liệu người dùng, bối cảnh và mục tiêu ở `skill.md`, `po-kit.md`, `01-discovery/`. Đặt lại mã và thuật ngữ cho sản phẩm mới.
3. Thay bảng màu, thành phần, mẫu giao diện, yêu cầu và tiêu chí ở `02-design-system/` và `03-requirements/`.
4. Cập nhật hợp đồng API, dữ liệu và AI ở `04-architecture/` trước mã. Giữ cấu trúc review, mẫu PR và CI, đổi lệnh, giới hạn và hạ tầng theo dự án.
5. Làm sạch dữ liệu thử, bằng chứng nghiệm thu và số liệu cũ trước khi tạo báo cáo mới.

## 6. Giới hạn

Đây là hướng dẫn trong repo. Công cụ cần có quyền đọc tệp, chạy test và truy cập các nguồn tương ứng. AI không thay người nghiệm thu, quản trị môi trường hay nhóm họp tổng kết. [frontend-design](../.agents/skills/frontend-design/SKILL.md) và [ui-ux-pro-max](../.agents/skills/ui-ux-pro-max/SKILL.md) là tài liệu tham khảo bên thứ ba, tách khỏi số lượng skill của nhóm.
