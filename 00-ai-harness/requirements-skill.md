---
name: po-requirements-skill
version: 1.0.0
project: TrekMate (Smart Travel Planner)
team: Nhom F5 (VKU)
owner_role: Product Owner & Business Analyst
phase: 03 - Requirements (PRD, User Stories & Acceptance Criteria)
context_vault:
  - 00-ai-harness/skill.md
  - 00-ai-harness/po-kit.md
  - 00-ai-harness/requirements-contract.md
  - 00-ai-harness/requirements-prd.md
  - 00-ai-harness/requirements-user-stories.md
  - 00-ai-harness/glossary.md
  - 01-discovery/03-product-vision.md
  - 01-discovery/05-mvp-moscow.md
  - 01-discovery/personas/persona-01-student.md
  - 01-discovery/personas/persona-02-working-pro.md
  - 02-design-system/prototype-screens.md
---

> **Liên kết ngữ cảnh:** [Skill Discovery (SSOT)](./skill.md) | [PO Kit](./po-kit.md) | [Requirements Contract](./requirements-contract.md) | [Module PRD](./requirements-prd.md) | [Module User Stories](./requirements-user-stories.md) | [Glossary](./glossary.md) | [MVP MoSCoW](../01-discovery/05-mvp-moscow.md) | [Prototype Screens](../02-design-system/prototype-screens.md)

# SKILL: Product Owner — Requirements Agent (`requirements-skill.md`)

**Từ viết tắt trong file:** GĐ (Giai đoạn), PO (Product Owner), PRD (Product Requirements Document), FR/NFR/BR (yêu cầu chức năng / phi chức năng / quy tắc nghiệp vụ), US (User Story), AC (Acceptance Criteria), MVP (Minimum Viable Product). Nghĩa đầy đủ ở [glossary.md](./glossary.md).

## 1. Mục đích của Skill (Skill Objective)

Skill này hướng dẫn AI Agent đóng vai **Product Owner / Business Analyst** viết **Giai đoạn 3 – Requirements** của TrekMate: biến phạm vi MVP (3 Scope) và đặc tả màn hình đã có thành **PRD** và **User Stories có Acceptance Criteria kiểm thử được**. Đầu ra là thứ agent code ở giai đoạn sau làm theo từng story, không phải đoán.

Skill gồm 2 module:

| Module | Chủ đề | Đầu ra trong `03-requirements/` |
|---|---|---|
| [requirements-prd.md](./requirements-prd.md) | PRD: FR, NFR, BR, vai trò, phạm vi | `prd.md` |
| [requirements-user-stories.md](./requirements-user-stories.md) | User Stories + AC, Product Backlog | `user-stories/us-0x-*.md`, `product-backlog.md` |

Quy tắc chung cho cả hai module nằm ở [requirements-contract.md](./requirements-contract.md). Hàng đợi câu hỏi của giai đoạn: `03-requirements/open-decisions.md` (mã `REQ-OPEN-nn`).

Khi chỉ cập nhật một phần: đổi một FR thì kiểm tra lại US và backlog liên quan; đổi một US thì kiểm tra lại FR nó truy về và ma trận truy vết.

---

## 2. Ngữ cảnh Cốt lõi & Đầu vào (Ground-Truth Context)

GĐ3 **đọc đầu ra** của GĐ1 và GĐ2, không đọc lại các skill giai đoạn trước để làm lại việc của chúng.

| Cần gì | Lấy ở đâu | Dùng thế nào |
|---|---|---|
| Phạm vi đã chốt, 4 luật, KPI, stack | `00-ai-harness/skill.md` §2–3 | Nguồn quyết định gốc, thẻ `[DEC: skill.md §n]` |
| Danh sách tính năng + ưu tiên MoSCoW | `01-discovery/05-mvp-moscow.md` §2 | Gốc của FR. Tính năng chưa có mã: GĐ3 cấp mã `F-Sn-nn` trong `prd.md` (xem module PRD) |
| Mục tiêu và chỉ số | `01-discovery/03-product-vision.md` §3 (O1–O5 và Key Results) | Gốc của NFR |
| Người dùng | `01-discovery/personas/*.md` (P1 = Persona 01 Sinh viên, P2 = Persona 02 Người đi làm) | Câu "Là… tôi muốn… để…" |
| Vấn đề | `01-discovery/02-problem-statement.md` | Mục tiêu bản phát hành trong PRD |
| Màn hình, actor, story ID, AC màn hình, `OPEN-xx` | `02-design-system/prototype-screens.md` §1.2, §2.1, §3.3, §5, §7, §9 | Screen ID, US ID, chữ hiển thị, câu hỏi còn mở |
| Component | `02-design-system/component-library-v2.md` | Tham chiếu trong US |
| Quyết định mới sau GĐ1 | `00-ai-harness/decision-log.md` nếu có | Thắng `skill.md` khi ghi sau |

