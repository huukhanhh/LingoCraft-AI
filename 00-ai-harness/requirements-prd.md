> **Liên kết ngữ cảnh:** [Requirements Skill](./requirements-skill.md) | [Requirements Contract](./requirements-contract.md) | [Skill Discovery (SSOT)](./skill.md) | [Product Vision](../01-discovery/03-product-vision.md) | [MVP MoSCoW](../01-discovery/05-mvp-moscow.md) | [Prototype Screens](../02-design-system/prototype-screens.md)

# Module: PRD (Product Requirements Document)

**Từ viết tắt trong file:** PRD, FR, NFR, BR, KR (Key Result), MoSCoW. Nghĩa đầy đủ ở [glossary.md](./glossary.md).

Module viết `03-requirements/prd.md`: MVP phải làm được gì (FR), theo quy tắc nào (BR), tốt đến mức nào (NFR), và không làm gì.

## Mục tiêu

Biến phạm vi Must Have của 3 Scope thành yêu cầu đánh số, kiểm chứng được, làm gốc cho User Stories và Product Backlog. Người đọc PRD biết chính xác phạm vi bản MVP 4 tuần.

## Đầu vào

- `00-ai-harness/skill.md` §2–3: 3 Scope, KPI, ngân sách dự án, 4 luật, stack.
- `01-discovery/05-mvp-moscow.md` §2: danh sách tính năng theo Must / Should / Could / Won't, kế hoạch 4 sprint.
- `01-discovery/03-product-vision.md` §3: O1–O5 và Key Results.
- `01-discovery/02-problem-statement.md`, `personas/*.md`.
- `02-design-system/prototype-screens.md` §1.2 (actor), §1.4 (ngoài phạm vi), §5 (quy tắc nhập liệu), §9 (`OPEN-xx`).
- `00-ai-harness/decision-log.md` nếu có.

## Đầu ra: `03-requirements/prd.md`

````markdown
---
topic: PRD
status: DRAFT
sources: [...]
updated: dd/mm/yyyy
---

> **Liên kết ngữ cảnh:** ...

# PRD — TrekMate MVP

**Từ viết tắt trong file:** ...

## TL;DR

## 1. Mục tiêu bản phát hành
- Vấn đề giải quyết (trích Problem Statement), persona ưu tiên (P1, P2).
- Tiêu chí thành công: O1–O3 và Key Results liên quan.

## 2. Phạm vi và bảng tính năng nguồn
| Mã | Tính năng (nguyên văn MoSCoW) | Scope | MoSCoW | Phạm vi | Nguồn |
|---|---|---|---|---|---|
| F-S1-01 | Đăng ký & đăng nhập qua xác thực OTP Email | 1 | Must | MVP | [DOC: 05-mvp-moscow §2] |

### Ngoài phạm vi (Won't Have)
Liệt kê, kèm nguồn ([DEC: skill.md §3 Luật 2], 05-mvp-moscow, prototype-screens §1.4).

```mermaid
flowchart TD
  (sơ đồ 3 Scope → các F-Sn-nn Must)
```

## 3. Vai trò người dùng
| Vai trò | Là ai | Xác định bằng | Được làm gì (tóm tắt) | Câu hỏi mở |
|---|---|---|---|---|
| Guest | Chưa đăng nhập | — | | |
| User | Đã đăng nhập, đã xác minh OTP | phiên đăng nhập | | |
| Trip Organizer | Người tạo chuyến | là người tạo chuyến | | OPEN-01 |
| Trip Member | Thành viên đã nhận lời mời | đã chấp nhận lời mời | | OPEN-01 |
| System Admin | Quản trị tài khoản | kiểm tra phía server | | OPEN-13 |

## 3b. Thực thể nghiệp vụ
| Thực thể | Ý nghĩa | Thuộc tính chính | Dùng ở FR |
|---|---|---|---|
| Trip | Một chuyến đi | tên, ngày đi/về, điểm đến, người tạo | FR-… |

## 4. Yêu cầu chức năng (FR)
| ID | Yêu cầu ("Hệ thống phải…") | Tính năng | Vai trò | MoSCoW | Phạm vi | Màn hình | Nguồn |
|---|---|---|---|---|---|---|---|
| FR-01 | | F-S1-01 | Guest | Must | MVP | AUTH-02, AUTH-03 | [DEC: skill.md §2] |

## 5. Quy tắc nghiệp vụ (BR)
| ID | Quy tắc | Áp dụng cho | Nguồn |
|---|---|---|---|
| BR-01 | Hạn mức mặc định chia Di chuyển 30%, Lưu trú 30%, Ăn uống 25%, Dự phòng 15% | FR-… | [DEC: skill.md §2 Scope 3]; có cho sửa tỷ lệ không: OPEN-09 |

