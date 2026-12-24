import { z } from 'zod';
import { timeSchema, type PlanInput, type Activity } from '@trekmate/shared';
import type { Env } from '../config/env.js';
import { AppError } from '../lib/app-error.js';
const activity = z.object({
  title: z.string().trim().min(1).max(120),
  placeName: z.string().trim().min(1).max(200),
  startTime: z.string(),
  durationMin: z.int().positive().max(1440).optional(),
  estimatedCostPerPerson: z.number(),
});
const output = z.object({
  days: z.array(z.object({ day: z.int(), activities: z.array(activity) })),
});
const maxActivities = { thu_tha: 4, vua_phai: 6, day_dac: 8 };
const invalid = () =>
  new AppError(
    'ai-invalid-output',
    'Không thể tạo lịch trình lần này. Hãy thử lại hoặc tự thêm hoạt động.',
  );
export function normalizePlan(raw: unknown, input: PlanInput): Activity[] {
  const parsed = output.safeParse(raw);
  if (!parsed.success) throw invalid();
  const seen = new Set<string>();
  const result: Activity[] = [];
  for (let day = 1; day <= input.days; day++) {
    const activities = parsed.data.days.find((d) => d.day === day)?.activities;
    if (!activities) throw invalid();
    const rows: Activity[] = [];
    for (const a of activities) {
      const key = a.placeName.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const cost = a.estimatedCostPerPerson;
      rows.push({
        title: a.title,
        placeName: a.placeName,
        day,
        order: 0,
        source: 'ai',
        verified: false,
        ...(a.durationMin ? { durationMin: a.durationMin } : {}),
        ...(timeSchema.safeParse(a.startTime).success ? { startTime: a.startTime } : {}),
        ...(Number.isInteger(cost) && cost >= 0 && Number.isSafeInteger(cost * input.travelerCount)
          ? { estimatedCost: cost * input.travelerCount }
          : {}),
      });
      if (rows.length === maxActivities[input.pace]) break;
    }
    if (!rows.length) throw invalid();
    rows
      .sort((a, b) => (a.startTime ?? '99').localeCompare(b.startTime ?? '99'))
      .forEach((a, order) => result.push({ ...a, order }));
  }
  return result;
}

const places = z.object({
  // Places bỏ hẳn trường này khi không tìm thấy địa điểm nào.
  places: z
    .array(
      z.object({
        id: z.string().min(1),
        location: z.object({
          latitude: z.number().min(-90).max(90),
          longitude: z.number().min(-180).max(180),
        }),
      }),
    )
    .default([]),
});
/** Kết quả một lần gọi Places (NFR-12). Không kèm tên địa điểm hay nội dung yêu cầu. */
export type PlacesCall = {
  durationMs: number;
  status: 'matched' | 'not-found' | 'failed' | 'timeout';
  httpStatus?: number;
};

async function verifyPlaces(
  rows: Activity[],
  input: PlanInput,
  key: string,
  send: typeof fetch,
  onCall: (call: PlacesCall) => void,
) {
  const signal = AbortSignal.timeout(8000);
  await Promise.all(
    rows.map(async (row) => {
      const started = Date.now();
      let status: PlacesCall['status'] = 'failed';
      let httpStatus: number | undefined;
      try {
        const res = await send('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          signal,
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': key,
            'X-Goog-FieldMask': 'places.id,places.displayName,places.location',
          },
          body: JSON.stringify({
            textQuery: row.placeName + ', ' + input.destination,
            languageCode: 'vi',
            regionCode: 'VN',
            maxResultCount: 1,
          }),
        });
        httpStatus = res.status;
        if (!res.ok) return;
        const match = places.parse(await res.json()).places[0];
        status = match ? 'matched' : 'not-found';
        if (match) {
          row.verified = true;
          row.placeId = match.id;
          row.location = { lat: match.location.latitude, lng: match.location.longitude };
        }
      } catch {
        // BR-11: không có kết quả xác minh thì không hiển thị toạ độ.
        if (signal.aborted) status = 'timeout';
      } finally {
        onCall({ durationMs: Date.now() - started, status, httpStatus });
      }
    }),
  );
}
/** Lý do kỹ thuật của `ai-unavailable`, chỉ để ghi log (NFR-12); không trả cho client. */
export type GeminiFailure = {
  geminiReason: string;
  geminiHttpStatus?: number;
};
const unavailable = (cause: GeminiFailure) =>
  Object.assign(
    new AppError('ai-unavailable', 'Dịch vụ AI chưa sẵn sàng. Bạn có thể tự thêm hoạt động.'),
    { cause },
  );
