---
title: "06-release — Verify & Release (T5)"
status: IN PROGRESS
skill: 00-ai-harness/release-skill.md
---

> **Liên kết ngữ cảnh:** [Release Skill](../00-ai-harness/release-skill.md) | [05-development](../05-development/README.md) | [07-showcase](../07-showcase/README.md) | [Glossary](../00-ai-harness/glossary.md)

# 06-release — Mục lục giai đoạn Verify & Release

**Từ viết tắt trong file:** T5 (tuần 5 đề cương), QA (Quality Assurance), UAT (User Acceptance Testing), MVP (Minimum Viable Product), PO (Product Owner). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

**Chưa phát hành v1.0.0.** Còn thiếu UAT và kiểm bản đồ OpenStreetMap trên web thật. Chi tiết ở [test-report.md](./test-report.md) §8.

| # | Đầu ra đề cương | File | Module | Trạng thái |
|---|---|---|---|---|
| 1 | Báo cáo kiểm thử | [test-report.md](./test-report.md) | `release-qa` | Có số liệu trên môi trường giả lập và lịch AI thật; còn kiểm bản đồ trên web |
| 2 | Defect Log | [defect-log.md](./defect-log.md) | `release-qa` | 35 lỗi, đều đã kiểm lại |
| 3 | UAT | [uat-plan.md](./uat-plan.md), [uat-result.md](./uat-result.md), [phiếu](../07-showcase/phieu-nhom.xlsx) | `release-uat` | Có kế hoạch; chưa chạy |
| 4 | MVP đã deploy | [deploy-checklist.md](./deploy-checklist.md) | `release-deploy` | Bản thử đang chạy; chưa phát hành v1.0.0 |
| 5 | Release Notes | [release-notes.md](./release-notes.md) | `release-deploy` | Bản nháp |
| 6 | Hướng dẫn sử dụng | [user-guide.md](./user-guide.md), [ảnh](./screenshots/) | `release-guide` | Đủ các việc chính; chờ người ngoài nhóm code làm thử |

## Bản phát hành

| Môi trường | URL | Commit | Ngày |
|---|---|---|---|
| Preview | Chưa dựng | | |
| Production (bản thử) | [Web](https://trekmate-web-chi.vercel.app) | 68bcdb3 | 25/12/2026 |
| Production (bản thử) | [API](https://trekmate-eight.vercel.app/api/v1/health) | fd555c4 (bản xác nhận gần nhất) | 25/12/2026 |
| Production v1.0.0 | | | |
