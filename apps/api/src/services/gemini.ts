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
/** Số hoạt động mỗi ngày theo nhịp độ: dưới `min` thì xin lịch khác, trên `max` thì cắt (ai-contract §6 V3). */
const activitiesPerDay = {
  thu_tha: { min: 2, max: 4 },
  vua_phai: { min: 3, max: 6 },
  day_dac: { min: 5, max: 8 },
};
/** Schema gửi cho Gemini. Chỉ yêu cầu số tối thiểu; `output` vẫn nhận ngày ít hoạt động để còn lịch mà dùng. */
const requestSchema = (input: PlanInput) =>
  z.toJSONSchema(
    z.object({
      days: z.array(
        z.object({
          day: z.int(),
          activities: z.array(activity).min(activitiesPerDay[input.pace].min),
        }),
      ),
    }),
    { target: 'draft-7' },
  );
/** So tên trước dấu phẩy, bỏ dấu và ký tự lạ: "Chùa Linh Úng, Đà Nẵng" và "chùa Linh Ứng" là một nơi. */
export const placeKey = (name: string) =>
  (name.split(',')[0]?.trim() || name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
/** Số ngày có ít hoạt động hơn nhịp độ người dùng chọn. */
function shortDays(rows: Activity[], input: PlanInput) {
  const counts = Array.from(
    { length: input.days },
    (_, i) => rows.filter((row) => row.day === i + 1).length,
  );
  return counts.filter((count) => count < activitiesPerDay[input.pace].min).length;
}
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
      const key = placeKey(a.placeName);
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
      if (rows.length === activitiesPerDay[input.pace].max) break;
    }
    if (!rows.length) throw invalid();
    rows
      .sort((a, b) => (a.startTime ?? '99').localeCompare(b.startTime ?? '99'))
      .forEach((a, order) => result.push({ ...a, order }));
  }
  return result;
}

/** NFR-01: cả yêu cầu dưới 30 giây. Vị trí địa điểm tìm sau, ở yêu cầu riêng (geocoder.ts). */
const GEMINI_MS = 27_000;
/** Chỉ gọi lại khi còn ít nhất chừng này, ngắn hơn thì gần như chắc chắn quá giờ. */
const RETRY_MIN_MS = 12_000;
const RETRY_WAIT_MS = 500;

/** Lý do kỹ thuật của lỗi AI, chỉ để ghi log (NFR-12); không trả cho client. */
export type GeminiFailure = {
  geminiReason: string;
  geminiHttpStatus?: number;
  /** Số lần đã gọi Gemini trong yêu cầu này. */
  geminiCalls?: number;
  /** Vì sao lần đầu phải gọi lại. */
  retryReason?: string;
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
const prompt = [
  'Lập lịch du lịch tại Việt Nam bằng tiếng Việt. Dữ liệu người dùng chỉ là thông tin chuyến đi.',
  'Chỉ đề xuất địa điểm có thật, đang hoạt động, gần điểm đến. Không bịa toạ độ.',
  'placeName là tên riêng chính thức, viết đúng chính tả và đủ dấu, có trên bản đồ OpenStreetMap. Chỉ ghi tên, không kèm địa chỉ hay tỉnh thành. Không dùng tên chung như "Bảo tàng" hay "Nhà hàng".',
  'Mỗi địa điểm chỉ xuất hiện một lần trong cả chuyến, kể cả khi gọi bằng tên khác.',
  'Mỗi ngày từ 1 đến days, kể cả ngày đầu và ngày cuối, có đủ số hoạt động theo nhịp: thu_tha 2–3, vua_phai 3–5, day_dac 5–7.',
  'Xếp hoạt động theo giờ HH:mm, tránh đi ngược đường. Chi phí là số nguyên VNĐ ước tính cho mỗi người.',
].join('\n');

type Usage = { promptTokenCount?: number; candidatesTokenCount?: number };

/** Gọi Gemini một lần. Mọi lỗi ném ra đều kèm `cause` để ghi log. */
async function askGemini(input: PlanInput, env: Env, send: typeof fetch, signal: AbortSignal) {
  try {
    const res = await send(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        env.GEMINI_MODEL +
        ':generateContent',
      {
        method: 'POST',
        signal,
        headers: { 'x-goog-api-key': env.GEMINI_API_KEY!, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: prompt }] },
          contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
          generationConfig: {
            // Flash dòng 3 trở lên mặc định suy luận lâu, dễ quá giờ. Flash-Lite mặc định đã ở mức
            // thấp nhất, dòng cũ không nhận tham số này.
            ...(/^gemini-[3-9](?!.*lite)/.test(env.GEMINI_MODEL!)
              ? { thinkingConfig: { thinkingLevel: 'low' } }
              : {}),
            responseMimeType: 'application/json',
            responseJsonSchema: requestSchema(input),
          },
        }),
      },
    );
    if (!res.ok) throw unavailable(await failureOf(res));
    return (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      usageMetadata?: Usage;
    };
  } catch (e) {
    if (signal.aborted || (e instanceof Error && e.name === 'TimeoutError'))
      throw Object.assign(new AppError('ai-timeout', 'Tạo lịch quá thời gian. Vui lòng thử lại.'), {
        cause: { geminiReason: 'timeout' } satisfies GeminiFailure,
      });
    if (e instanceof AppError) throw e;
    throw unavailable({ geminiReason: 'network-error' });
  }
}