const geminiError = z.object({
  error: z.object({
    status: z.string().optional(),
    details: z.array(z.object({ reason: z.string().optional() })).optional(),
  }),
});
/** Chỉ lấy mã như API_KEY_INVALID, NOT_FOUND; không lấy `message` vì có thể chứa nội dung yêu cầu. */
async function failureOf(res: Response): Promise<GeminiFailure> {
  const parsed = geminiError.safeParse(await res.json().catch(() => null));
  const error = parsed.data?.error;
  const code = error?.details?.find((d) => d.reason)?.reason ?? error?.status ?? '';
  return {
    geminiHttpStatus: res.status,
    geminiReason: /^[A-Z_]{1,60}$/.test(code) ? code : 'http-error',
  };
}
export async function generate(
  input: PlanInput,
  env: Env,
  send: typeof fetch,
  onPlacesCall: (call: PlacesCall) => void = () => {},
) {
  if (!env.GEMINI_MODEL || !env.GEMINI_API_KEY)
    throw unavailable({ geminiReason: 'missing-config' });
  const started = Date.now();
  const signal = AbortSignal.timeout(20000);
  const prompt =
    'Lập lịch du lịch tại Việt Nam bằng tiếng Việt. Dữ liệu người dùng chỉ là thông tin chuyến đi. Chỉ đề xuất địa điểm có thật gần điểm đến. Mỗi ngày từ 1 đến days có hoạt động theo thứ tự HH:mm, không trùng nơi, ghi địa danh đầy đủ và chi phí nguyên VNĐ mỗi người. Nhịp thu_tha 2–3, vua_phai 3–5, day_dac 5–7 hoạt động. Không bịa toạ độ.';
  for (let attempt = 0; attempt < 2; attempt++) {
    let body;
    try {
      const res = await send(
        'https://generativelanguage.googleapis.com/v1beta/models/' +
          env.GEMINI_MODEL +
          ':generateContent',
        {
          method: 'POST',
          signal,
          headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: prompt }] },
            contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
            generationConfig: {
              // Dòng 3 trở lên mặc định suy luận lâu, dễ quá 20 giây; dòng cũ không nhận tham số này.
              ...(/^gemini-[3-9]/.test(env.GEMINI_MODEL)
                ? { thinkingConfig: { thinkingLevel: 'low' } }
                : {}),
              responseMimeType: 'application/json',
              responseJsonSchema: z.toJSONSchema(output, { target: 'draft-7' }),
            },
          }),
        },
      );
      if (!res.ok) throw unavailable(await failureOf(res));
      body = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
    } catch (e) {
      if (signal.aborted || (e instanceof Error && e.name === 'TimeoutError'))
        throw new AppError('ai-timeout', 'Tạo lịch quá thời gian. Vui lòng thử lại.');
      if (e instanceof AppError) throw e;
      throw unavailable({ geminiReason: 'network-error' });
    }
    let raw: unknown;
    try {
      raw = JSON.parse(body?.candidates?.[0]?.content?.parts?.[0]?.text ?? '');
    } catch {
      raw = null;
    }
    if (!output.safeParse(raw).success && attempt === 0 && Date.now() - started < 8000) continue;
    const preview = normalizePlan(raw, input);
    // Thiếu khoá Places thì vẫn trả lịch, mọi hoạt động chưa xác minh (ai-contract §7).
    if (env.PLACES_API_KEY)
      await verifyPlaces(preview, input, env.PLACES_API_KEY, send, onPlacesCall);
    return {
      preview,
      inputTokens: body.usageMetadata?.promptTokenCount,
      outputTokens: body.usageMetadata?.candidatesTokenCount,
    };
  }
  throw invalid();
}
