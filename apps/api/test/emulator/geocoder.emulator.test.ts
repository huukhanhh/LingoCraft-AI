import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Item } from '@trekmate/shared';
import { createApp } from '../../src/create-app.js';
import { createFirebaseDeps } from '../../src/lib/deps.js';
import { firestore, firebaseAuth } from '../../src/lib/firebase-admin.js';
import { isGeocode, place, reply, valid } from '../fixtures/ai/plan.js';
import { emulatorEnv, signIn } from './setup.js';

const env = { ...emulatorEnv(), GEMINI_MODEL: 'test', GEMINI_API_KEY: 'test' };
const db = firestore(env);

beforeEach(async () => {
  await db.recursiveDelete(db.collection('geocodes'));
  await db.doc('system/geocoder').delete();
});

// Đo ở lúc `fetch` được gọi, nên có thể lệch vài mili giây so với giờ của lượt
const SPACING = 1_050;
async function organizer() {
  const [email, password] = [randomUUID() + '@example.test', randomUUID()];
  const { uid } = await firebaseAuth(env).createUser({ email, password });
  await firebaseAuth(env).setCustomUserClaims(uid, { status: 'active', role: 'user' });
  await db.doc('users/' + uid).set({ uid, displayName: 'An', status: 'active', email });
  return { Authorization: 'Bearer ' + (await signIn(email, password)) };
}

/** Một máy chủ API riêng, với Nominatim giả ghi lại thời điểm từng lượt gọi. */
function server(geocode: (url: unknown) => Response = place) {
  const calls: { at: number; url: string; agent: string | null }[] = [];
  const log = vi.fn();
  const send = vi.fn<typeof fetch>(async (url, init) => {
    if (!isGeocode(url)) return reply(valid);
    const agent = new Headers(init?.headers).get('User-Agent');
    calls.push({ at: Date.now(), url: String(url), agent });
    return geocode(url);
  });
  const api = createApp({
    env,
    deps: { ...createFirebaseDeps(env), fetch: send },
    logger: { log },
  });
  async function trip(auth: { Authorization: string }, destination = 'Huế') {
    const post = (path: string, body: object = {}) =>
      request(api)
        .post('/api/v1/trips' + path)
        .set(auth)
        .send(body);
    const { id } = (
      await post('', {
        name: 'Hè',
        destination,
        startDate: '2027-05-02',
        endDate: '2027-05-05',
        travelerCount: 3,
      }).expect(201)
    ).body;
    const plan = async () =>
      (await post(`/${id}/ai-plans`, { interests: [], pace: 'thu_tha' }).expect(200)).body;
    const items = async () =>
      (await db.collection(`trips/${id}/items`).get()).docs.map((d) => d.data() as Item);
    return { id, post, plan, items };
  }
  return { api, calls, log, trip };
}
const gaps = (calls: { at: number }[]) => {
  const at = calls.map((c) => c.at).sort((a, b) => a - b);
  return at.slice(1).map((time, i) => time - at[i]!);
};

