# AGENTS.md — Hướng dẫn chung cho AI Agent

Repo này là kho tài liệu và (từ T3) mã nguồn của **TrekMate**, ứng dụng web lên kế hoạch du lịch thông minh của Nhóm F5, học phần Quản trị Dự án Phần mềm, VKU. Tên repo là LingoCraft-AI nhưng sản phẩm chỉ có một tên: TrekMate.

File này dùng chung cho mọi công cụ AI (Cursor, Codex, Claude Code, GitHub Copilot). Nguồn chuẩn của mọi quy tắc là thư mục `00-ai-harness/`; file này chỉ chỉ đường.

## Luôn làm

1. Đọc `00-ai-harness/decision-log.md` trước tiên. Quyết định ở đó thắng nội dung cũ trong mọi file khác.
2. Tìm dòng hợp với việc đang làm trong bảng dưới, đọc đủ các file ở cột "Đọc trước" rồi mới viết.
3. Viết tiếng Việt, giữ thuật ngữ Agile, Scrum và kỹ thuật bằng tiếng Anh. Mỗi file có dòng "Từ viết tắt trong file"; từ mới thêm vào `00-ai-harness/glossary.md`.
4. Ghi vai trò (PO, Scrum Master, Tech Lead, Developer, Tester), không ghi tên thành viên.
5. Không ghim tên model AI cụ thể trong tài liệu; ghi "Gemini API (dòng Flash)" (DEC-06).
6. Không tự sửa file của giai đoạn trước; ghi lỗi vào mục "Báo lại cho giai đoạn trước" của giai đoạn đang làm.

## Việc nào đọc skill nào

| Việc | Thư mục ghi | Đọc trước |
|---|---|---|
| Discovery: thị trường, vấn đề, persona, vision, canvas, MoSCoW, Value Proposition, Journey Map | `01-discovery/` | `00-ai-harness/po-kit.md`, `00-ai-harness/skill.md` |
| Design System: token, component, màn hình, prototype bấm thử | `02-design-system/` | `00-ai-harness/ui-ux-skill.md` (prototype: module `ui-ux-prototype.md`). Skill trong `.agents/skills/` chỉ dùng để tham khảo; token của nhóm trong `design-tokens-v2.md` luôn ưu tiên |
| Requirements: PRD, User Story, Acceptance Criteria, backlog | `03-requirements/` | `00-ai-harness/requirements-skill.md`, `requirements-contract.md`, module `requirements-prd.md` hoặc `requirements-user-stories.md` |
| Kiến trúc, database, API, hợp đồng AI | `04-architecture/` | `00-ai-harness/architecture-skill.md` và module `architecture-*.md` liên quan |
| Viết code một User Story | `apps/web`, `apps/api`, `packages/shared` | `00-ai-harness/build-skill.md`, `build-conventions.md`, `build-story.md`; hợp đồng trong `04-architecture/` (tên dữ liệu, endpoint, mã lỗi chỉ lấy từ đây) |
| Cài môi trường, thêm thư viện, biến môi trường, CI, deploy | gốc repo, `apps/*`, `.github/workflows/` | `00-ai-harness/build-setup.md`, `05-development/dev-setup.md` |
| Test case, test data, kết quả test | `apps/*/test`, `packages/shared/test`, `05-development/test-cases.md` | `00-ai-harness/build-test.md` |
| Review PR | PR trên GitHub | `00-ai-harness/build-review.md` |
| Cập nhật tài liệu kỹ thuật sau khi code | `04-architecture/`, `05-development/` | `00-ai-harness/build-docs.md` |
| T5: báo cáo test, Defect Log, UAT, deploy, Release Notes, hướng dẫn sử dụng | `06-release/` | `00-ai-harness/release-skill.md` và module `release-*.md` |
| T6: hồ sơ SDLC, đánh giá giá trị, AI Skills Kit, thuyết trình, Retrospective | `07-showcase/` | `00-ai-harness/showcase-skill.md` và module `showcase-*.md` |
| Ghi nhật ký dùng AI | `00-ai-harness/prompts-and-reviews.md` | Thêm một dòng sau mỗi lần AI sinh tài liệu hoặc code được nhóm review |

## Stack đã chốt

React + Vite + TypeScript + Tailwind CSS (FE); Node.js + Express trên Vercel Functions (BE); Firebase Authentication + Cloud Firestore qua Firebase Admin SDK; Gemini API (dòng Flash, model đặt ở biến môi trường `GEMINI_MODEL`); OpenStreetMap (Leaflet, Nominatim) cho bản đồ (DEC-15). Chi tiết và lý do ở `00-ai-harness/decision-log.md`.

## Lệnh kiểm tra code

Chạy ở gốc repo trước khi mở PR: `npm run lint && npm run typecheck && npm test && npm run build`. Cài đặt và chạy thử: `05-development/dev-setup.md`.
