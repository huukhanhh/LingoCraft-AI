import { expect, it, vi } from 'vitest';
import { generate, normalizePlan } from '../src/services/gemini.js';
import { loadEnv } from '../src/config/env.js';
import { valid, reply, place } from './fixtures/ai/plan.js';
const input = {
  days: 4,
  destination: 'Huế',
  travelerCount: 3,
  interests: [],
  pace: 'vua_phai' as const,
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
