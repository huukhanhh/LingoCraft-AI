> **Liên kết ngữ cảnh:** [UI/UX Skill](../00-ai-harness/ui-ux-skill.md) | [Design Tokens](./design-tokens-v2.md) | [Screens](./prototype-screens.md) | [Product Backlog](../03-requirements/product-backlog.md)

# Component Library — TrekMate

Đặc tả component tái sử dụng cho web responsive. Tên component là đề xuất; implementation cụ thể cần theo framework đã được nhóm chốt. Mọi giao diện dùng token ngữ nghĩa thay vì mã màu cứng và ưu tiên component có sẵn trong thư viện.

## 1. Cấu trúc

```mermaid
graph TD
    T[Design Tokens] --> P[Primitive Components]
    P --> F[Trip Request Form]
    P --> A[Activity Card]
    P --> D[Day Itinerary]
    P --> B[Budget Summary]
    F --> S[Trip Builder Screens]
    A --> S
    D --> S
    B --> S
```

## 2. Primitives

### `Button`

- Variants: `primary`, `secondary`, `tertiary`, `danger`.
- States: default, hover, focus-visible, disabled, loading.
- Dùng `<button>` thật; không cho phép gửi lặp khi đang xử lý.
- Có nhãn nêu hành động; không dùng icon đơn độc nếu không có accessible name.

### `TextField` / `DateField` / `NumberField`

- Nhãn hiển thị cố định, giá trị ví dụ không thay thế label.
- Lỗi gắn với trường bằng `aria-describedby`, thông báo rõ cách khắc phục.
- Ngày đi/ngày về phải kiểm tra thứ tự hợp lệ; số người và ngân sách có min/max được đặc tả.
- Không xóa giá trị hợp lệ khi validate trường khác thất bại.

### `Select` / `Chip`

- Dùng chọn sở thích, phương tiện hoặc nhịp độ chuyến đi.
- Hỗ trợ bàn phím, focus rõ, selected state đọc được bởi screen reader.
- Chip có thể bỏ chọn và không truyền tải trạng thái chỉ bằng màu sắc.

### `Alert` / `Toast` / `Dialog`

- `Alert` cho lỗi cần hành động; `Toast` chỉ cho thông báo ngắn không quan trọng.
- `Dialog` dùng để xác nhận bỏ thay đổi hoặc xóa kế hoạch; focus được quản lý và trả về vị trí trước đó khi đóng.

## 3. Domain components

### `TripRequestForm`

Thu thập điểm đến, ngày/thời lượng, số người, ngân sách, sở thích và nhịp độ. Cho phép bỏ trống trường tùy chọn, tóm tắt đầu vào và thông báo dữ liệu chưa hoàn chỉnh trước khi tạo lịch trình.

### `ItineraryDay`

Hiển thị ngày, hoạt động theo thứ tự, khoảng thời gian, khu vực và khoảng di chuyển nếu có. Có thông báo khi thời gian bị chồng lấn; không tự thay đổi thứ tự hoặc dữ liệu người dùng đã nhập.

### `ActivityCard`

Hiển thị tên, mô tả ngắn, thời lượng, địa chỉ/khu vực và chi phí nếu có. Gắn nhãn nguồn/độ tin cậy cho dữ liệu ngoài; menu hành động có sửa, thay, xóa.

### `BudgetSummary`

Phân biệt tổng do người dùng nhập, tổng khoản có giá, khoản ước tính và khoản chưa có dữ liệu. Không hiển thị tổng như con số chính xác nếu còn khoản chưa xác minh.

### `ItineraryStatus`

Phân biệt bản nháp, đang tạo, đã lưu và lỗi. Khi AI/API lỗi, thông báo phần nào chưa hoàn thành và giữ dữ liệu người dùng.

### `SourceFreshness`

Hiển thị nguồn và thời điểm cập nhật bên cạnh dữ liệu giá/giờ/đường đi. Nếu thiếu nguồn hoặc quá cũ, hiện rõ “Chưa xác minh” thay vì tự tạo giá trị hoặc độ tin cậy.

### Component đã có trong code

