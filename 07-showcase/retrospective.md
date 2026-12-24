> **Liên kết ngữ cảnh:** [Sprint](../05-development/README.md) · [PR](https://github.com/huukhanhh/LingoCraft-AI/pulls?q=is%3Apr+is%3Aclosed) · [Lỗi](../06-release/defect-log.md) · [Nhật ký AI](../00-ai-harness/prompts-and-reviews.md) · [Phiếu họp](./phieu-nhom.xlsx)

# Tài liệu chuẩn bị buổi tổng kết nhóm

**Từ viết tắt trong file:** PR (yêu cầu gộp mã), DEF (lỗi), UAT (nghiệm thu người dùng), AI (trí tuệ nhân tạo).

**Chưa họp.** Dữ kiện bên dưới là đầu vào thảo luận. Bài học, nguyên nhân gốc và hành động chỉ ghi sau khi các thành viên thống nhất.

## 1. Dữ kiện đến 24/12/2026

| Chủ đề | Quan sát và nguồn |
|---|---|
| Kế hoạch | [Sprint 1 và 2](../05-development/README.md) dự kiến 24 và 34 điểm. Chưa có điểm hoàn thành được xác nhận. |
| PR | Từ #1 đến #13, 12 PR đã gộp vào main, [#7](https://github.com/huukhanhh/LingoCraft-AI/pull/7) đóng và được sử dụng lại trong [#13](https://github.com/huukhanhh/LingoCraft-AI/pull/13). |
| Thời gian chờ | Với 12 PR đã gộp, tổng chênh lệch giữa `merged_at` và `created_at` là 267.805 giây. Trung bình xấp xỉ 6 giờ 11 phút 57 giây, trung vị 471,5 giây. Bao gồm thời gian chờ ngoài giờ. |
| Review | Không thấy bản ghi GitHub Pull Request Review chính thức trên 12 PR đã gộp. Có hai bình luận trao đổi trong [#12](https://github.com/huukhanhh/LingoCraft-AI/pull/12). Số vòng trao đổi ngoài GitHub chưa biết. |
| Chất lượng | [Nhật ký kỹ thuật](../06-release/defect-log.md) ghi hồi cứu 1 Critical, 2 High, 15 Medium và 13 Low. Chưa có UAT để so sánh lỗi giữa hai giai đoạn. |
| Thay đổi | [DEC-03](../00-ai-harness/decision-log.md) thu gọn phạm vi hai sprint. [Nhật ký AI](./ai-skills-kit.md) ghi rủi ro phiên bản thư viện, phân quyền, điểm khởi động và giới hạn lượt. |
| Hồ sơ | [Bảng kiểm](./sdlc-index.md) còn 8 mục một phần và 1 mục thiếu. |

Cách đối chiếu số PR bằng GitHub CLI khi có quyền đọc repo, giới hạn ở mốc #13.

```bash
gh api --paginate 'repos/huukhanhh/LingoCraft-AI/pulls?state=all&per_page=100' \
  --jq '.[] | select(.number <= 13 and .base.ref == "main") | [.number, .created_at, .merged_at, .comments_url, .review_comments_url] | @tsv'
```

Dùng `pulls/{number}/reviews` để đếm lượt review chính thức và `issues/{number}/comments` cho bình luận chung. Loại PR không có thời điểm gộp khi tính thời gian. Thời gian gộp ngắn chưa đủ để kết luận chất lượng review.

## 2. Dòng thời gian và buổi họp 50 phút

Scrum Master điều phối. Dành 10 phút xem mốc T1–2 xác định phạm vi, T3 dựng nền, T4 tích hợp #7 qua #13, T5 kiểm thử, T6 tổng hợp. Mỗi người đánh dấu lúc thuận lợi hoặc gặp khó. Dành 20 phút ghi riêng rồi nhóm ý kiến bên dưới, 10 phút tìm nguyên nhân và 10 phút chốt hành động. Dùng trang **Họp nhóm** trong phiếu.

## 3. Bắt đầu, dừng và duy trì

### Bắt đầu

| Chủ đề | Điều muốn thử | Bằng chứng | Nhóm thống nhất |
|---|---|---|---|
| Cách làm việc | | | |
| Dùng AI | | | |

### Dừng

| Chủ đề | Điều gây trở ngại | Bằng chứng | Nhóm thống nhất |
|---|---|---|---|
| Cách làm việc | | | |
| Dùng AI | | | |

### Duy trì

| Chủ đề | Điều hữu ích | Bằng chứng | Nhóm thống nhất |
|---|---|---|---|
| Cách làm việc | | | |
| Dùng AI | | | |

## 4. Hai vấn đề cần tìm nguyên nhân

Nhóm chọn vấn đề theo tác động, hỏi tiếp “vì sao” đến khi tìm thấy nguyên nhân có thể kiểm soát. Phân biệt dữ kiện với giả thuyết.

| Vấn đề | Chuỗi lý do và dữ kiện | Nguyên nhân đã thống nhất | Cách kiểm chứng |
|---|---|---|---|
| 1 | | | |
| 2 | | | |

## 5. Hành động và bài học sau họp

| Bài học được nhóm xác nhận | Hành động cụ thể | Vai trò phụ trách | Hạn và dấu hiệu hoàn thành |
|---|---|---|---|
| | | | |
| | | | |
| | | | |

## 6. Đóng góp cần đối chiếu

| Vai trò | Hồ sơ để xem khi họp | Đóng góp được nhóm xác nhận |
|---|---|---|
| PO | [Yêu cầu #1](https://github.com/huukhanhh/LingoCraft-AI/pull/1), quyết định phạm vi | |
| Tech Lead | [Kiến trúc #2](https://github.com/huukhanhh/LingoCraft-AI/pull/2), điểm khởi động #12 | |
| Developer | [Xác minh #9](https://github.com/huukhanhh/LingoCraft-AI/pull/9), tích hợp #13 | |
| Tester | [Ca kiểm thử](../05-development/test-cases.md) và kết quả CI | |
| Scrum Master | [Bảng hai sprint](../05-development/README.md) và biên bản họp | |

PR chỉ gợi ý tài liệu để đối chiếu. Không suy phân công, điểm cá nhân hay ý kiến của thành viên từ tài khoản GitHub.
