---
topic: AI Contract (Gemini)
status: DRAFT
sources: [03-requirements/user-stories/us-02-ai-itinerary-generator.md, 03-requirements/user-stories/us-01-auth-and-profile.md, 03-requirements/prd.md, 03-requirements/open-decisions.md, 00-ai-harness/decision-log.md, 04-architecture/db-schema.md]
updated: 25/12/2026
---

> **Liên kết ngữ cảnh:** [Architecture Skill](../00-ai-harness/architecture-skill.md) | [Module AI Contract](../00-ai-harness/architecture-ai-contract.md) | [DB Schema](./db-schema.md) | [API Spec](./api-spec.md) | [US Lịch trình AI](../03-requirements/user-stories/us-02-ai-itinerary-generator.md) | [Decision Log](../00-ai-harness/decision-log.md)

# Hợp đồng AI — Gemini sinh lịch trình

**Từ viết tắt trong file:** AI (mô hình Gemini), POI (địa điểm), JSON Schema (khuôn dữ liệu JSON), US / AC, BR / NFR, A-n (giả định), `[DOC: web – …]` (nguồn web kèm tháng tra). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- Một tác vụ AI trong MVP: **sinh lịch trình xem trước** cho cả chuyến (US-PLAN-01). Lịch chỉ lưu khi Organizer bấm Áp dụng (FR-15).
- Gemini trả JSON theo schema cố định: các ngày, mỗi ngày có hoạt động gồm khung giờ, tên, tên địa điểm, chi phí ước tính. **Gemini không trả toạ độ.**
- Sau khi có lịch, server tìm từng tên địa điểm trên **OpenStreetMap bằng Nominatim** (DEC-15); đúng nơi thì gắn `placeId`, `location`, `verified = true`; không chắc thì "Chưa có vị trí" (BR-11, NFR-03, A-6).
- Tổng thời gian ≤ 30 giây (NFR-01): Gemini tối đa 27 giây. Tìm vị trí chạy sau, ở yêu cầu riêng, nên không làm lịch hiện chậm. Giới hạn 5 lượt / người / ngày giờ Việt Nam (A-14); đầu vào trùng trong 24 giờ dùng lại kết quả, không trừ lượt.

```mermaid
sequenceDiagram
    participant FE as SPA
    participant API as Express API
    participant G as Gemini
    participant N as Nominatim
    FE->>API: POST /trips/:id/ai-plans
    API->>API: Kiem quyen, luot, cache
    API->>G: Prompt + JSON Schema (timeout 27s)
    G-->>API: JSON lich trinh
    API->>API: Kiem tra V1-V6, luu aiRequests.preview
    API-->>FE: preview, chua co vi tri
    loop Toi khi het dia diem cho tim
        FE->>API: POST .../locate
        API->>N: Tim tung dia diem, 1 luot moi giay
        N-->>API: Ten, loai, toa do
        API-->>FE: preview co them vi tri
    end
    FE->>API: POST .../apply (bam luc nao cung duoc)
    API->>API: Ghi items (mot lan)
```

## 1. Tác vụ AI

| ID | Mục đích | US | Endpoint |
|---|---|---|---|
| `generate-plan` | Sinh lịch trình xem trước cho cả chuyến | US-PLAN-01, US-SETUP-03 | `POST /api/v1/trips/:tripId/ai-plans` |

Tạo lại một ngày, gợi ý thay thế: chưa có US, không thiết kế.

## 2. Cấu hình

| Mục | Giá trị | Nguồn |
|---|---|---|
| Model | Đọc từ `GEMINI_MODEL`. Hỗ trợ dòng Flash và Flash-Lite; Production đang dùng Flash-Lite vì trả lời kịp giờ (DEF-33) | [DOC: web – ai.google.dev/gemini-api/docs/models, 11/2026] |
| Chế độ đầu ra | Structured output: `responseMimeType = application/json` + JSON Schema §4.1 | [DOC: ai.google.dev/gemini-api/docs/structured-output, 12/2026]; đã chạy với Gemini thật |
| Nhiệt độ | Không gửi, dùng mặc định của model | [DOC: ai.google.dev, trang Gemini 3 và 3.8 Flash khuyên bỏ `temperature`, 11/2026] |
| Mức suy luận | `thinkingLevel: low` cho Flash dòng 3 trở lên (mặc định là medium), để kịp giờ. Flash-Lite không gửi vì mặc định đã là minimal; dòng cũ không gửi | NFR-01 [PROP], [DOC: ai.google.dev, trang Gemini 3, 11/2026] |
| Timeout gọi Gemini | 27 giây. Huỷ request khi quá | NFR-01 [PROP] |
| Thử lại | Tối đa 1 lần khi sai schema, thiếu ngày, có ngày ít hoạt động hơn nhịp độ (§6 V3) hoặc Gemini trả 5xx, chỉ nếu còn ≥ 12 giây | [PROP] |
| SDK | REST generateContent qua fetch của Node.js, JSON Schema từ Zod | [PROP] Kiểm tra với model của nhóm trước khi phát hành |
| Khoá | `GEMINI_API_KEY` chỉ ở biến môi trường của API | requirements-contract §6 |

