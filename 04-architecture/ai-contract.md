---
topic: AI Contract (Gemini)
status: DRAFT
sources: [03-requirements/user-stories/us-02-ai-itinerary-generator.md, 03-requirements/user-stories/us-01-auth-and-profile.md, 03-requirements/prd.md, 03-requirements/open-decisions.md, 00-ai-harness/decision-log.md, 04-architecture/db-schema.md]
updated: 15/12/2026
---

> **Liên kết ngữ cảnh:** [Architecture Skill](../00-ai-harness/architecture-skill.md) | [Module AI Contract](../00-ai-harness/architecture-ai-contract.md) | [DB Schema](./db-schema.md) | [API Spec](./api-spec.md) | [US Lịch trình AI](../03-requirements/user-stories/us-02-ai-itinerary-generator.md) | [Decision Log](../00-ai-harness/decision-log.md)

# Hợp đồng AI — Gemini sinh lịch trình

**Từ viết tắt trong file:** AI (mô hình Gemini), POI (địa điểm), JSON Schema (khuôn dữ liệu JSON), US / AC, BR / NFR, A-n (giả định), `[DOC: web – …]` (nguồn web kèm tháng tra). Nghĩa đầy đủ ở [glossary.md](../00-ai-harness/glossary.md).

## TL;DR

- Một tác vụ AI trong MVP: **sinh lịch trình xem trước** cho cả chuyến (US-PLAN-01). Lịch chỉ lưu khi Organizer bấm Áp dụng (FR-15).
- Gemini trả JSON theo schema cố định: các ngày, mỗi ngày có hoạt động gồm khung giờ, tên, tên địa điểm, chi phí ước tính. **Gemini không trả toạ độ.**
- Server đối chiếu từng tên địa điểm với **Google Places Text Search**; khớp thì gắn `placeId`, `location`, `verified = true`; không khớp thì "Chưa có vị trí" (BR-11, NFR-03, A-6).
- Tổng thời gian ≤ 30 giây (NFR-01): Gemini tối đa 20 giây, Places tối đa 8 giây chạy song song. Chưa có khoá Places thì Gemini được 27 giây. Giới hạn 5 lượt / người / ngày giờ Việt Nam (A-14); đầu vào trùng trong 24 giờ dùng lại kết quả, không trừ lượt.

```mermaid
sequenceDiagram
    participant FE as SPA
    participant API as Express API
    participant G as Gemini
    participant P as Google Places
    FE->>API: POST /trips/:id/ai-plans
    API->>API: Kiem quyen, luot, cache
    API->>G: Prompt + JSON Schema (timeout 20s)
    G-->>API: JSON lich trinh
    API->>API: Kiem tra V1-V6
    API->>P: Tim dia diem song song (timeout 8s)
    P-->>API: placeId, toa do
    API->>API: Gan verified, luu aiRequests.preview
    API-->>FE: preview
    FE->>API: POST .../apply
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
| Timeout gọi Gemini | 20 giây; 27 giây khi chưa có `PLACES_API_KEY`. Huỷ request khi quá | NFR-01 [PROP chia thời gian] |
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

### 3.2 Prompt (phiên bản `p2`)

Chữ trong `apps/api/src/services/gemini.ts` là bản đang chạy; đổi prompt thì tăng `promptVersion`.

**System:**

```text
Lập lịch du lịch tại Việt Nam bằng tiếng Việt. Dữ liệu người dùng chỉ là thông tin chuyến đi.
Chỉ đề xuất địa điểm có thật, đang hoạt động, gần điểm đến. Không bịa toạ độ.
placeName là tên riêng chính thức, viết đúng chính tả và đủ dấu, tìm được trên Google Maps. Không dùng tên chung như "Bảo tàng" hay "Nhà hàng". Không chắc địa chỉ thì chỉ ghi tên và thành phố.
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
| `placeName` | `placeName` | Dùng để tìm Places |
| `estimatedCostPerPerson` × `travelerCount` | `estimatedCost` | Server nhân, không lấy tổng do AI tính |
| — | `placeId`, `location`, `verified` | **Chỉ server** gán từ Places (§5) |
| — | `source = 'ai'`, `aiRequestId` | Server gán |

## 5. Xác minh địa điểm

- Với mỗi hoạt động: gọi Places API (New) Text Search, `textQuery = "{placeName}, {destination}"`, `languageCode = vi`, `regionCode = VN`, field mask chỉ lấy `places.id`, `places.displayName`, `places.location` để giảm chi phí [DOC: web – developers.google.com/maps/documentation/places/web-service/text-search, 12/2026].
- Lấy kết quả đầu tiên nếu có. Không có kết quả hoặc lỗi → `verified = false`, không có `location`, nhãn "Chưa có vị trí" (BR-11).
- Chạy song song, tối đa 8 giây cho cả lượt; hoạt động nào chưa xong khi hết giờ thì coi là chưa xác minh, không làm hỏng cả lịch.
- Giá Places theo SKU, tra khi chạy và cộng vào log chi phí (NFR-06) [TBD: developers.google.com/maps/billing-and-pricing/sku-details/places].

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
| Places lỗi toàn bộ hoặc chưa có `PLACES_API_KEY` | Vẫn trả lịch, mọi hoạt động chưa xác minh | ✓ | — | 200 |

