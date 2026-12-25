---
topic: Database Schema (Firestore)
status: DRAFT
sources: [03-requirements/prd.md, 03-requirements/user-stories/us-01-auth-and-profile.md, 03-requirements/user-stories/us-02-ai-itinerary-generator.md, 03-requirements/user-stories/us-03-interactive-map-routing.md, 03-requirements/user-stories/us-04-group-task-checklist.md, 03-requirements/user-stories/us-05-budget-expense-vietqr.md, 03-requirements/open-decisions.md, 00-ai-harness/decision-log.md]
updated: 25/12/2026
---

> **Liên kết ngữ cảnh:** [Architecture Skill](../00-ai-harness/architecture-skill.md) | [Module Data Model](../00-ai-harness/architecture-data-model.md) | [Software Architecture](./software-architecture.md) | [API Spec](./api-spec.md) | [AI Contract](./ai-contract.md) | [PRD §3b](../03-requirements/prd.md) | [Decision Log](../00-ai-harness/decision-log.md)

# Thiết kế database — Cloud Firestore

**Từ viết tắt trong file:** US (User Story), BR / NFR (quy tắc nghiệp vụ / yêu cầu phi chức năng), VNĐ, `uid` (mã người dùng Firebase Auth), A-n (giả định), API (Express BE ghi qua Firebase Admin SDK). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- **16 collection** (9 gốc, 7 con của `trips`) phủ đủ 13 thực thể nghiệp vụ trong PRD §3b. `UserAccount` và `UserProfile` gộp vào `users/{uid}`.
- **Mọi thao tác ghi đi qua API Express** (Admin SDK, bỏ qua Rules) để kiểm BR và quyền một chỗ [DEC: DEC-04]. Client chỉ **đọc** Firestore, và chỉ đọc trực tiếp những gì cần realtime: `tasks`, `items`, `expenses`, thông tin chuyến.
- Quyền đọc dựa trên mảng `memberIds` trong document chuyến và custom claim `status == 'active'` trên ID token.
- Tiền là số nguyên VNĐ, ngày chuyến `YYYY-MM-DD` giờ Việt Nam (BR-04).

## 1. Cây collection

```text
users/{uid}                         UserAccount + UserProfile
otpCodes/{uid}                      OTP đang chờ xác minh (chỉ API)
invites/{code}                      Invite — tra theo mã khi mở link
aiRequests/{requestId}              AiPlanRequest + kết quả xem trước
aiUsage/{uid_yyyymmdd}              Đếm lượt AI theo ngày giờ VN (chỉ API)
planSamples/{hash}                  Lịch AI mẫu dùng chung giữa các chuyến (chỉ API)
adminAuditLogs/{logId}              AdminAuditLog (chỉ API)
geocodes/{hash}                     Vị trí địa điểm đã hỏi OpenStreetMap (chỉ API)
system/geocoder                     Giờ được gọi Nominatim lần kế (chỉ API)
trips/{tripId}                      Trip
  members/{uid}                     TripMember
  items/{itemId}                    ItineraryItem
  tasks/{taskId}                    Task
  comments/{commentId}              Comment (bình luận chuyến, đọc/ghi qua API)
  budget/main                       Budget (một document)
  expenses/{expenseId}              Expense
  settlements/latest                Settlement (bản mới nhất)
  payees/{uid}                      PayeeBankInfo của thành viên trong chuyến
```

```mermaid
erDiagram
    USERS ||--o{ TRIP_MEMBERS : "tham gia"
    TRIPS ||--|{ TRIP_MEMBERS : "co"
    TRIPS ||--o{ ITEMS : "lich trinh"
    TRIPS ||--o{ TASKS : "checklist"
    TRIPS ||--o| BUDGET : "han muc"
    TRIPS ||--o{ EXPENSES : "khoan chi"
    TRIPS ||--o| SETTLEMENT : "quyet toan"
    TRIPS ||--o{ INVITES : "loi moi"
    USERS ||--o{ AI_REQUESTS : "yeu cau"
    AI_REQUESTS }o--|| TRIPS : "cho chuyen"
    USERS ||--o{ AUDIT_LOGS : "admin thao tac"
```

## 2. Kiểu dùng chung

