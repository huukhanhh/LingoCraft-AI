import { expect, it, vi } from 'vitest';
import { generate, normalizePlan, type PlacesCall } from '../src/services/gemini.js';
import type { AppError } from '../src/lib/app-error.js';
import { loadEnv } from '../src/config/env.js';
import { valid, reply, place } from './fixtures/ai/plan.js';
const input = {
  days: 4,
  destination: 'Huế',
  travelerCount: 3,
  interests: [],
  pace: 'thu_tha' as const,
};
const env = loadEnv({
  WEB_ORIGIN: 'http://localhost',
  NODE_ENV: 'test',
  GEMINI_API_KEY: 'test',
  GEMINI_MODEL: 'test',
  PLACES_API_KEY: 'test',
});
it('TC-PLAN-01 T1/T2: kiểm chứng địa điểm, chi phí nhóm, Places không khớp', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockImplementation(async () => place())
    .mockResolvedValueOnce(reply(valid))
    .mockResolvedValueOnce(Response.json({}));
  const { preview } = await generate(input, env, send);
  expect(preview).toHaveLength(8);
  expect(preview[0]).toMatchObject({ verified: false, estimatedCost: 60000 });
  expect(preview[0]).not.toHaveProperty('location');
  expect(preview[1]).toMatchObject({ verified: true, location: { lat: 16.4, lng: 107.6 } });
});
it('TC-PLAN-01 T3/T7: thử lại JSON lỗi đúng một lần, từ chối thiếu ngày', async () => {
  const send = vi.fn(async () =>
    Response.json({ candidates: [{ content: { parts: [{ text: '{' }] } }] }),
  );
  await expect(generate(input, env, send)).rejects.toMatchObject({ code: 'ai-invalid-output' });
  expect(send).toHaveBeenCalledTimes(2);
  expect(() => normalizePlan({ days: valid.days.slice(0, 3) }, input)).toThrow(/Không thể tạo/);
});
it('TC-PLAN-01 T4: timeout và dịch vụ không hoạt động', async () => {
  await expect(
    generate(input, env, async () => {
      throw Object.assign(new Error(), { name: 'TimeoutError' });
    }),
  ).rejects.toMatchObject({ code: 'ai-timeout' });
  await expect(
    generate(input, env, async () => new Response(null, { status: 503 })),
  ).rejects.toMatchObject({ code: 'ai-unavailable' });
});
it('TC-PLAN-01 V4–6: bỏ giờ và giá sai, chỉ giữ lần đầu mỗi nơi', () => {
  const a = { title: 'Ăn', startTime: '25:00', estimatedCostPerPerson: -1, placeName: 'Huế' };
  const rows = normalizePlan({ days: [{ day: 1, activities: [a, a] }] }, { ...input, days: 1 });
  expect(rows).toHaveLength(1);
  expect(rows[0]).not.toHaveProperty('estimatedCost');
  expect(rows[0]).not.toHaveProperty('startTime');
});
it('TC-PLAN-01-11 (DEF-28): báo riêng từng lần gọi Places, không kèm khoá hay tên địa điểm', async () => {
  const calls: PlacesCall[] = [];
  const send = vi
    .fn<typeof fetch>()
    .mockImplementation(async () => place())
    .mockResolvedValueOnce(reply(valid))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockRejectedValueOnce(new Error('mất mạng'));
  await generate(input, env, send, (call) => calls.push(call));
  expect(calls).toHaveLength(8);
  const count = (status: string) => calls.filter((c) => c.status === status).length;
  expect([count('matched'), count('not-found'), count('failed')]).toEqual([5, 1, 2]);
  expect(calls).toContainEqual({
    status: 'failed',
    httpStatus: 403,
    durationMs: expect.any(Number),
  });
  for (const call of calls)
    expect(['durationMs', 'httpStatus', 'status']).toEqual(Object.keys(call).sort());
});
it('TC-PLAN-01-12 (DEF-28): Places quá 8 giây ghi là timeout, lịch vẫn trả về', async () => {
  const calls: PlacesCall[] = [];
  const expired = AbortSignal.abort();
  const spy = vi
    .spyOn(AbortSignal, 'timeout')
    .mockImplementation((ms) => (ms === 8000 ? expired : new AbortController().signal));
  const send = vi
    .fn<typeof fetch>()
    .mockRejectedValue(new Error('aborted'))
    .mockResolvedValueOnce(reply(valid));
  const { preview } = await generate(input, env, send, (call) => calls.push(call));
  spy.mockRestore();
  expect(preview.every((row) => !row.verified)).toBe(true);
  expect(calls.map((c) => c.status)).toEqual(Array(8).fill('timeout'));
});
it('TC-PLAN-01-13 (DEF-32): thiếu khoá Places vẫn có lịch chưa xác minh, không gọi Places', async () => {
  const send = vi.fn<typeof fetch>(async () => reply(valid));
  const { preview } = await generate(input, { ...env, PLACES_API_KEY: undefined }, send);
  expect(preview).toHaveLength(8);
  for (const row of preview) {
    expect(row.verified).toBe(false);
    expect(row).not.toHaveProperty('location');
  }
  expect(send).toHaveBeenCalledTimes(1);
  expect(String(send.mock.calls[0]?.[0])).not.toContain('places.googleapis.com');
});
it('TC-PLAN-01-14: thiếu biến Gemini thì báo ai-unavailable, không gọi dịch vụ nào', async () => {
  const send = vi.fn<typeof fetch>();
  for (const missing of [{ GEMINI_API_KEY: undefined }, { GEMINI_MODEL: undefined }])
    await expect(generate(input, { ...env, ...missing }, send)).rejects.toMatchObject({
      code: 'ai-unavailable',
      cause: { geminiReason: 'missing-config' },
    });
  expect(send).not.toHaveBeenCalled();
});
it.each([
  [
    400,
    { status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] },
    'API_KEY_INVALID',
  ],
  [404, { status: 'NOT_FOUND' }, 'NOT_FOUND'],
  [429, { status: 'RESOURCE_EXHAUSTED', details: [{ '@type': 'quota' }] }, 'RESOURCE_EXHAUSTED'],
  [500, { status: 'nội dung lạ' }, 'http-error'],
])('TC-PLAN-01-15: Gemini trả %i thì giữ mã lỗi cho log', async (status, error, reason) => {
  const body = { error: { message: 'bí mật', ...error } };
  const failed = await generate(input, env, async () => Response.json(body, { status })).catch(
    (e: Error) => e,
  );
  expect(failed).toMatchObject({
    code: 'ai-unavailable',
    cause: { geminiHttpStatus: status, geminiReason: reason },
  });
  expect(JSON.stringify((failed as Error).cause)).not.toContain('bí mật');
  expect(JSON.stringify((failed as AppError).toBody())).not.toContain('gemini');
});
it('TC-PLAN-01-16: chỉ Flash dòng 3 trở lên nhận mức suy luận thấp, Flash-Lite giữ mặc định', async () => {
  const config = async (model: string) => {
    const send = vi.fn<typeof fetch>(async () => reply(valid));
    await generate(input, { ...env, GEMINI_MODEL: model, PLACES_API_KEY: undefined }, send);
    return JSON.parse(String(send.mock.calls[0]?.[1]?.body)).generationConfig;
  };
  expect((await config('gemini-3-test')).thinkingConfig).toEqual({ thinkingLevel: 'low' });
  expect(await config('gemini-3.5-flash-lite')).not.toHaveProperty('thinkingConfig');
  expect(await config('gemini-2-test')).not.toHaveProperty('thinkingConfig');
});
it('TC-PLAN-01-18 (DEF-33): Gemini quá tải thì gọi lại đúng một lần', async () => {
  const busy = () => Response.json({ error: { status: 'UNAVAILABLE' } }, { status: 503 });
  const noPlaces = { ...env, PLACES_API_KEY: undefined };
  const once = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(busy())
    .mockResolvedValueOnce(reply(valid));
  expect(await generate(input, noPlaces, once)).toMatchObject({ geminiCalls: 2 });
  const always = vi.fn<typeof fetch>(async () => busy());
  await expect(generate(input, noPlaces, always)).rejects.toMatchObject({
    cause: { geminiHttpStatus: 503, geminiReason: 'UNAVAILABLE', geminiCalls: 2 },
  });
  expect(always).toHaveBeenCalledTimes(2);
  const quota = vi.fn<typeof fetch>(async () => new Response(null, { status: 429 }));
  await expect(generate(input, noPlaces, quota)).rejects.toThrow();
  expect(quota).toHaveBeenCalledTimes(1);
});
it('TC-PLAN-01-19 (DEF-33): thiếu khoá Places thì Gemini có 27 giây, có khoá thì 20 giây', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout');
  const send = vi.fn<typeof fetch>(async (url) =>
    String(url).includes('places') ? place() : reply(valid),
  );
  await generate(input, { ...env, PLACES_API_KEY: undefined }, send);
  expect(timeout.mock.calls).toEqual([[27_000]]);
  timeout.mockClear();
  await generate(input, env, send);
  expect(timeout.mock.calls).toEqual([[20_000], [8_000]]);
  timeout.mockRestore();
});
it('TC-PLAN-01-20 (DEF-33): không gọi lại khi còn dưới 12 giây, log quá giờ ghi số lần gọi', async () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(0);
  const slow = vi.fn<typeof fetch>(async () => {
    now.mockReturnValue(9_000);
    return new Response(null, { status: 503 });
  });
  await expect(generate(input, env, slow)).rejects.toMatchObject({ cause: { geminiCalls: 1 } });
  now.mockRestore();
  const hang = vi.fn<typeof fetch>(async () => {
    throw Object.assign(new Error(), { name: 'TimeoutError' });
  });
  await expect(generate(input, env, hang)).rejects.toMatchObject({
    code: 'ai-timeout',
    cause: { geminiReason: 'timeout', geminiCalls: 1 },
  });
});
const dayOf = (day: number, names: string[]) => ({
  day,
  activities: names.map((placeName, i) => ({
    title: 'Tham quan',
    placeName,
    startTime: `0${7 + i}:00`,
    estimatedCostPerPerson: 0,
  })),
});
const oneDay = { ...input, days: 1, pace: 'vua_phai' as const };
const noPlaces = { ...env, PLACES_API_KEY: undefined };
const short = { days: [dayOf(1, ['Chợ Hàn', 'Cầu Rồng'])] };
const full = { days: [dayOf(1, ['Chợ Hàn', 'Cầu Rồng', 'Biển Mỹ Khê'])] };
it('TC-PLAN-01-21 (DEF-34): yêu cầu số hoạt động tối thiểu, ngày thiếu thì xin lại một lần', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(reply(short))
    .mockResolvedValueOnce(reply(full));
  expect(await generate(oneDay, noPlaces, send)).toMatchObject({
    preview: { length: 3 },
    geminiCalls: 2,
    retryReason: 'too-few-activities',
    shortDays: 0,
  });
  const { generationConfig } = JSON.parse(String(send.mock.calls[0]?.[1]?.body));
  const day = generationConfig.responseJsonSchema.properties.days.items;
  expect(day.properties.activities.minItems).toBe(3);
});
it.each([
  ['vẫn thiếu', async () => reply(short)],
  ['Gemini trả 503', async () => new Response(null, { status: 503 })],
  ['sai schema', async () => reply('{')],
  [
    'quá giờ',
    async () => {
      throw Object.assign(new Error(), { name: 'TimeoutError' });
    },
  ],
])('TC-PLAN-01-22 (DEF-34): lần xin lại %s thì trả lịch của lần đầu', async (_, second) => {
  const send = vi.fn<typeof fetch>(second).mockResolvedValueOnce(reply(short));
  expect(await generate(oneDay, noPlaces, send)).toMatchObject({
    preview: { length: 2 },
    geminiCalls: 2,
    shortDays: 1,
  });
  expect(send).toHaveBeenCalledTimes(2);
});
it('TC-PLAN-01-23 (DEF-34): nhận ra cùng một nơi khi khác dấu, chữ hoa hoặc phần địa chỉ', () => {
  const names = ['Chùa Linh Ứng, Sơn Trà', 'chùa Linh Úng, Đà Nẵng', 'Chợ Hàn', 'Chợ Cồn'];
  const rows = normalizePlan({ days: [dayOf(1, names)] }, oneDay);
  expect(rows.map((row) => row.placeName)).toEqual([names[0], 'Chợ Hàn', 'Chợ Cồn']);
});