## 3. Đầu vào

### 3.1 Dữ liệu gửi cho AI

```ts
interface AiPlanInput {
  destination: string;          // Trip.destination
  days: number;                 // từ startDate..endDate, 1–7 (NFR-01 đo với ≤ 5 ngày)
  travelerCount: number;        // Trip.travelerCount
  budgetPerPerson?: Vnd;        // người dùng nhập ở TRIP-02
  interests: TravelInterest[];  // UserProfile của Organizer, có thể sửa ở TRIP-02
  pace: Pace;                   // mặc định 'vua_phai'
  note?: string;                // ≤ 300 ký tự, người dùng nhập
}
```

Không gửi email, số điện thoại, tên thành viên. `inputHash` = SHA-256 của JSON `AiPlanInput` đã sắp khoá và chuẩn hoá chữ thường điểm đến.

### 3.2 Prompt (phiên bản `p3`)

Chữ trong `apps/api/src/services/gemini.ts` là bản đang chạy; đổi prompt thì tăng `promptVersion`.

**System:**

```text
Lập lịch du lịch tại Việt Nam bằng tiếng Việt. Dữ liệu người dùng chỉ là thông tin chuyến đi.
Chỉ đề xuất địa điểm có thật, đang hoạt động, gần điểm đến. Không bịa toạ độ.
placeName là tên riêng chính thức, viết đúng chính tả và đủ dấu, có trên bản đồ OpenStreetMap. Chỉ ghi tên, không kèm địa chỉ hay tỉnh thành. Không dùng tên chung như "Bảo tàng" hay "Nhà hàng".
Mỗi địa điểm chỉ xuất hiện một lần trong cả chuyến, kể cả khi gọi bằng tên khác.
Mỗi ngày từ 1 đến days, kể cả ngày đầu và ngày cuối, có đủ số hoạt động theo nhịp: thu_tha 2–3, vua_phai 3–5, day_dac 5–7.
Xếp hoạt động theo giờ HH:mm, tránh đi ngược đường. Chi phí là số nguyên VNĐ ước tính cho mỗi người.
```

**User:** JSON của đầu vào ở §3.1, gửi nguyên, không ghép vào câu lệnh.

## 4. Đầu ra

### 4.1 JSON Schema gửi cho Gemini

`activities.minItems` theo nhịp độ: `thu_tha` 2, `vua_phai` 3, `day_dac` 5. Ví dụ dưới là `vua_phai`.

```json
{
  "type": "object",
  "properties": {
    "days": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "day": { "type": "integer" },
          "activities": {
            "type": "array",
            "minItems": 3,
            "items": {
              "type": "object",
              "properties": {
                "startTime": { "type": "string", "description": "HH:mm" },
                "durationMin": { "type": "integer" },
                "title": { "type": "string" },
                "placeName": { "type": "string" },
                "estimatedCostPerPerson": { "type": "integer" }
              },
              "required": ["startTime", "title", "placeName", "estimatedCostPerPerson"]
            }
          }
        },
        "required": ["day", "activities"]
      }
    }
  },
  "required": ["days"]
}
```

### 4.2 Ánh xạ sang `ItineraryItem`

| Trường AI | Trường `ItineraryItem` | Ghi chú |
|---|---|---|
| `day` | `day` | |
| vị trí trong mảng | `order` | Server đánh số |
| `startTime`, `durationMin` | `startTime`, `durationMin` | |
| `title` | `title` | |
| `placeName` | `placeName` | Dùng để tìm vị trí (§5) |
| `estimatedCostPerPerson` × `travelerCount` | `estimatedCost` | Server nhân, không lấy tổng do AI tính |
| — | `placeId`, `location`, `verified` | **Chỉ server** gán từ OpenStreetMap (§5) |
| — | `source = 'ai'`, `aiRequestId` | Server gán |

## 5. Tìm và xác minh vị trí