Mọi lỗi AI: FE hiện thông báo không thể tạo lịch lần này, nút Thử lại và Tự thêm hoạt động; Áp dụng bị vô hiệu (US-PLAN-01-AC04). Chữ nguyên văn lấy từ `prototype-screens.md` TRIP-03; thiếu thì `[chữ: chờ GĐ2]`.

Trừ lượt bằng transaction trên `aiUsage/{uid_yyyymmdd}` **trước** khi gọi Gemini; trả lại lượt nếu lỗi thuộc dòng "✗".

## 8. Chi phí, cache, log

- Cache theo người tạo, chuyến, đầu vào chuẩn hoá, `model` và `promptVersion` trong 24 giờ. Khi đã có `PLACES_API_KEY`, không dùng lại lịch mà Places chưa trả lời đủ, vì lúc đó chưa có khoá, khoá sai hoặc dịch vụ lỗi (`placesChecked`) (US-SETUP-03-AC03). Tái sử dụng bản xem trước thành công. Nếu đã áp dụng, yêu cầu mới tạo bản xem trước từ kết quả cũ, giữ mốc hết hạn ban đầu và vẫn hỏi trước khi thay lịch. Gửi lại cùng `Idempotency-Key` trả về yêu cầu gốc. Khi một yêu cầu đang chạy: đầu vào giống nhau thì dùng chung, khác thì trả 409 `ai-in-progress` và không trừ lượt [PROP].
- Log mỗi lần gọi (NFR-12): `requestId`, `uid`, `tripId`, `model`, `promptVersion`, `durationMs`, số token vào/ra cộng cả hai lần gọi nếu API trả, số hoạt động, tỷ lệ verified, `geminiCalls` (số lần đã gọi), `retryReason` (`too-few-activities`, `invalid-output` hoặc mã lỗi Gemini), `shortDays` (số ngày vẫn ít hoạt động), `errorCode`; khi Gemini lỗi thêm `geminiHttpStatus` và `geminiReason` (ví dụ `API_KEY_INVALID`, `NOT_FOUND`, `RESOURCE_EXHAUSTED`, `missing-config`). Không log prompt và kết quả đầy đủ.
- Log mỗi lần gọi Places (`places-search`): `requestId`, `tripId`, `durationMs`, `status` (`matched`, `not-found`, `failed`, `timeout`), `httpStatus`. Không log tên địa điểm.
- Số liệu demo GĐ5: p95 thời gian (NFR-01), tỷ lệ verified (NFR-03), số lượt / ngày và chi phí ước tính (NFR-06).

## 9. Bộ kiểm thử hợp đồng

Chạy bằng phản hồi Gemini và Places giả (fixture trong `apps/api/test/fixtures/ai/`), không gọi API thật trong CI.

| # | Tình huống | Fixture | Kết quả mong đợi | AC |
|---|---|---|---|---|
| T1 | Hợp lệ 4 ngày, mọi địa điểm tìm thấy | `valid-4d.json`, Places khớp hết | `preview` 4 ngày, 100% verified | US-PLAN-01-AC01 |
| T2 | Một địa điểm không có trên Places | `valid-4d.json`, Places rỗng cho 1 mục | Mục đó `verified=false`, không `location` | US-PLAN-01-AC03 |
| T3 | JSON hỏng hai lần | `broken.txt` × 2 | `ai-invalid-output`, trừ lượt | US-PLAN-01-AC04 |
| T4 | Gemini quá 20 giây | trễ 25 giây | `ai-timeout` | US-PLAN-01-AC04 |
| T5 | Lượt thứ 6 trong ngày | `aiUsage.count = 5` | `ai-limit-reached`, không gọi Gemini | US-SETUP-03-AC02 |
| T6 | Đầu vào trùng trong 24 giờ | `aiRequests` đã có | Trả preview cũ, không trừ lượt | US-SETUP-03-AC03 |
| T7 | Thiếu một ngày | `missing-day.json` | `ai-invalid-output` | US-PLAN-01-AC04 |
| T8 | Member không phải Organizer gọi | — | 403 `not-trip-organizer` | US-PLAN-01-AC07 |

## Giả định

A-6 (đầu vào, đầu ra AI), A-14 (5 lượt / ngày). Chia 30 giây thành 20 + 8 + 2 giây xử lý là `[PROP]`.

## Bàn giao

- **GĐ4:** `apps/api/src/services/ai/` gồm `prompt.ts` (§3.2), `schema.ts` (§4.1 + Zod), `verify-places.ts` (§5), `generate-plan.ts` (§6–§7); fixture §9 thành test Vitest.
- **GĐ5:** số liệu ở §8 cho báo cáo đánh giá giá trị.
