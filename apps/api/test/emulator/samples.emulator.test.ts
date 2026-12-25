import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Item, ReadyPlan, SamplePlan } from '@trekmate/shared';
import { createApp } from '../../src/create-app.js';
import { createFirebaseDeps } from '../../src/lib/deps.js';
import { firestore, firebaseAuth } from '../../src/lib/firebase-admin.js';
import { reply, valid } from '../fixtures/ai/plan.js';
import { emulatorEnv, signIn } from './setup.js';

const env = { ...emulatorEnv(), GEMINI_MODEL: 'test', GEMINI_API_KEY: 'test', AI_DAILY_LIMIT: 3 };
const db = firestore(env);
const send = vi.fn(async () => reply(valid));
const api = createApp({ env, deps: { ...createFirebaseDeps(env), fetch: send } });

beforeEach(async () => {
  await db.recursiveDelete(db.collection('planSamples'));
  send.mockClear();
});

async function organizer() {
  const [email, password] = [randomUUID() + '@example.test', randomUUID()];
  const { uid } = await firebaseAuth(env).createUser({ email, password });
  await firebaseAuth(env).setCustomUserClaims(uid, { status: 'active', role: 'user' });
  await db.doc('users/' + uid).set({ uid, displayName: 'An', status: 'active', email });
  const auth = { Authorization: 'Bearer ' + (await signIn(email, password)) };
  const post = (path: string, body: object = {}) =>
    request(api)
      .post('/api/v1/trips' + path)
      .set(auth)
      .send(body);
  async function trip(change: object = {}) {
    const { id } = (
      await post('', {
        name: 'Hè',
        destination: 'Huế',
        startDate: '2027-05-02',
        endDate: '2027-05-05',
        travelerCount: 2,
        ...change,
      }).expect(201)
    ).body;
    const root = `/${id}/ai-plans`;
    return {
      id: id as string,
      generate: (options: object = {}) =>
        post(root, { interests: ['am_thuc'], pace: 'thu_tha', ...options }).expect(200),
      samples: async () =>
        (
          await request(api)
            .get('/api/v1/trips' + root + '/samples')
            .set(auth)
            .expect(200)
        ).body as SamplePlan[],
      open: (sample: string) => post(root + '/samples/' + sample),
      apply: (plan: string) => post(`${root}/${plan}/apply`).expect(200),
    };
  }
  return { uid, auth, trip };
}

it('TC-PLAN-01-40 (F-S2-04, DEC-22): chuyến khác dùng lịch mẫu, không gọi Gemini, không tốn lượt', async () => {
  const [an, binh] = [await organizer(), await organizer()];
  await (await an.trip()).generate();
  expect(send).toHaveBeenCalledTimes(1);
  // Không lưu gì về người tạo
  const [stored] = (await db.collection('planSamples').get()).docs;
  expect(JSON.stringify(stored!.data())).not.toContain(an.uid);

  const trip = await binh.trip({ destination: 'huế', travelerCount: 5 });
  const [sample, ...rest] = await trip.samples();
  expect(rest).toEqual([]);
  expect(sample).toEqual({
    id: stored!.id,
    pace: 'thu_tha',
    interests: ['am_thuc'],
    activities: 8,
  });

  const plan = (await trip.open(sample!.id).expect(200)).body as ReadyPlan;
  expect(plan.preview).toHaveLength(8);
  // 20.000 ₫ mỗi người, chuyến này 5 người
  expect(plan.preview[0]!.estimatedCost).toBe(100_000);
  // Bấm lại thì vẫn một bản
  expect((await trip.open(sample!.id).expect(200)).body).toEqual(plan);
  await trip.apply(plan.requestId);
  const items = await db.collection(`trips/${trip.id}/items`).get();
  expect(items.docs.map((d) => (d.data() as Item).estimatedCost)).toEqual(Array(8).fill(100_000));
  expect(send).toHaveBeenCalledTimes(1);
  const usage = await db.collection('aiUsage').where('uid', '==', binh.uid).get();
  expect(usage.empty).toBe(true);

  // Tự tạo với cùng lựa chọn thì vẫn được lịch mới từ Gemini
  await trip.generate();
  expect(send).toHaveBeenCalledTimes(2);
});

it('TC-PLAN-01-43 (DEC-22): lịch có thông tin riêng không thành mẫu; khác số ngày hoặc quá hạn thì không dùng', async () => {
  const an = await organizer();
  await (await an.trip()).generate({ note: 'Bà ngoại đi xe lăn' });
  await (await an.trip()).generate({ budgetPerPerson: 1_000_000 });
  await (await an.trip({ destination: 'Nhà cô Lan, Huế' })).generate();
  expect((await db.collection('planSamples').get()).empty).toBe(true);

  const binh = await organizer();
  const own = await binh.trip();
  await own.generate();
  // Đã có trong "Lịch đã tạo" của chuyến này nên không hiện thành mẫu nữa
  expect(await own.samples()).toEqual([]);
  const trip = await binh.trip();
  const [sample] = await trip.samples();
  const short = await binh.trip({ endDate: '2027-05-03' });
  expect(await short.samples()).toEqual([]);
  await short.open(sample!.id).expect(404);
  await db.doc('planSamples/' + sample!.id).update({ createdAt: new Date('2026-01-01') });
  expect(await trip.samples()).toEqual([]);
  await trip.open(sample!.id).expect(404);

  const path = `/api/v1/trips/${trip.id}/ai-plans/samples`;
  await request(api).get(path).set(an.auth).expect(403);
  await request(api)
    .post(path + '/' + sample!.id)
    .set(an.auth)
    .expect(403);
});