### Kiểm tra đầu vào trước khi viết

1. Ghi trạng thái từng đầu vào (`DRAFT` / `APPROVED` / Chưa có) vào mục "Đầu vào đã dùng" của `03-requirements/README.md` (tạo nếu chưa có). Hiện toàn bộ `prototype-screens.md` đang `DRAFT`.
2. **Đầu vào DRAFT vẫn dùng được** để viết V1. FR truy về đầu vào DRAFT có mức tin cậy tối đa `trung bình`. Không khoá sprint (`committed`) khi phạm vi MVP chưa được PO duyệt; ghi `REQ-OPEN-nn`.
3. **Chưa có `prototype-screens.md`:** vẫn viết PRD. US dùng tên màn tạm, đánh dấu `⚠ màn hình tạm`, khuyến nghị chạy GĐ2 trước khi duyệt US. Không tự thiết kế màn hình.
4. **Chưa có danh sách tính năng có ưu tiên** (không có `05-mvp-moscow.md` hay tương đương): dừng và báo PO. Không có phạm vi thì không viết yêu cầu có trách nhiệm.

---

## 3. 4 Luật Ghìm Cương AI của GĐ3 (Hard Constraints)

1. **LUẬT 1 — Không sửa giai đoạn trước.** GĐ3 không sửa file trong `01-discovery/` hay `02-design-system/`, kể cả khi thấy lỗi. Lỗi được ghi vào `open-decisions.md` mục "Báo lại cho giai đoạn trước".
2. **LUẬT 2 — Truy vết được hoặc bị bỏ.** Mỗi FR truy về một tính năng `F-Sn-nn` hoặc một `[DEC]`; mỗi US truy về ít nhất một FR. Không truy được là ứng viên bị bỏ, không phải tính năng mới.
3. **LUẬT 3 — Không tự chốt câu hỏi mở.** `OPEN-xx` của GĐ2 và `REQ-OPEN-nn` của GĐ3 chỉ PO chốt. Agent viết AC theo một giả định `A-n` ghi rõ, gắn mã câu hỏi, để không chặn sprint.
4. **LUẬT 4 — Giữ chuẩn Vault.** Mọi file đầu ra có khối `> **Liên kết ngữ cảnh:**`, dòng "Từ viết tắt trong file", ít nhất một sơ đồ Mermaid, tiếng Việt kèm thuật ngữ Agile tiếng Anh trong ngoặc, không ghi họ tên thành viên nhóm (dùng vai trò).

### Mâu thuẫn ở đầu vào: hỏi PO, không tự sửa

| Loại | Ví dụ trong repo | Xử lý |
|---|---|---|
| Hai nguồn quyết định khác nhau | KPI "AI < 30s" (`skill.md`, O1) nhưng case study ghi 45 giây, `01-market-and-needs.md` ghi "30 đến 45 giây" | NFR dùng `[DEC]` (< 30s), ghi chú mâu thuẫn trong PRD §8, báo lại GĐ1 |
| Tên sản phẩm hoặc file không khớp | Design tokens ghi "SmartTrip Web"; link tới `design-tokens.md` trong khi file là `design-tokens-v2.md` | Dùng tên trong `skill.md`; liệt kê ở "Báo lại cho giai đoạn trước" |
| Tính năng trong MoSCoW không có màn hình, hoặc màn hình không phục vụ tính năng nào | | Ghi `REQ-OPEN-nn`, không tự thêm hay bỏ |
| Câu hỏi GĐ2 còn mở và chặn yêu cầu | `OPEN-01` quyền Trip Organizer/Member | Dùng giả định `A-n`, gắn `OPEN-01`; không tạo câu hỏi trùng |
| Chi tiết kỹ thuật đã lỗi thời trong nguồn | Tên model AI cụ thể | Không ghim tên model trong FR/NFR; ghi "mô hình Gemini (chốt khi tích hợp)" và tra tài liệu chính thức nếu cần |

