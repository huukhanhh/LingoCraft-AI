---
title: "05-development — Vibe Code (T3 Develop I, T4 Develop II)"
status: IN PROGRESS
skill: 00-ai-harness/build-skill.md
---

> **Liên kết ngữ cảnh:** [Build Skill](../00-ai-harness/build-skill.md) | [Dev Setup](./dev-setup.md) | [Test Cases](./test-cases.md) | [Product Backlog](../03-requirements/product-backlog.md) | [Kiến trúc](../04-architecture/README.md) | [Glossary](../00-ai-harness/glossary.md)

# 05-development — Mục lục giai đoạn Vibe Code

**Từ viết tắt trong file:** US (User Story), PR (Pull Request), TC (Test Case), DoD (Definition of Done), T3/T4 (tuần 3, tuần 4 theo đề cương). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- Code nằm ở `apps/web`, `apps/api`, `packages/shared` (DEC-07). Cách chạy: [dev-setup.md](./dev-setup.md).
- Làm việc theo [build-skill.md](../00-ai-harness/build-skill.md): một story một nhánh một PR, AC nào cũng có TC.
- Sprint 1 (T3) mục tiêu: đăng ký, xác minh OTP, đăng nhập trên bản deploy thật. Sprint 2 (T4): tạo chuyến, lịch trình, mời nhóm, checklist realtime.

## 1. File trong giai đoạn

| File | Nội dung | Đầu ra đề cương |
|---|---|---|
| [dev-setup.md](./dev-setup.md) | Cài đặt môi trường, lệnh, biến môi trường, Emulator, deploy | T3: môi trường phát triển, cấu trúc repo |
| [test-cases.md](./test-cases.md) | Test case theo AC, test data, kết quả theo sprint, lỗi phát hiện | T4: test case + test data, kết quả unit/integration test |
| `../apps/`, `../packages/` | Mã nguồn | T3: nền DB/API, bản chạy đầu tiên; T4: MVP lõi, nối FE–BE |
| PR trên GitHub | Code review theo [build-review.md](../00-ai-harness/build-review.md) | T3: PR và code review |

## 2. Trạng thái story

Trạng thái: `Todo` → `In progress` → `In review` → `Done`. Người nhận ghi **vai trò**, không ghi tên.

### Sprint 1 — T3 Develop I (24 điểm)