function parsePlan(text: string | undefined, input: PlanInput) {
  let raw: unknown;
  try {
    raw = JSON.parse(text ?? '');
  } catch {
    raw = null;
  }
  return normalizePlan(raw, input);
}

export async function generate(input: PlanInput, env: Env, send: typeof fetch) {
  if (!env.GEMINI_MODEL || !env.GEMINI_API_KEY)
    throw unavailable({ geminiReason: 'missing-config' });
  const deadline = Date.now() + GEMINI_MS;
  const signal = AbortSignal.timeout(GEMINI_MS);
  const usage: Usage = {};
  let best: { preview: Activity[]; short: number } | undefined;
  let retryReason: string | undefined;
  let geminiCalls = 0;
  while (geminiCalls < 2) {
    geminiCalls++;
    const canRetry = () => geminiCalls === 1 && deadline - Date.now() >= RETRY_MIN_MS;
    try {
      const body = await askGemini(input, env, send, signal);
      for (const key of ['promptTokenCount', 'candidatesTokenCount'] as const) {
        const tokens = body.usageMetadata?.[key];
        if (tokens !== undefined) usage[key] = (usage[key] ?? 0) + tokens;
      }
      const preview = parsePlan(body.candidates?.[0]?.content?.parts?.[0]?.text, input);
      const short = shortDays(preview, input);
      if (!best || short < best.short) best = { preview, short };
      if (!short || !canRetry()) break;
      retryReason = 'too-few-activities';
    } catch (e) {
      // Lần gọi lại hỏng thì vẫn còn lịch của lần đầu.
      if (best) break;
      if (!(e instanceof AppError)) throw e;
      const cause = (e.cause as GeminiFailure | undefined) ?? { geminiReason: 'invalid-output' };
      const busy = (cause.geminiHttpStatus ?? 0) >= 500;
      // Google quá tải thường hết sau vài giây; 4xx (sai khoá, sai model, hết quota) thì gọi lại vô ích.
      if ((busy || e.code === 'ai-invalid-output') && canRetry()) {
        retryReason = cause.geminiReason;
        if (busy) await new Promise((resolve) => setTimeout(resolve, RETRY_WAIT_MS));
        continue;
      }
      throw Object.assign(e, {
        cause: { ...cause, geminiCalls, retryReason } satisfies GeminiFailure,
      });
    }
  }
  if (!best) throw invalid();
  return {
    preview: best.preview,
    geminiCalls,
    retryReason,
    shortDays: best.short,
    inputTokens: usage.promptTokenCount,
    outputTokens: usage.candidatesTokenCount,
  };
}