```ts
type Vnd = number;              // số nguyên VNĐ, > 0 với khoản chi và hạn mức (BR-04)
type IsoDate = string;          // 'YYYY-MM-DD', giờ Việt Nam
type HhMm = string;             // 'HH:mm'
type Timestamp = FirebaseFirestore.Timestamp;
type LatLng = { lat: number; lng: number };

type AccountStatus = 'pending' | 'active' | 'locked';
type AccountRole = 'user' | 'admin';
type TripRole = 'organizer' | 'member';
type TravelInterest = 'phuot' | 'nghi_duong' | 'am_thuc' | 'van_hoa';   // A-5
type Pace = 'thu_tha' | 'vua_phai' | 'day_dac';                          // A-5
type TaskStatus = 'todo' | 'in_progress' | 'done';
type BudgetCategory = 'transport' | 'lodging' | 'food' | 'reserve';
type ItemSource = 'ai' | 'manual';
```

## 3. Collection

### `users/{uid}` — UserAccount + UserProfile
- **US:** US-AUTH-01…07, US-SETUP-02, US-ADMIN-01 · **Ai ghi:** API

```ts
interface User {
  uid: string;
  email: string;
  displayName: string;          // 2–50 ký tự
  avatarUrl?: string;           // lý do: hiển thị trong chuyến nhóm
  phone?: string;               // tuỳ chọn; lý do: liên lạc trong nhóm (A-5)
  interests: TravelInterest[];  // đầu vào lịch AI (FR-14)
  pace?: Pace;
  status: AccountStatus;        // bản sao của custom claim, để Admin tìm kiếm
  role: AccountRole;            // bản sao của custom claim; chỉ API ghi (BR-12)
  lockedReason?: string;        // ≥ 10 ký tự (A-13)
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

Nguồn sự thật của `status` và `role` khi kiểm quyền là **custom claim** trên Firebase Auth; trường trong document chỉ để hiển thị và tìm kiếm. API cập nhật cả hai trong cùng thao tác.

### `otpCodes/{uid}` — OTP đăng ký
- **US:** US-AUTH-02, US-AUTH-03 · **Ai ghi:** API · Client không đọc

```ts
interface OtpCode {
  codeHash: string;             // băm của mã 6 chữ số, không lưu mã gốc
  expiresAt: Timestamp;         // +10 phút (A-2)
  attemptsLeft: number;         // 5 → 0 (A-2)
  lastSentAt: Timestamp;        // gửi lại sau 60 giây (A-2)
}
```

### `trips/{tripId}` — Trip
- **US:** US-TRIP-01…03, US-PLAN-01 · **Ai ghi:** API

```ts
interface Trip {
  id: string;
  name: string;                 // 1–80 ký tự
  destination: string;          // tên điểm đến, ví dụ "Hà Nội"
  startDate: IsoDate;
  endDate: IsoDate;             // ≥ startDate (BR-08)
  travelerCount: number;        // 1–20 (BR-08, A-3)
  organizerId: string;
  memberIds: string[];          // phi chuẩn hoá để truy vấn và Rules; ≤ 20 (A-4)
  shareCode?: string;           // mã link chỉ để xem (FR-34); tắt chia sẻ thì xoá trường này
  itineraryUpdatedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### `trips/{tripId}/members/{uid}` — TripMember
- **US:** US-TRIP-02, US-COLLAB-01, US-COLLAB-02 · **Ai ghi:** API

```ts
interface TripMember {
  uid: string;
  role: TripRole;
  displayName: string;          // bản chép từ users, làm mới khi người dùng sửa hồ sơ
  avatarUrl?: string;
  joinedAt: Timestamp;
}
```

### `invites/{code}` — Invite
- **US:** US-COLLAB-01 · **Ai ghi:** API

```ts
interface Invite {
  code: string;                 // ngẫu nhiên ≥ 16 ký tự, dùng cho cả link và QR
  tripId: string;
  createdBy: string;
  status: 'active' | 'revoked' | 'expired';
  expiresAt: Timestamp;         // +7 ngày (A-4)
  createdAt: Timestamp;
}
```

Đặt ở gốc để tra theo mã mà không cần biết `tripId`. Người mở link chỉ thấy tên chuyến qua API, không đọc trực tiếp.

### `trips/{tripId}/items/{itemId}` — ItineraryItem
- **US:** US-PLAN-01, US-PLAN-02, US-PLAN-03 · **Ai ghi:** API

```ts
interface ItineraryItem {
  id: string;
  day: number;                  // 1..số ngày của chuyến
  order: number;                // thứ tự trong ngày, bắt đầu từ 0
  startTime?: HhMm;
  durationMin?: number;
  title: string;                // tên hoạt động
  placeName?: string;
  placeId?: string;             // osm-<node|way|relation>-<id> hoặc ov-<id> (Overture, DEC-19), chỉ có khi đã xác minh
  location?: LatLng;            // chỉ từ OpenStreetMap; trống → "Chưa có vị trí" (BR-11)
  verified: boolean;            // server gán; true khi có placeId + location
  placeChecked?: boolean;       // server gán; true khi đã hỏi OpenStreetMap xong, dù có thấy hay không
  estimatedCost?: Vnd;          // không cộng vào đã chi (BR-03)
  source: ItemSource;
  aiRequestId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### `trips/{tripId}/tasks/{taskId}` — Task
- **US:** US-COLLAB-03, US-COLLAB-04 · **Ai ghi:** API · **Realtime:** client lắng nghe (NFR-09)

```ts
interface Task {
  id: string;
  title: string;                // 1–120 ký tự
  description?: string;         // ≤ 1000 ký tự
  assigneeId?: string;          // phải là thành viên hiện tại (BR-09)
  dueDate?: IsoDate;
  status: TaskStatus;
  createdBy: string;
  updatedBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### `trips/{tripId}/comments/{commentId}` — Bình luận chuyến đi (F-S2-07, DEC-21)
- **US:** F-S2-07 · **Ai ghi:** API · **Client đọc:** qua API (`GET /trips/:tripId/comments`), không sửa `firestore.rules`

```ts
interface Comment {
  id: string;
  authorId: string;             // uid lấy từ ID token, không nhận từ client
  text: string;                 // 1–500 ký tự
  createdAt: Timestamp;
}
```

### `trips/{tripId}/budget/main` — Budget
- **US:** US-BUDGET-01, US-BUDGET-02 · **Ai ghi:** API

```ts
interface Budget {
  total: Vnd;                                      // > 0, tổng nhóm (A-9)
  ratios: Record<BudgetCategory, number>;          // phần trăm nguyên, tổng = 100; mặc định 30/30/25/15 (BR-01)
  allocations: Record<BudgetCategory, Vnd>;        // dẫn xuất: làm tròn xuống, dư cộng vào reserve (BR-01)
  updatedAt: Timestamp;
}
```

### `trips/{tripId}/expenses/{expenseId}` — Expense
- **US:** US-BUDGET-02, US-BUDGET-03 · **Ai ghi:** API · **Realtime:** client lắng nghe

```ts
interface Expense {
  id: string;
  amount: Vnd;                  // > 0 (BR-04)
  description: string;          // 1–120 ký tự
  date: IsoDate;
  category: BudgetCategory;
  payerId: string;              // thành viên hiện tại (BR-09)
  sharerIds: string[];          // ≥ 1, đều là thành viên (BR-09)
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### `trips/{tripId}/settlements/latest` — Settlement
- **US:** US-BUDGET-04, US-BUDGET-05 · **Ai ghi:** API

```ts
interface Settlement {
  computedAt: Timestamp;
  status: 'valid' | 'stale';     // stale khi có khoản chi thêm/sửa/xoá sau computedAt (BR-06)
  balances: { uid: string; paid: Vnd; owed: Vnd; diff: Vnd }[];
  transfers: { fromUid: string; toUid: string; amount: Vnd }[];   // không có khoản 0 ₫ (BR-05)
}
```

### `trips/{tripId}/payees/{uid}` — PayeeBankInfo
- **US:** US-BUDGET-05 · **Ai ghi:** API (chủ thông tin tự nhập, A-12)

```ts
interface PayeeBankInfo {
  bankBin: string;              // mã ngân hàng theo danh sách NAPAS
  accountNo: string;
  accountName: string;          // lý do thu: sinh VietQR (FR-30)
  updatedAt: Timestamp;
}
```

Chính chủ đọc trực tiếp trong chuyến. API kiểm quyền xem theo khoản chuyển ở US-BUDGET-05-AC06 [PROP].

### `aiRequests/{requestId}` — AiPlanRequest
- **US:** US-PLAN-01, US-SETUP-03 · **Ai ghi:** API · Chi tiết ở [ai-contract.md](./ai-contract.md)

```ts
interface AiPlanRequest {
  id: string;
  uid: string;
  tripId: string;
  inputHash: string;            // băm đầu vào đã chuẩn hoá, dùng cache 24 giờ (US-SETUP-03-AC03)
  input: AiPlanInput;           // định nghĩa ở ai-contract.md §3
  status: 'running' | 'succeeded' | 'failed' | 'applied';
  errorCode?: string;
  model: string;                // giá trị GEMINI_MODEL lúc gọi
  promptVersion: string;
  durationMs?: number;
  preview?: AiPlanPreview;      // kết quả đã xác minh, chờ người dùng Áp dụng (FR-15)
  createdAt: Timestamp;
  appliedAt?: Timestamp;
  cachedFrom?: string;         // id của đề xuất đã áp dụng khi mở lại
  cacheOriginAt?: Timestamp;   // mốc gốc của cache 24 giờ
}
```

### `aiUsage/{uid_yyyymmdd}` — đếm lượt AI
- **US:** US-SETUP-03, US-PLAN-01-AC05 · **Ai ghi:** API (transaction)

```ts
interface AiUsage { uid: string; day: IsoDate; count: number }   // ≤ 5 / ngày giờ VN (A-14)
```

### `planSamples/{hash}` — lịch mẫu (F-S2-04, DEC-22)
- **Ai ghi:** API, sau khi Gemini tạo lịch thành công

```ts
interface PlanSample {           // khoá: băm khu vực + số ngày + nhịp độ + sở thích; lịch mới thay lịch cũ
  id: string;
  group: string;                 // "hue|4": khu vực và số ngày
  pace: Pace; interests: TravelInterest[];
  rows: Activity[];              // estimatedCost tính cho một người
  createdAt: Timestamp;          // dùng trong 90 ngày
}
```

Không có người tạo hay chuyến đi. Lịch có ghi chú, ngân sách hoặc điểm đến tự đặt không được lưu.

### `geocodes/{hash}` và `system/geocoder` — tìm vị trí (DEC-15)
- **US:** US-PLAN-01, US-PLAN-03 · **Ai ghi:** API · Cách dùng ở [ai-contract.md](./ai-contract.md) §5

```ts
interface Geocode {              // khoá: băm tên địa điểm + điểm đến
  place: { placeId: string; location: LatLng } | null;   // null: đã hỏi, không thấy đúng nơi
  checkedAt: Timestamp;          // dùng lại 180 ngày nếu thấy, 30 ngày nếu không
}
interface GeocoderGate { nextAt: number }                // mili giây; giữ nhịp 1 lượt mỗi giây cho mọi máy chủ
```

Không có thông tin người dùng hay chuyến đi trong hai collection này.

### `adminAuditLogs/{logId}` — AdminAuditLog
- **US:** US-ADMIN-01, US-ADMIN-02 · **Ai ghi:** API

```ts
interface AdminAuditLog {
  id: string;
  actorUid: string;
  targetUid: string;
  action: 'lock' | 'unlock';
  reason: string;
  result: 'ok' | 'email-failed';   // email lỗi không huỷ thao tác khoá (BR-10)
  createdAt: Timestamp;
}
```

## 4. Truy vấn và index

| Màn hình / API | Truy vấn | Index |
|---|---|---|
| USER-01 Chuyến của tôi | `trips` where `memberIds` array-contains uid, order by `startDate` desc | Composite: `memberIds` (array-contains) + `startDate` desc |
| TRIP-04 Lịch trình | `trips/{id}/items` order by `day`, `order` | Composite: `day` asc + `order` asc |
| TRIP-09 Checklist | `trips/{id}/tasks` order by `createdAt` | Single-field (mặc định) |
| TRIP-01 Bình luận | `trips/{id}/comments` order by `createdAt` desc, limit 50 | Single-field (mặc định) |
| BUD-03 Khoản chi | `trips/{id}/expenses` order by `date` desc | Single-field (mặc định) |
| ADMIN-02 Tìm tài khoản | `users` where `email` == q hoặc `displayName` >= q | Single-field (mặc định) |
| Giới hạn lượt AI | get `aiUsage/{uid_yyyymmdd}` | — |
| Cache AI | Truy vấn `aiRequests` theo `tripId`, lọc người tạo, trạng thái, đầu vào và hạn 24 giờ trong transaction | Single-field `tripId`. Theo dõi số lượt đọc khi lịch sử dài |

## 5. Ma trận quyền (đặc tả Security Rules)

Client **không có quyền ghi** collection nào; mọi ghi qua API (Admin SDK). Bảng dưới là quyền **đọc** của client và quyền ghi mà API phải tự kiểm. "Active" nghĩa là token có claim `status == 'active'`.

| Collection | Đọc từ client | Ghi qua API — ai được | Điều kiện thêm |
|---|---|---|---|
| `users/{uid}` | chính chủ (active hoặc pending) | chính chủ sửa hồ sơ, sở thích; Admin sửa `status` | `role`, `status` chỉ Admin hoặc luồng OTP |
| `otpCodes` | ✗ | luồng đăng ký / xác minh | — |
| `trips/{id}` | active và uid ∈ `memberIds` | Organizer sửa; User tạo | `organizerId`, `memberIds`, `shareCode` chỉ API đặt. Người có link chia sẻ xem qua API `GET /shared/:code` |
| `members` | active và thành viên | API khi tạo chuyến, tham gia | không trùng thành viên (FR-21) |
| `invites` | ✗ (xem qua API) | Organizer tạo, thu hồi | hết hạn 7 ngày (A-4) |
| `items` | active và thành viên | Organizer (A-1) | BR-11: `location` chỉ từ OpenStreetMap |
| `tasks` | active và thành viên | thành viên tạo; sửa nếu là người tạo, người được giao, hoặc Organizer (A-1) | BR-09 |
| `comments` | ✗ (đọc qua API `GET /trips/:tripId/comments`) | thành viên viết; người viết hoặc Organizer xoá | F-S2-07, DEC-21; không trả ở `/shared/:code` |
| `budget` | active và thành viên | Organizer (A-9) | tổng tỷ lệ = 100 |
| `expenses` | active và thành viên | thành viên tạo; người tạo hoặc Organizer sửa, xoá (A-10) | BR-04, BR-09; đánh dấu settlement `stale` (BR-06) |
| `settlements` | active và thành viên | thành viên bấm tính (A-11) | BR-05 |
| `payees` | [PROP] active, thành viên và chính chủ. Người khác xem theo khoản chuyển qua API | chính chủ | — |
| `aiRequests` | ✗ (xem qua API) | Organizer của chuyến | giới hạn lượt |
| `aiUsage` | ✗ | API | transaction |
| `planSamples` | ✗ (xem qua API) | API | Organizer của chuyến cùng khu vực, số ngày xem được |
| `geocodes`, `system` | ✗ | API | `system/geocoder` ghi bằng transaction |
| `adminAuditLogs` | ✗ (xem qua API) | Admin | — |

Mẫu Rules cho collection con của chuyến (GĐ4 viết đầy đủ và test bằng Emulator):

```text
function isActive() { return request.auth != null && request.auth.token.status == 'active'; }
function isMember(tripId) {
  return isActive() && request.auth.uid in get(/databases/$(database)/documents/trips/$(tripId)).data.memberIds;
}
match /trips/{tripId} {
  allow read: if isActive() && request.auth.uid in resource.data.memberIds;
  allow write: if false;
  match /{sub=**} { allow read: if isMember(tripId); allow write: if false; }
}
```

## 6. Dữ liệu dẫn xuất

| Trường | Tính khi nào | Ai tính |
|---|---|---|
| `Budget.allocations` | Mỗi lần đặt hoặc sửa hạn mức, tỷ lệ | API (BR-01) |
| `Settlement.status = 'stale'` | Mỗi lần thêm, sửa, xoá khoản chi | API trong cùng batch ghi (BR-06) |
| `TripMember.displayName`, `avatarUrl` | Người dùng sửa hồ sơ | API cập nhật mọi chuyến người đó thuộc về |
| Tổng đã chi, tỷ lệ sử dụng | Khi hiển thị | Client tính từ `expenses` realtime (không lưu) |
| `ItineraryItem.verified` | Sau khi có lịch AI, tìm dần; về `false` khi sửa địa điểm | API sau khi đối chiếu OpenStreetMap |

## 7. Vòng đời và xoá dữ liệu

- Xoá chuyến (Organizer, DEC-23): `DELETE /trips/:tripId` thực hiện theo thứ tự sau. Giữ document chuyến với `memberIds = [organizerId]`, bỏ `shareCode` và đặt `deleting: true` để chặn mở lại link hoặc tham gia bằng lời mời. Dọn `invites`, `aiRequests` theo `tripId` rồi dùng `listCollections()` và `recursiveDelete` cho từng collection con. Nếu lỗi ở bước này, Organizer có thể xoá lại. Khi dọn thành công, xoá document chuyến rồi dọn thêm một lượt để xử lý ghi muộn. Các collection con hiện có gồm `members`, `items`, `tasks`, `comments`, `budget`, `expenses`, `settlements`, `payees`.
- Rời chuyến và mời thành viên ra (DEC-24): `DELETE /trips/:tripId/members/:uid` chạy trong một transaction: chặn nếu là Organizer hoặc còn tên trong `expenses` (`payerId`/`sharerIds`); ngược lại bỏ `uid` khỏi `memberIds`, xoá `members/{uid}` và `payees/{uid}`, đặt `assigneeId = null` ở `tasks` đang giao cho `uid`, đánh dấu `settlements/latest` là `stale` nếu có, và khi Organizer mời người khác ra thì chuyển mọi `invites` đang `active` của chuyến sang `revoked`. Giữ nguyên `comments` cũ (đọc ra tên "Thành viên").
- Khoá tài khoản không xoá dữ liệu; mở khoá trả lại quyền như cũ.
- `otpCodes/{uid}` xoá ngay sau khi xác minh thành công.
- `aiRequests` giữ 30 ngày cho thống kê NFR-01, NFR-06 `[PROP]`.

## 8. Dữ liệu seed và test

- Seed cho Emulator: 1 Admin, 4 User active (nhóm 4 người của Persona P1), 1 User pending, 1 User locked; 1 chuyến Hà Nội 4 ngày có lịch trình, 6 task, hạn mức 14.000.000 ₫ và 8 khoản chi.
- File seed: `apps/api/seed/*.json`, script `npm run seed` (GĐ4 viết).

## Giả định

Dùng A-1 (quyền trong chuyến), A-2 (OTP), A-3 (trường chuyến), A-4 (lời mời), A-5 (hồ sơ), A-9…A-14 trong [open-decisions.md](../03-requirements/open-decisions.md). Khi PO trả lời, sửa ràng buộc và ma trận quyền tương ứng.

## Bàn giao

- **GĐ4:** khối `ts` → `packages/shared/src/types/`; Zod schema cùng chỗ; `firestore.rules` + test Emulator cho mỗi dòng ma trận quyền; `firestore.indexes.json` từ §4; seed từ §8.

## Ghi chú triển khai [PROP]

- Rules kiểm tra cả claim và trạng thái hiện tại trong `users/{uid}` khi đọc chuyến hoặc dữ liệu con. Cách này chặn việc đọc trong lúc token cũ chưa hết hạn sau thao tác khoá. Dự trù thêm lượt đọc hồ sơ khi tính chi phí Firestore.
- Người dùng chọn JPG, PNG hoặc WebP tối đa 2 MB. Trình duyệt chuyển ảnh thành JPEG, cạnh dài tối đa 192 px. Bản thử lưu data URL giới hạn 80.000 ký tự trong trường `avatarUrl`. Chỉ sao chép tên và ảnh sang hồ sơ thành viên, giữ số điện thoại trong hồ sơ riêng.
- Việc khoá dùng hai dịch vụ Auth và Firestore. Khi một dịch vụ bị gián đoạn, cần kiểm tra lại trạng thái trên cả hai trước khi thử lại. Firestore ghi trạng thái và nhật ký trong cùng batch. Gửi email thất bại vẫn giữ thay đổi đã ghi.