| Story | Điểm | Người nhận | Trạng thái | PR | Ghi chú |
|---|---|---|---|---|---|
| US-SETUP-01 Khởi tạo dự án, deploy | 3 | Tech Lead | Done (trừ deploy) | [#3](https://github.com/huukhanhh/LingoCraft-AI/pull/3) | AC01 phần deploy chờ Tech Lead tạo 2 project Vercel |
| US-SETUP-02 Xác thực phiên, vai trò | 3 | Tech Lead | In review | PR US-SETUP-02 | Middleware + bộ guard, 4 AC có test giả và test Emulator, test Security Rules |
| US-SETUP-03 Log, giới hạn lượt, secret | 2 | Developer | In review | [MVP][pr-mvp] | Chờ REQ-OPEN-03 |
| US-AUTH-02 Đăng ký | 3 | Developer | In review | [MVP][pr-mvp] | Chờ OPEN-02 (dùng A-2) |
| US-AUTH-03 Xác minh OTP | 5 | Developer | In review | [MVP][pr-mvp] | Chờ OPEN-02; SMTP Gmail (DEC-10) |
| US-AUTH-01 Đăng nhập | 2 | Developer | In review | [MVP][pr-mvp] | |
| US-AUTH-05 Trạng thái khoá / hết phiên | 2 | Developer | In review | [MVP][pr-mvp] | |
| US-AUTH-07 Sở thích du lịch | 2 | Developer | In review | [MVP][pr-mvp] | Chờ REQ-OPEN-01 |
| US-SYSTEM-01 Trang lỗi chung | 2 | Developer | In review | [MVP][pr-mvp] | 404, 403, cảnh báo mất mạng, giữ dữ liệu khi gặp lỗi |

### Sprint 2 — T4 Develop II (34 điểm)

| Story | Điểm | Người nhận | Trạng thái | PR | Ghi chú |
|---|---|---|---|---|---|
| US-TRIP-01 Danh sách chuyến | 2 | Developer | In review | [MVP][pr-mvp] | |
| US-TRIP-02 Tạo chuyến | 3 | Developer | In review | [MVP][pr-mvp] | |
| US-TRIP-03 Tổng quan chuyến | 3 | Developer | In review | [MVP][pr-mvp] | |
| US-PLAN-01 Lịch trình AI + xem trước | 8 | Developer | In review | [MVP][pr-mvp] | Theo `ai-contract.md`; cần `GEMINI_API_KEY`, `PLACES_API_KEY` |
| US-PLAN-02 Timeline, chỉnh tay | 5 | Developer | In review | [MVP][pr-mvp] | |
| US-COLLAB-01 Mời link/QR, tham gia | 5 | Developer | In review | [MVP][pr-mvp] | |
| US-COLLAB-03 Checklist realtime | 5 | Developer | In review | [MVP][pr-mvp] | |
| US-COLLAB-04 Tạo, giao task | 3 | Developer | In review | [MVP][pr-mvp] | |

### Các chức năng bổ sung trên cùng nhánh

Theo yêu cầu bàn giao, các thay đổi được tách thành nhiều commit trong một [PR tổng hợp][pr-mvp]. Xem [kết quả thử nghiệm](./test-cases.md) và [hướng dẫn kiểm tra](./dev-setup.md). Các story đang chờ review. Phạm vi kế hoạch và điểm hoàn thành vẫn do nhóm chốt.

| Story | Chức năng | Trạng thái | Ghi chú |
|---|---|---|---|
| US-BUDGET-01…05 | Hạn mức, cảnh báo, chi phí, quyết toán, VietQR | In review | Chỉ tạo mã, không xử lý giao dịch |
| US-AUTH-06 | Hồ sơ | In review | Ảnh thu nhỏ trong Firestore [PROP] |
| US-ADMIN-01/02 | Khoá, mở khoá, thông báo và nhật ký | In review | Cần thử gửi email thật |
| US-PLAN-03 | Bản đồ và đề xuất tuyến | In review | Khoảng cách theo đường chim bay [PROP] |
| US-COLLAB-02 | Thành viên | In review | Tên, ảnh, vai trò |
| US-AUTH-04, US-TRIP-04 | Khôi phục mật khẩu, trang giới thiệu | In review | Hai story sau MVP, chờ PO quyết định thời điểm đưa vào bản phát hành |

[pr-mvp]: https://github.com/huukhanhh/LingoCraft-AI/pulls?q=is%3Apr+head%3Afeat%2Ftrekmate-mvp

## 3. Velocity

| Sprint | Điểm kế hoạch | Điểm Done | Ghi chú |
|---|---|---|---|
| Sprint 1 | 24 | | Điền ở Sprint Review |
| Sprint 2 | 34 | | PO cắt nếu Sprint 1 thấp hơn kế hoạch |

## Báo lại cho giai đoạn trước

| ID | File | Vấn đề | Đề xuất |
|---|---|---|---|
| DEV-R1 | `04-architecture/software-architecture.md` §6 | Chưa ghi cách Vercel cài monorepo cho project api (cần `@trekmate/shared` đã build) | Xác nhận ở lần deploy đầu, cập nhật §6 |
| DEV-R2 | `04-architecture/api-spec.md` §2 | Chưa nói chuyến **không tồn tại** trả gì ở `tripAccess` | Đã xử lý: PO chốt DEC-12 (trả `not-trip-member` như người ngoài), cập nhật §2 |