| Component | File trong `apps/web/src/` | Dùng khi |
|---|---|---|
| `ActionForm` | `components/ui.tsx` | Mọi form lưu qua API. `inline` cho form mở ngay tại thẻ: focus vào ô đầu, đóng thì về nút đã mở |
| `Menu` | `components/Menu.tsx` | Thao tác phụ của một thẻ (nút ⋯) |
| `Icon`, `Avatar`, `Loading`, `Notice`, `Field` | `components/Icon.tsx`, `components/ui.tsx` | Thành phần nhỏ dùng chung |
| `BudgetLevel` | `components/BudgetLevel.tsx` | Mức đã chi so với hạn mức, đổi màu theo BR-02 |
| `DayPicker`, `DayMap`, `ActivityDetails` | `pages/trip/` | Chọn ngày, bản đồ một ngày, nội dung một hoạt động |

Class dùng chung (`.card`, `.list`, `.timeline`, `.tabs`, `.pills`) nằm ở `styles/index.css`.

## 4. Responsive và accessibility

- Desktop: có thể đặt form và bản xem trước hai cột; giữ nội dung trong chiều rộng đọc hợp lý.
- Tablet/mobile: xếp một cột; actions không phụ thuộc hover; menu không bị cắt khỏi viewport.
- Dùng semantic headings, landmarks, labels và danh sách có thứ tự cho hoạt động theo ngày.
- Mọi thao tác có thể dùng bàn phím; focus không bị che và thứ tự tab theo luồng đọc.
- Kiểm tra ở độ phóng đại 200%, tương phản và chế độ giảm chuyển động.

## 5. Vibe Coding Skill — TrekMate

### 5.1. Mục tiêu

Quy chuẩn hóa quy trình sử dụng AI hỗ trợ lập trình (**Vibe Coding**) cho dự án **TrekMate**, đảm bảo code sinh ra đồng nhất với Design Tokens, tuân thủ Component Library, sạch, dễ bảo trì và xử lý minh bạch dữ liệu du lịch/AI.

### 5.2. Nguyên tắc cốt lõi khi prompting (Context-First)

- Luôn đính kèm ngữ cảnh từ `design-tokens-v2.md` và `component-library-v2.md` trước khi yêu cầu AI viết code giao diện.
- Không hard-code giá trị giao diện; sử dụng semantic tokens, Light/Dark mode, thang khoảng cách bội số 4px và 6 cấp typography đã định nghĩa.
- Ưu tiên lắp ghép từ các primitive (`Button`, `TextField`, `DateField`, `NumberField`, `Select`, `Chip`, `Alert`, `Toast`, `Dialog`) thay vì tạo component mới trùng lặp.

### 5.3. Quy trình 4 bước

1. **Định nghĩa phạm vi nhỏ (Atomic Task):** Chia tính năng thành từng khối nhỏ, ví dụ chỉ làm `TripRequestForm`, `ActivityCard` hoặc `BudgetSummary`.
2. **Sinh khung giao diện và trạng thái:** Yêu cầu code đầy đủ các trạng thái bắt buộc: `default`, `hover`, `focus-visible`, `disabled`, `loading`, `error` và `empty`.
3. **Kiểm tra Accessibility và Responsive:** Rà soát `aria-describedby`, điều hướng bàn phím, chiều cao nút tối thiểu 44px, tương phản WCAG AA, `prefers-reduced-motion`, Desktop hai cột và Mobile/Tablet một cột.
4. **Review và Commit:** Đọc hiểu toàn bộ code AI sinh ra, loại bỏ code thừa và kiểm tra tính nhất quán với nghiệp vụ TrekMate trước khi commit.

### 5.4. TrekMate Guardrails

- Tách bạch khoản có giá thật, khoản ước tính và khoản chưa xác định trong `BudgetSummary`.
- Dữ liệu lịch trình hoặc giá cả từ AI/người ngoài phải đi kèm `ItineraryStatus`, nhãn độ tin cậy và thời điểm cập nhật.
- Nếu thiếu nguồn hoặc dữ liệu quá cũ, `SourceFreshness` phải hiển thị rõ **“Chưa xác minh”** thay vì tự tạo độ tin cậy.
- Khi API tạo lịch trình thất bại hoặc validate một trường bị lỗi, tuyệt đối không làm mất dữ liệu hợp lệ người dùng đã nhập.