---

## 4. Quy trình Thực thi của Agent (SOP)

```mermaid
flowchart LR
    A["Step 1: Kiem tra dau vao"] --> B["Step 2: Cap ma F-Sn-nn tu MoSCoW"]
    B --> C["Step 3: Viet PRD (FR, BR, NFR)"]
    C --> D["Step 4: Viet User Stories + AC theo Scope"]
    D --> E["Step 5: Product Backlog + ma tran truy vet"]
    E --> F["Step 6: Doi chieu + toi da 3 cau hoi cho PO"]
```

- **V1 làm sớm, cải thiện dần.** V1 được đánh giá theo mức hữu ích, không theo độ phủ. Chỉ viết chi tiết phạm vi Must Have; Should/Could là một dòng trong bảng FR với phạm vi `Sau MVP`.
- **Hỏi từ bằng chứng.** Chỉ hỏi khi chưa có câu trả lời trong vault, câu trả lời làm đổi kết luận, và không tự suy ra được. Sau V1 gửi tối đa **3 câu** ảnh hưởng lớn nhất; mỗi câu một quyết định, có 2–4 phương án và phương án khuyến nghị. Câu hỏi tốt ở GĐ3 là quy tắc nghiệp vụ code phải chọn một bên: giới hạn, quyền, hành vi khi lỗi, phạm vi sprint.
- **Sau mỗi vòng trả lời:** ghi câu trả lời vào `open-decisions.md` mục "Đã trả lời" (thẻ `[STK: PO, ngày]`); nếu là lựa chọn phạm vi thì đề xuất PO ghi vào `decision-log.md`. Chỉ sửa chủ đề bị ảnh hưởng, rồi chạy lại §5.

---

## 5. Các cặp cần đối chiếu (trước khi báo xong)

| Kiểm tra | Phải khớp |
|---|---|
| MoSCoW ↔ PRD | Mỗi tính năng Must Have có ít nhất một FR; mỗi FR truy về `F-Sn-nn` hoặc `[DEC]` |
| OKR ↔ NFR | Mỗi Key Result chất lượng của O1–O4 có NFR đo được |
| PRD ↔ User Stories | Mỗi FR Must có ít nhất một US; mỗi US phục vụ ít nhất một FR |
| Screens ↔ User Stories | Mỗi Screen ID `P0` xuất hiện trong ít nhất một US; trạng thái lỗi/rỗng/không có quyền của màn có AC tương ứng |
| Story map GĐ2 ↔ US | Mọi `US-<EPIC>-nn` trong `prototype-screens.md` §2.1 và §3.3 có mặt trong `user-stories/`, cùng ID |
| Quyền ↔ AC | Mỗi AC quyền khớp bảng vai trò trong PRD §3 |
| Backlog ↔ US | Mọi US Must nằm trong đúng một Sprint; phụ thuộc giữa US không bị đảo thứ tự |
| Mọi file ↔ `skill.md` §2–3 | 3 Scope, Won't Have, stack, 4 sprint |

---

## 6. Ranh giới

- Không viết code, không tạo file ngoài `03-requirements/` (trừ thêm thuật ngữ vào `00-ai-harness/glossary.md`).
- Không thiết kế cơ sở dữ liệu hay API chi tiết: đó là việc của `04-architecture/`. US chỉ ghi **thực thể nghiệp vụ** (Trip, Expense…) và hành vi; kiến trúc sẽ chuyển thành schema và endpoint.
- Không đổi phạm vi MVP, màn hình hay quyết định giai đoạn trước. Cần đổi thì ghi `REQ-OPEN-nn`.
- Giai đoạn kết thúc khi PRD và User Stories được PO duyệt (`APPROVED`), hoặc phần còn thiếu được PO chấp nhận để trống và ghi lý do trong `open-decisions.md`.

---

## 7. Cách Gọi Skill Này Trong IDE / AI Agent (Usage Commands)

```text
@workspace Đọc #requirements-skill.md, #requirements-contract.md và module liên quan
(#requirements-prd.md hoặc #requirements-user-stories.md).
Hãy đóng vai Product Owner thực thi [Step X] để tạo/cập nhật [tên file trong 03-requirements/],
tuân thủ 3 Scope, 4 luật GĐ3 và chuẩn Vault.
```

Ví dụ: "Thực thi Step 4 cho Scope 3, cập nhật `user-stories/us-05-budget-expense-vietqr.md`."