## 6. Yêu cầu phi chức năng (NFR)
| ID | Nhóm | Yêu cầu đo được | Cách đo | Nguồn |
|---|---|---|---|---|
| NFR-01 | Hiệu năng | Thời gian AI trả lịch trình < 30 giây | log thời gian phía server | O1 KR, [DEC: skill.md §2] |

Nhóm: hiệu năng, độ tin cậy AI (POI có thật), bảo mật, chi phí vận hành, độ sẵn sàng, khả năng truy cập, tương thích trình duyệt (desktop + mobile web), quan sát (log).

## 7. Phụ thuộc bên ngoài & rủi ro
| Phụ thuộc / rủi ro | FR bị ảnh hưởng | Cách giảm | Nguồn |
|---|---|---|---|

## 8. Ghi chú mâu thuẫn đầu vào
Mâu thuẫn đã xử lý (bên nào thắng, vì sao) và mâu thuẫn đang chờ PO (REQ-OPEN-nn).

## Giả định
| ID | Giả định | Nếu sai thì | Cách kiểm chứng |
|---|---|---|---|

## Bàn giao
- User Stories: mỗi FR Must.
- 04-architecture: vai trò, thực thể nghiệp vụ, BR và NFR bảo mật/chi phí.
- Giai đoạn code: NFR thành test hiệu năng và log.
````

## Quy tắc

- **Cấp mã tính năng trước.** `05-mvp-moscow.md` chưa có mã: đánh `F-Sn-nn` theo thứ tự xuất hiện trong từng Scope của ô Must, rồi Should, Could. Chép **nguyên văn** tên tính năng; ghi trong bảng §2 với thẻ `[DOC: 05-mvp-moscow §2]`. Không sửa file GĐ1; đề xuất GĐ1 dùng chung mã này qua mục "Báo lại cho giai đoạn trước".
- **Một FR, một hành vi kiểm chứng được.** "Hệ thống phải cảnh báo đỏ khi tổng chi một hạng mục vượt 90% hạn mức" tốt hơn "Hệ thống hỗ trợ quản lý ngân sách thông minh". Tính năng có nhiều hành vi độc lập thì tách nhiều FR.
- FR viết theo hành vi người dùng thấy, không theo cách cài đặt (không nhắc Firestore, Express, endpoint).
- MoSCoW lấy từ `05-mvp-moscow.md`, không tự đổi. Mức `P0/P1/P2` của màn hình GĐ2 khác MoSCoW thì ghi `REQ-OPEN-nn` (ví dụ màn `P1` phục vụ tính năng Must).
- Mỗi Key Result chất lượng của O1–O4 thành một NFR có ngưỡng và cách đo. Ngưỡng agent đề xuất gắn `[PROP]`.
- Không ghim tên model AI cụ thể trong FR/NFR; ghi "mô hình Gemini cấu hình được".
- Ràng buộc "khoá API chỉ ở server" và "giới hạn lượt gọi AI" là NFR bảo mật/chi phí, không phải ghi chú.

## Câu hỏi gợi ý (chỉ để suy nghĩ, không chép nguyên văn)

- Một chuyến tối đa bao nhiêu ngày, bao nhiêu thành viên?
- Một người được tạo lịch trình AI bao nhiêu lần một ngày (O4 chi phí)?
- Hạn mức ngân sách nhập theo nhóm hay theo đầu người (OPEN-09)?
- Mã OTP hết hạn sau bao lâu, sai mấy lần thì khoá (OPEN-02)?

## Viết V1

- Một FR cho mỗi tính năng Must của 3 Scope; Should/Could một dòng `Sau MVP`.
- BR từ `skill.md` §2 (30-30-25-15, ngưỡng > 90%, VietQR) và `prototype-screens` (ví dụ quyết toán §8).
- NFR: một dòng cho mỗi KR chất lượng (AI < 30s, uptime ≥ 99,5%, CSAT ≥ 85%, POI có toạ độ thực, ngân sách 1.800.000 VNĐ), cộng bảo mật (secret, quyền), chi phí (giới hạn lượt, cache), truy cập (WCAG AA theo GĐ2).

## Kiểm tra trước khi xong

- [ ] Mọi tính năng Must có `F-Sn-nn` và ít nhất một FR.
- [ ] Mọi FR có nguồn, MoSCoW, phạm vi, màn hình (hoặc `REQ-OPEN-nn` nếu chưa có màn).
- [ ] Mọi KR chất lượng có NFR đo được.
- [ ] Không FR nào mâu thuẫn `skill.md` §2–3; mục chưa chốt gắn `OPEN-nn` hoặc `REQ-OPEN-nn`.
- [ ] Không tính từ mơ hồ trong FR, NFR; không có tên model AI cụ thể.
- [ ] Có khối Liên kết ngữ cảnh, dòng Từ viết tắt, sơ đồ Mermaid; mọi link mở được.