it('TC-PLAN-01-27 (DEC-15): xem trước tìm vị trí dần, không quá 1 lượt mỗi giây, lần sau dùng kết quả đã lưu', async () => {
  const auth = await organizer();
  const { calls, trip } = server();
  const first = await trip(auth);
  const { requestId, preview } = await first.plan();
  expect(calls).toHaveLength(0);
  expect(preview.some((row: Item) => row.verified)).toBe(false);
  const step = async () =>
    (await first.post(`/${first.id}/ai-plans/${requestId}/locate`).expect(200)).body.preview;
  const waiting = (rows: Item[]) => rows.filter((row) => !row.placeChecked).length;
  const some = await step();
  expect(waiting(some)).toBeGreaterThan(0);
  expect(waiting(some)).toBeLessThan(8);
  const all = await step();
  expect(all.every((row: Item) => row.verified && row.location?.lat === 16.4)).toBe(true);
  // Điểm đến và 8 địa điểm, mỗi nơi đúng một lượt
  expect(calls).toHaveLength(9);
  expect(Math.min(...gaps(calls))).toBeGreaterThanOrEqual(SPACING);
  for (const { agent, url } of calls) {
    expect(agent).toMatch(/^TrekMate\//);
    expect(url).not.toContain('example.test');
  }

  await first.post(`/${first.id}/ai-plans/${requestId}/apply`).expect(200);
  expect((await first.items()).every((item) => item.verified)).toBe(true);

  // Chuyến khác cùng điểm đến, áp dụng khi chưa tìm: màn Lịch trình tìm nốt từ kho đã lưu
  const second = await trip(auth);
  const next = await second.plan();
  await second.post(`/${second.id}/ai-plans/${next.requestId}/apply`).expect(200);
  expect((await second.items()).some((item) => item.verified)).toBe(false);
  const done = await second.post(`/${second.id}/items/locate`).expect(200);
  expect(done.body).toEqual({ pending: 0 });
  expect((await second.items()).every((item) => item.verified)).toBe(true);
  expect(calls).toHaveLength(9);
}, 40_000);

it('TC-PLAN-01-28 (DEC-15): hai máy chủ cùng tìm vẫn không quá 1 lượt mỗi giây', async () => {
  const auth = await organizer();
  const servers = [server(), server()];
  await Promise.all(
    servers.map(async ({ trip }, i) => {
      const { id, post, plan } = await trip(auth, 'Nơi ' + i);
      const { requestId } = await plan();
      await post(`/${id}/ai-plans/${requestId}/locate`).expect(200);
    }),
  );
  expect(servers.every(({ calls }) => calls.length > 1)).toBe(true);
  expect(Math.min(...gaps(servers.flatMap(({ calls }) => calls)))).toBeGreaterThanOrEqual(SPACING);
}, 40_000);

it('TC-PLAN-01-29 (AC03): Nominatim từ chối thì nghỉ, lịch vẫn dùng được, log không có tên địa điểm', async () => {
  const auth = await organizer();
  const { calls, log, trip } = server(() => new Response(null, { status: 429 }));
  const { id, post, plan, items } = await trip(auth);
  const { requestId } = await plan();
  const locate = () => post(`/${id}/ai-plans/${requestId}/locate`).expect(200);
  await locate();
  const { preview } = (await locate()).body;
  expect(calls).toHaveLength(1);
  expect(preview.some((row: Item) => row.verified || row.placeChecked)).toBe(false);
  await post(`/${id}/ai-plans/${requestId}/apply`).expect(200);
  expect(await items()).toHaveLength(8);
  const lines = log.mock.calls.filter(([, message]) => message === 'geocode');
  expect(lines).toEqual([
    [
      'warn',
      'geocode',
      { tripId: id, durationMs: expect.any(Number), status: 'failed', httpStatus: 429 },
    ],
  ]);
});

it('TC-PLAN-01-30 (AC03, BR-11): không thấy đúng nơi thì không gán toạ độ, không hỏi lại', async () => {
  const auth = await organizer();
  const { calls, trip } = server((url) =>
    String(url).includes('bounded') ? place(url, []) : place(url),
  );
  const { id, post, plan, items } = await trip(auth);
  const { requestId } = await plan();
  await post(`/${id}/ai-plans/${requestId}/apply`).expect(200);
  const [target, ...others] = await items();
  await Promise.all(others.map((i) => db.doc(`trips/${id}/items/${i.id}`).delete()));
  expect((await post(`/${id}/items/locate`).expect(200)).body).toEqual({ pending: 0 });
  const [checked] = await items();
  expect(checked).toMatchObject({ verified: false, placeChecked: true });
  expect(checked).not.toHaveProperty('location');
  await post(`/${id}/items/locate`).expect(200);
  expect(calls).toHaveLength(2);

  // Sửa địa điểm thì được tìm lại
  await db.doc('system/geocoder').delete();
  await request(server().api)
    .patch(`/api/v1/trips/${id}/items/${target!.id}`)
    .set(auth)
    .send({ placeName: 'Chùa Thiên Mụ' })
    .expect(204);
  expect((await items())[0]).not.toHaveProperty('placeChecked');
});

it('TC-PLAN-01-31: thành viên không phải người tổ chức không gọi được', async () => {
  const [owner, other] = [await organizer(), await organizer()];
  const { api, trip } = server();
  const { id } = await trip(owner);
  await request(api).post(`/api/v1/trips/${id}/items/locate`).set(other).expect(403);
});
