---
title: "06-release — Verify & Release (T5)"
status: IN PROGRESS
skill: 00-ai-harness/release-skill.md
---

> **Liên kết ngữ cảnh:** [Release Skill](../00-ai-harness/release-skill.md) · [Phát triển](../05-development/README.md) · [Hồ sơ cuối kỳ](../07-showcase/README.md) · [Thuật ngữ](../00-ai-harness/glossary.md)

# Tuần 5 · Kiểm thử và phát hành

**Từ viết tắt trong file:** QA (kiểm thử), UAT (nghiệm thu người dùng), MVP (sản phẩm khả dụng tối thiểu), PO (người phụ trách sản phẩm).

**Ứng viên c0e7be7 đang chờ nghiệm thu.** Mốc đối chiếu 24/12/2026. Chưa có quyết định phát hành.

| Đầu ra | Tài liệu | Tình trạng |
|---|---|---|
| Test Execution Report | [Báo cáo](./test-report.md) | Có kết quả tự động và các luồng trên Cloud. Còn kiểm trên Preview. |
| Defect Log | [Nhật ký](./defect-log.md) | Bốn lỗi có bằng chứng, DEF-01 cần kiểm lại trên URL và DEF-04 đang mở. |
| UAT Results | [15 kịch bản](./uat-plan.md) · [Biên bản](./uat-result.md) · [Phiếu](../07-showcase/phieu-nhom.xlsx) | Chưa có người tham gia hay quyết định PO. |
| Deployed MVP | [Checklist](./deploy-checklist.md) | Chưa xác minh được bản triển khai trên URL thật. |
| Release Notes | [Ghi chú](./release-notes.md) | Có bản dự thảo cho ứng viên. |
| Product Usage Guide | [Hướng dẫn](./user-guide.md) · [17 ảnh](./screenshots/) | Ảnh demo trên Cloud. Cần đối chiếu khi có bản phát hành. |

## Sổ phát hành

| Môi trường | URL web | URL API | Commit | Ngày và kết quả |
|---|---|---|---|---|
| Cloud cô lập | Loopback trong lúc thử | Máy chủ thử | c0e7be7 | 24/12/2026, xem báo cáo QA |
| Preview | | | | |
| Production | | | | |

Địa chỉ API trong cấu hình không chứng minh đã triển khai web hay đã chạy đúng phiên bản. [Release Skill §6](../00-ai-harness/release-skill.md) giao việc triển khai và đổi biến Production cho người có quyền.