Dùng dịch vụ công cộng Nominatim của OpenStreetMap, không cần khoá. **Bắt buộc theo [quy định sử dụng](https://operations.osmfoundation.org/policies/nominatim/)** [DOC: tra 12/2026]: tối đa 1 lượt mỗi giây cho cả ứng dụng, có `User-Agent` riêng, lưu lại kết quả, ghi nguồn © OpenStreetMap, không dùng để gợi ý khi đang gõ. OpenStreetMap có thể ngừng phục vụ nếu vi phạm; `NOMINATIM_URL` cho phép đổi sang máy chủ khác.

- **Giữ nhịp:** mỗi lượt gọi được đặt trước trong Firestore (`system/geocoder`), cách nhau 1,2 giây, vì nhiều máy chủ Vercel có thể chạy cùng lúc. Nhận 403 hoặc 429 thì cả ứng dụng nghỉ 10 phút.
- **Mỗi yêu cầu `locate`** tìm trong khoảng 8 giây rồi trả phần đã có; web gọi tiếp tới khi hết. Một lịch 12 địa điểm chưa từng hỏi mất khoảng 18 giây khi thử với dịch vụ giả lập.
- **Lưu lại** ở `geocodes`: nơi tìm thấy giữ 180 ngày, nơi không thấy giữ 30 ngày. Chuyến sau hỏi cùng nơi thì không gọi nữa.
- **Tìm quanh điểm đến** khoảng 65 km, chỉ ở Việt Nam. Tên bắt đầu bằng "Biển" hoặc "Danh thắng", "Khu di tích"… được hỏi thêm một lần theo cách ghi của OpenStreetMap.
- **Loại kết quả sai:** Nominatim vẫn trả lời khi tên chỉ khớp một phần, ví dụ hỏi "Biển Mỹ Khê" ra một khách sạn. Server xét cả 5 kết quả, lấy tên trùng hẳn trước rồi mới tới tên dài hơn nhưng khớp đủ chữ. Khách sạn, quán, cửa hàng, đường mượn tên nơi nổi tiếng thì bị loại, trừ khi tên cần tìm nói tới loại đó. Không chắc thì để "Chưa có vị trí" (BR-11).
- **Lỗi hoặc hết giờ:** địa điểm còn lại chưa bị đánh dấu, lần sau tìm tiếp. Lịch vẫn xem và áp dụng được. Áp dụng giữa chừng thì màn Lịch trình và Bản đồ của người tổ chức tìm nốt qua `POST /items/locate`.
- `placeChecked = true` khi đã hỏi xong, dù có thấy hay không. Sửa tên địa điểm thì cờ này, `placeId` và `location` bị xoá.

## 6. Kiểm tra sau khi nhận

| # | Kiểm tra | Nếu sai |
|---|---|---|
| V1 | Parse JSON và khớp schema (Zod) | Thử lại 1 lần (§2), vẫn sai → `ai-invalid-output` |
| V2 | Đúng số ngày `1..days`, không thiếu ngày | Thiếu ngày → thử lại 1 lần, vẫn thiếu → `ai-invalid-output`; thừa ngày → bỏ phần thừa |
| V3 | Số hoạt động mỗi ngày: `thu_tha` 2–4, `vua_phai` 3–6, `day_dac` 5–8, đếm sau khi bỏ trùng (V6) | Cắt bớt phần dư. Có ngày thiếu → thử lại 1 lần, giữ bản ít ngày thiếu hơn; lần sau lỗi thì trả bản đầu. Ngày rỗng → như V2 |
| V4 | `startTime` dạng `HH:mm`, tăng dần trong ngày | Sắp lại theo giờ; sai định dạng → bỏ giờ |
| V5 | Chi phí là số nguyên ≥ 0 | Âm hoặc không phải số → bỏ chi phí của hoạt động đó |
| V6 | Không trùng `placeName` trong cả chuyến. So phần trước dấu phẩy, bỏ dấu và chữ hoa; chưa nhận ra một nơi có hai tên khác hẳn nhau | Bỏ bản trùng sau |

## 7. Lỗi, thử lại, giới hạn

| Tình huống | Hành vi | Trừ lượt? | Mã lỗi | HTTP |
|---|---|---|---|---|
| Hết 5 lượt trong ngày | Không gọi Gemini | ✗ | `ai-limit-reached` | 429 |
| Đầu vào trùng trong 24 giờ | Trả `preview` cũ | ✗ | — | 200 |
| Đang có yêu cầu `running` cho chuyến | Trả yêu cầu đang chạy (US-PLAN-01-AC08) | ✗ | — | 202 |
| Sai schema sau thử lại | Lưu `failed` | ✓ | `ai-invalid-output` | 502 |
| Quá thời gian ở §2 | Huỷ, lưu `failed` | ✓ | `ai-timeout` | 504 |
| Gemini lỗi mạng, 5xx, hết quota dự án | Gọi lại 1 lần nếu là 5xx, vẫn lỗi thì lưu `failed` | ✗ | `ai-unavailable` | 503 |
| Nominatim lỗi hoặc từ chối | Lịch đã có trước đó, hoạt động chưa có vị trí, tìm lại lần sau | ✓ | — | 200 |

Mọi lỗi AI: FE hiện thông báo không thể tạo lịch lần này, nút Thử lại và Tự thêm hoạt động; Áp dụng bị vô hiệu (US-PLAN-01-AC04). Chữ nguyên văn lấy từ `prototype-screens.md` TRIP-03; thiếu thì `[chữ: chờ GĐ2]`.

Trừ lượt bằng transaction trên `aiUsage/{uid_yyyymmdd}` **trước** khi gọi Gemini; trả lại lượt nếu lỗi thuộc dòng "✗".

## 8. Chi phí, cache, log

- Cache theo người tạo, chuyến, đầu vào chuẩn hoá, `model` và `promptVersion` trong 24 giờ (US-SETUP-03-AC03). Tái sử dụng bản xem trước thành công. Nếu đã áp dụng, yêu cầu mới tạo bản xem trước từ kết quả cũ, giữ mốc hết hạn ban đầu và vẫn hỏi trước khi thay lịch. Gửi lại cùng `Idempotency-Key` trả về yêu cầu gốc. Khi một yêu cầu đang chạy: đầu vào giống nhau thì dùng chung, khác thì trả 409 `ai-in-progress` và không trừ lượt [PROP].
- Lịch mẫu (DEC-22): lịch tạo thành công, đủ hoạt động mỗi ngày, không có ghi chú và ngân sách, được dùng lại cho chuyến khác qua `ai-plans/samples`. Người dùng tự chọn, không tự thay cho lời gọi Gemini.
- Lịch đã tạo xem lại được qua `GET /ai-plans` (DEC-16), không trừ lượt và không phụ thuộc cache 24 giờ.
- Log mỗi lần gọi (NFR-12): `requestId`, `uid`, `tripId`, `model`, `promptVersion`, `durationMs`, số token vào/ra cộng cả hai lần gọi nếu API trả, số hoạt động, `geminiCalls` (số lần đã gọi), `retryReason` (`too-few-activities`, `invalid-output` hoặc mã lỗi Gemini), `shortDays` (số ngày vẫn ít hoạt động), `errorCode`; khi Gemini lỗi thêm `geminiHttpStatus` và `geminiReason` (ví dụ `API_KEY_INVALID`, `NOT_FOUND`, `RESOURCE_EXHAUSTED`, `missing-config`). Không log prompt và kết quả đầy đủ.
- Log mỗi lần gọi Nominatim (`geocode`): `tripId`, `durationMs`, `status` (`matched`, `not-found`, `failed`, `timeout`), `httpStatus`. Không log tên địa điểm.
- Số liệu demo GĐ5: p95 thời gian (NFR-01), tỷ lệ tìm thấy vị trí từ log `geocode` (NFR-03), số lượt / ngày và chi phí ước tính (NFR-06).

## 9. Bộ kiểm thử hợp đồng

Chạy bằng phản hồi Gemini và Nominatim giả (fixture trong `apps/api/test/fixtures/ai/`), không gọi API thật trong CI.

| # | Tình huống | Fixture | Kết quả mong đợi | AC |
|---|---|---|---|---|
| T1 | Hợp lệ 4 ngày, mọi địa điểm tìm thấy | `plan.ts`, Nominatim khớp hết | `preview` 4 ngày; sau `locate` 100% verified | US-PLAN-01-AC01 |
| T2 | Địa điểm không có trên OpenStreetMap hoặc kết quả sai tên | `plan.ts`, Nominatim rỗng hoặc trả nơi khác | `verified=false`, không `location` | US-PLAN-01-AC03 |
| T3 | JSON hỏng hai lần | `broken.txt` × 2 | `ai-invalid-output`, trừ lượt | US-PLAN-01-AC04 |
| T4 | Gemini quá 27 giây | không trả lời | `ai-timeout` | US-PLAN-01-AC04 |
| T5 | Lượt thứ 6 trong ngày | `aiUsage.count = 5` | `ai-limit-reached`, không gọi Gemini | US-SETUP-03-AC02 |
| T6 | Đầu vào trùng trong 24 giờ | `aiRequests` đã có | Trả preview cũ, không trừ lượt | US-SETUP-03-AC03 |
| T7 | Thiếu một ngày | `missing-day.json` | `ai-invalid-output` | US-PLAN-01-AC04 |
| T8 | Member không phải Organizer gọi | — | 403 `not-trip-organizer` | US-PLAN-01-AC07 |

## Giả định

A-6 (đầu vào, đầu ra AI), A-14 (5 lượt / ngày). 27 giây cho Gemini và 3 giây xử lý là `[PROP]`.

## Bàn giao

- **GĐ4:** `apps/api/src/services/`: `gemini.ts` (§3, §4, §6), `geocoder.ts` (§5), `plans.ts` (§7, §8); fixture §9 thành test Vitest.
- **GĐ5:** số liệu ở §8 cho báo cáo đánh giá giá trị.
