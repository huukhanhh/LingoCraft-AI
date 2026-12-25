import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { Timestamp } from 'firebase-admin/firestore';
import { createApp } from '../../src/create-app.js';
import { createFirebaseDeps } from '../../src/lib/deps.js';
import { firestore, firebaseAuth } from '../../src/lib/firebase-admin.js';
import { emulatorEnv, signIn } from './setup.js';
const env = emulatorEnv();
const db = firestore(env);
const sendOtp = vi.fn(async () => {});
const app = createApp({ env, deps: { ...createFirebaseDeps(env), mailer: { sendOtp } } });
const testEmail = () => randomUUID() + '@example.test';
const password = randomUUID();
const base = '/api/v1';
const trip = {
  name: 'Mùa hè',
  destination: 'Huế',
  startDate: '2027-05-02',
  endDate: '2027-05-05',
  travelerCount: 3,
};
async function active() {
  const email = testEmail();
  const { uid } = await firebaseAuth(env).createUser({ email, password });
  await firebaseAuth(env).setCustomUserClaims(uid, { status: 'active', role: 'user' });
  await db
    .collection('users')
    .doc(uid)
    .set({ uid, displayName: 'Thành viên', status: 'active', role: 'user', email });
  return { uid, auth: { Authorization: 'Bearer ' + (await signIn(email, password)) } };
}
it('TC-AUTH-02/03/07: đăng ký, OTP, quyền và lưu sở thích', async () => {
  const email = testEmail();
  let otp = '';
  const api = createApp({
    env,
    deps: {
      ...createFirebaseDeps(env),
      mailer: {
        sendOtp: async (_email, _name, code) => {
          otp = code;
        },
      },
    },
  });
  const input = { email, password, displayName: 'Hà An', role: 'admin' };
  const signup = await request(api)
    .post(base + '/auth/register')
    .send(input)
    .expect(201);
  expect(otp).toMatch(/^\d{6}$/);
  expect(signup.body).toEqual({ uid: expect.any(String) });
  await request(api)
    .post(base + '/auth/register')
    .send(input)
    .expect(409);
  const pending = { Authorization: 'Bearer ' + (await signIn(email, password)) };
  expect(
    (
      await request(api)
        .get(base + '/me')
        .set(pending)
        .expect(200)
    ).body,
  ).toMatchObject({ status: 'pending', role: 'user' });
  await request(api)
    .get(base + '/trips')
    .set(pending)
    .expect(403);
  await request(api)
    .post(base + '/auth/otp/resend')
    .set(pending)
    .expect(429);
  const verify = (code: string) =>
    request(api)
      .post(base + '/auth/otp/verify')
      .set(pending)
      .send({ code });
  expect(
    (await verify(otp === '000000' ? '111111' : '000000').expect(400)).body.error.attemptsLeft,
  ).toBe(4);
  await verify(otp).expect(200);
  const auth = { Authorization: 'Bearer ' + (await signIn(email, password)) };
  const prefs = { interests: ['am_thuc'], pace: 'thu_tha' };
  await request(api)
    .put(base + '/me/preferences')
    .set(auth)
    .send(prefs)
    .expect(204);
  expect(
    (
      await request(api)
        .get(base + '/me')
        .set(auth)
        .expect(200)
    ).body,
  ).toMatchObject({ ...prefs, status: 'active', role: 'user' });
});
it('TC-AUTH-02-03/03-03/04: lỗi gửi mail, hết hạn, hết số lần thử', async () => {
  sendOtp.mockRejectedValueOnce(new Error('smtp'));
  const email = testEmail();
  await request(app)
    .post(base + '/auth/register')
    .send({ email, password, displayName: 'Hà An' })
    .expect(502);
  const pending = { Authorization: 'Bearer ' + (await signIn(email, password)) };
  const { uid } = await firebaseAuth(env).getUserByEmail(email);
  const ref = db.collection('otpCodes').doc(uid);
  const verify = () =>
    request(app)
      .post(base + '/auth/otp/verify')
      .set(pending)
      .send({ code: '123456' });
  expect((await ref.get()).exists).toBe(false);
  const resend = () =>
    request(app)
      .post(base + '/auth/otp/resend')
      .set(pending);
  await resend().expect(200);
  await ref.update({ expiresAt: Timestamp.fromMillis(1), lastSentAt: Timestamp.fromMillis(1) });
  expect((await verify().expect(400)).body.error.code).toBe('otp-expired');
  await request(app)
    .post(base + '/auth/otp/resend')
    .set(pending)
    .expect(200);
  await ref.update({ attemptsLeft: 0 });
  expect((await verify().expect(429)).body.error.code).toBe('otp-attempts-exceeded');
});
it('TC-TRIP, TC-COLLAB-01/04: tham gia lặp, thu hồi, giao việc và phân quyền', async () => {
  const owner = await active(),
    member = await active(),
    guest = await active();
  const create = () =>
    request(app)
      .post(base + '/trips')
      .set(owner.auth)
      .set('Idempotency-Key', 'first')
      .send({ ...trip, organizerId: guest.uid });
  const { id } = (await create().expect(201)).body;
  expect((await create()).body.id).toBe(id);
  const path = base + '/trips/' + id;
  await request(app).get(path).set(member.auth).expect(403);
  expect(
    (
      await request(app)
        .get(base + '/trips')
        .set(member.auth)
    ).body,
  ).toEqual([]);
  const { code } = (
    await request(app)
      .post(path + '/invites')
      .set(owner.auth)
      .expect(201)
  ).body;
  const invite = base + '/invites/' + code;
  await request(app).get(invite).set(member.auth).expect(200);
  for (let n = 0; n < 2; n++)
    await request(app)
      .post(invite + '/accept')
      .set(member.auth)
      .expect(200);
  const view = (await request(app).get(path).set(member.auth).expect(200)).body;
  expect(view.memberIds).toEqual([owner.uid, member.uid]);
  expect(view.inviteLinks).toEqual([]);
  await request(app)
    .post(path + '/invites')
    .set(member.auth)
    .expect(403);
  const add = (assigneeId: string) =>
    request(app)
      .post(path + '/tasks')
      .set(owner.auth)
      .send({ title: 'Thuê xe', assigneeId });
  await add(guest.uid).expect(400);
  const task = path + '/tasks/' + (await add(member.uid).expect(201)).body.id;
  await request(app).patch(task).set(member.auth).send({ status: 'done' }).expect(200);
  await request(app).delete(task).set(member.auth).expect(403);
  await request(app)
    .post(invite + '/accept')
    .set(guest.auth)
    .expect(200);
  await request(app).patch(task).set(guest.auth).send({ status: 'todo' }).expect(403);
  await request(app).delete(task).set(owner.auth).expect(204);
  await request(app)
    .delete(path + '/invites/' + code)
    .set(owner.auth)
    .expect(204);
  await request(app).get(invite).set(guest.auth).expect(410);
});

it('TC-SHARE-01-01/02 (FR-34, DEC-17): link chỉ để xem, một link mỗi chuyến, tắt là hết xem', async () => {
  const owner = await active();
  const member = await active();
  const { id } = (
    await request(app)
      .post(base + '/trips')
      .set(owner.auth)
      .send(trip)
      .expect(201)
  ).body;
  const path = base + '/trips/' + id;
  const ref = db.collection('trips').doc(id);
  await ref.update({ memberIds: [owner.uid, member.uid] });
  await request(app)
    .post(path + '/items')
    .set(owner.auth)
    .send({ title: 'Đại Nội', day: 1, startTime: '08:00', estimatedCost: 200000 })
    .expect(204);
  const share = (auth: typeof owner.auth) =>
    request(app)
      .post(path + '/share')
      .set(auth);
  await share(member.auth).expect(403);
  const { code } = (await share(owner.auth).expect(201)).body;
  expect(code).toHaveLength(32);
  expect((await share(owner.auth).expect(201)).body.code).toBe(code);

  const view = (
    await request(app)
      .get(base + '/shared/' + code)
      .expect(200)
  ).body;
  expect(Object.keys(view).sort()).toEqual([
    'destination',
    'endDate',
    'items',
    'name',
    'startDate',
  ]);
  expect(view.items).toEqual([
    {
      id: expect.any(String),
      day: 1,
      order: 0,
      title: 'Đại Nội',
      startTime: '08:00',
      verified: false,
      source: 'manual',
    },
  ]);

  const off = (auth: typeof owner.auth) =>
    request(app)
      .delete(path + '/share')
      .set(auth);
  await off(member.auth).expect(403);
  await off(owner.auth).expect(204);
  const gone = await request(app)
    .get(base + '/shared/' + code)
    .expect(404);
  expect(gone.body.error.code).toBe('not-found');
  expect((await share(owner.auth).expect(201)).body.code).not.toBe(code);
});

import { valid, reply } from '../fixtures/ai/plan.js';
it('TC-ITEM, TC-PLAN-01 T5/T6/T8: lưu thứ tự, cache, giới hạn, áp dụng đúng một lần', async () => {
  const owner = await active();
  const member = await active();
  const send = vi.fn(async () => reply(valid));
  const api = createApp({
    env: {
      ...env,
      GEMINI_MODEL: 'test',
      GEMINI_API_KEY: 'test',
      AI_DAILY_LIMIT: 1,
    },
    deps: { ...createFirebaseDeps(env), fetch: send },
  });
  const { id } = (
    await request(api)
      .post(base + '/trips')
      .set(owner.auth)
      .send(trip)
      .expect(201)
  ).body;
  const path = base + '/trips/' + id;
  const { code } = (
    await request(api)
      .post(path + '/invites')
      .set(owner.auth)
      .expect(201)
  ).body;
  await request(api)
    .post(base + '/invites/' + code + '/accept')
    .set(member.auth)
    .expect(200);
  const create = (title: string, startTime: string) =>
    request(api)
      .post(path + '/items')
      .set(owner.auth)
      .send({ title, day: 1, startTime });
  await create('Ăn', '12:00').expect(204);
  await create('Tắm biển', '06:00').expect(204);
  const read = async () =>
    (await request(api).get(path).set(member.auth).expect(200)).body.items as {
      id: string;
      order: number;
      title: string;
    }[];
  const items = (await read()).sort((a, b) => a.order - b.order);
  expect(items.map((x) => x.title)).toEqual(['Tắm biển', 'Ăn']);
  await request(api)
    .put(path + '/days/1/order')
    .set(owner.auth)
    .send({ itemIds: items.map((x) => x.id).reverse() })
    .expect(204);
  expect((await read()).find((i) => i.order === 0)?.title).toBe('Ăn');
  await request(api)
    .patch(path + '/items/' + items[0]?.id)
    .set(owner.auth)
    .send({ title: 'Bơi' })
    .expect(204);
  await request(api)
    .delete(path + '/items/' + items[0]?.id)
    .set(member.auth)
    .expect(403);
  await request(api)
    .delete(path + '/items/' + items[0]?.id)
    .set(owner.auth)
    .expect(204);
  const generate = (auth: typeof owner.auth, note = '') =>
    request(api)
      .post(path + '/ai-plans')
      .set(auth)
      .send({ interests: [], pace: 'thu_tha', note });
  await generate(member.auth).expect(403);
  const { requestId } = (await generate(owner.auth).expect(200)).body;
  expect((await generate(owner.auth).expect(200)).body.requestId).toBe(requestId);
  expect((await generate(owner.auth, 'khác').expect(429)).body.error.code).toBe('ai-limit-reached');
  expect(send).toHaveBeenCalledTimes(1);
  const url = path + '/ai-plans/' + requestId;
  await request(api).get(url).set(owner.auth).expect(200);
  const apply = () =>
    request(api)
      .post(url + '/apply')
      .set(owner.auth);
  await apply().send({}).expect(409);
  await apply().send({ mode: 'replace' }).expect(200);
  const applied = await read();
  expect(applied).toHaveLength(8);
  await apply().send({ mode: 'replace' }).expect(200);
  expect(await read()).toEqual(applied);

  // Sau khi áp dụng, mở lại cùng yêu cầu vẫn miễn lượt và phải hỏi trước khi thay lịch.
  const reopened = (await generate(owner.auth).expect(200)).body;
  expect(reopened.status).toBe('succeeded');
  expect(reopened.requestId).not.toBe(requestId);
  expect((await generate(owner.auth).expect(200)).body.requestId).toBe(reopened.requestId);
  expect(send).toHaveBeenCalledTimes(1);
  await request(api)
    .post(path + '/ai-plans/' + reopened.requestId + '/apply')
    .set(owner.auth)
    .send({})
    .expect(409);
  expect(await read()).toEqual(applied);
});

it('TC-PLAN-01-39 (DEC-16): hết lượt vẫn xem lại và áp dụng lại được lịch đã tạo', async () => {
  const [owner, stranger] = [await active(), await active()];
  const send = vi.fn(async () => reply(valid));
  const api = createApp({
    env: { ...env, GEMINI_MODEL: 'test', GEMINI_API_KEY: 'test', AI_DAILY_LIMIT: 2 },
    deps: { ...createFirebaseDeps(env), fetch: send },
  });
  const post = (path: string, body: object = {}) =>
    request(api)
      .post(base + '/trips' + path)
      .set(owner.auth)
      .send(body);
  const { id } = (await post('', trip).expect(201)).body;
  const generate = (note: string) =>
    post(`/${id}/ai-plans`, { interests: ['am_thuc'], pace: 'thu_tha', note });
  const list = (auth = owner.auth) => request(api).get(`${base}/trips/${id}/ai-plans`).set(auth);
  const items = async () => {
    const found = await db.collection(`trips/${id}/items`).get();
    return found.docs.map((doc) => doc.get('aiRequestId') as string);
  };
  expect((await list().expect(200)).body).toEqual([]);
  const first = (await generate('A').expect(200)).body;
  const second = (await generate('B').expect(200)).body;
  await generate('C').expect(429);
  const [b, a] = (await list().expect(200)).body;
  expect(a).toEqual({
    ...first,
    createdAt: expect.stringMatching(/^\d{4}-.*Z$/),
    options: { interests: ['am_thuc'], pace: 'thu_tha', note: 'A' },
  });
  expect(b.requestId).toBe(second.requestId);

  const apply = (plan: string, mode?: string) => post(`/${id}/ai-plans/${plan}/apply`, { mode });
  await apply(a.requestId).expect(200);
  await apply(b.requestId, 'replace').expect(200);
  // Gửi lặp không ghi lại; chủ động dùng lại lịch cũ thì có
  await apply(a.requestId, 'replace').expect(200);
  expect(new Set(await items())).toEqual(new Set([b.requestId]));
  await apply(a.requestId, 'again').expect(200);
  expect(await items()).toEqual(Array(8).fill(a.requestId));

  // Bản mở lại để không tốn lượt không làm danh sách bị lặp
  const reopened = (await generate('A').expect(200)).body;
  expect(reopened.requestId).not.toBe(a.requestId);
  const again = (await list().expect(200)).body as { requestId: string; status: string }[];
  expect(again.map(({ requestId, status }) => [requestId, status])).toEqual([
    [b.requestId, 'applied'],
    [a.requestId, 'applied'],
  ]);
  expect(send).toHaveBeenCalledTimes(2);
  await list(stranger.auth).expect(403);
  // Chuyến đổi số người thì chi phí và lịch cũ không còn đúng
  await request(api)
    .patch(`${base}/trips/${id}`)
    .set(owner.auth)
    .send({ travelerCount: 5 })
    .expect(204);
  expect((await list().expect(200)).body).toEqual([]);
});

it('TC-COLLAB-01-05/06: lời mời hết hạn và giới hạn 20 thành viên', async () => {
  const owner = await active(),
    member = await active();
  const { id } = (
    await request(app)
      .post(base + '/trips')
      .set(owner.auth)
      .send(trip)
      .expect(201)
  ).body;
  const path = base + '/trips/' + id;
  await request(app).patch(path).set(owner.auth).send({ endDate: '2025-01-01' }).expect(400);
  await request(app).patch(path).set(owner.auth).send({ name: 'Huế tháng 5' }).expect(204);
  const { code } = (
    await request(app)
      .post(path + '/invites')
      .set(owner.auth)
      .expect(201)
  ).body;
  const join = () =>
    request(app)
      .post(base + '/invites/' + code + '/accept')
      .set(member.auth);
  await db
    .collection('trips')
    .doc(id)
    .update({ memberIds: [owner.uid, ...Array.from({ length: 19 }, () => randomUUID())] });
  expect((await join().expect(409)).body.error.code).toBe('trip-full');
  await db
    .collection('invites')
    .doc(code)
    .update({ expiresAt: Timestamp.fromMillis(1) });
  expect((await join().expect(410)).body.error.code).toBe('invite-expired');
});
it('TC-PLAN-01-10 (DEF-12): yêu cầu AI khác đầu vào khi đang chạy → 409, không trừ lượt, không nhận nhầm lịch', async () => {
  const owner = await active();
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  let started = () => {};
  const calling = new Promise<void>((resolve) => (started = resolve));
  const send = vi.fn(async () => {
    started();
    await gate;
    return reply(valid);
  });
  const api = createApp({
    env: {
      ...env,
      GEMINI_MODEL: 'test',
      GEMINI_API_KEY: 'test',
      AI_DAILY_LIMIT: 2,
    },
    deps: { ...createFirebaseDeps(env), fetch: send },
  });
  const { id } = (
    await request(api)
      .post(base + '/trips')
      .set(owner.auth)
      .send(trip)
      .expect(201)
  ).body;
  const generate = (note: string) =>
    request(api)
      .post(base + '/trips/' + id + '/ai-plans')
      .set(owner.auth)
      .send({ interests: [], pace: 'thu_tha', note });
  const first = generate('A').then((res) => res);
  await calling;
  expect((await generate('B').expect(409)).body.error.code).toBe('ai-in-progress');
  const same = (await generate('A').expect(202)).body;
  release();
  const done = await first;
  expect(done.status).toBe(200);
  expect(same.requestId).toBe(done.body.requestId);
  // Hạn mức 2: B bị từ chối không tốn lượt nên gửi lại vẫn được, lần khác nữa mới hết lượt
  await generate('B').expect(200);
  expect((await generate('C').expect(429)).body.error.code).toBe('ai-limit-reached');
});

it('TC-SETUP-03-03: đổi model hoặc prompt thì không dùng lại lịch cũ trong 24 giờ', async () => {
  const owner = await active();
  const send = vi.fn<typeof fetch>(async () => reply(valid));
  const app = (model: string) =>
    createApp({
      env: { ...env, GEMINI_MODEL: model, GEMINI_API_KEY: 'test' },
      deps: { ...createFirebaseDeps(env), fetch: send },
    });
  const { id } = (
    await request(app('a'))
      .post(base + '/trips')
      .set(owner.auth)
      .send(trip)
      .expect(201)
  ).body;
  const generate = async (model: string) =>
    (
      await request(app(model))
        .post(base + '/trips/' + id + '/ai-plans')
        .set(owner.auth)
        .send({ interests: [], pace: 'thu_tha' })
        .expect(200)
    ).body.requestId as string;
  const first = await generate('a');
  expect(await generate('a')).toBe(first);
  expect(send).toHaveBeenCalledTimes(1);
  const second = await generate('b');
  expect(second).not.toBe(first);
  await db.collection('aiRequests').doc(second).update({ promptVersion: 'p0' });
  expect(await generate('b')).not.toBe(second);
  expect(send).toHaveBeenCalledTimes(3);
});

it('TC-SETUP-03-02: lỗi dịch vụ hoàn lượt, đầu ra sai trừ lượt, log không chứa ghi chú', async () => {
  const owner = await active();
  const log = vi.fn();
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ error: { status: 'UNAVAILABLE' } }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ error: { status: 'UNAVAILABLE' } }, { status: 503 }))
    .mockImplementation(async () => reply({ days: [] }));
  const api = createApp({
    env: {
      ...env,
      GEMINI_MODEL: 'test',
      GEMINI_API_KEY: 'test',
      AI_DAILY_LIMIT: 1,
    },
    deps: { ...createFirebaseDeps(env), fetch: send },
    logger: { log },
  });
  const { id } = (
    await request(api)
      .post(base + '/trips')
      .set(owner.auth)
      .send(trip)
      .expect(201)
  ).body;
  const note = randomUUID();
  const call = () =>
    request(api)
      .post(base + '/trips/' + id + '/ai-plans')
      .set(owner.auth)
      .send({ note, interests: [], pace: 'thu_tha' });
  await call().expect(503);
  await call().expect(502);
  await call().expect(429);
  // Lần đầu gọi lại một lần vì 503 (TC-PLAN-01-18), lần sau gọi lại một lần vì thiếu ngày
  expect(send).toHaveBeenCalledTimes(4);
  expect(JSON.stringify(log.mock.calls)).not.toContain(note);
  expect(log).toHaveBeenCalledWith(
    'warn',
    'ai-plan',
    expect.objectContaining({
      status: 'failed',
      durationMs: expect.any(Number),
      geminiHttpStatus: 503,
      geminiReason: 'UNAVAILABLE',
    }),
  );
});
it('TC-PLAN-01-17 (DEF-32): chưa tìm vị trí vẫn tạo và áp dụng được lịch AI', async () => {
  const owner = await active();
  const send = vi.fn<typeof fetch>(async () => reply(valid));
  const api = createApp({
    env: { ...env, GEMINI_MODEL: 'test', GEMINI_API_KEY: 'test' },
    deps: { ...createFirebaseDeps(env), fetch: send },
  });
  const { id } = (
    await request(api)
      .post(base + '/trips')
      .set(owner.auth)
      .send(trip)
      .expect(201)
  ).body;
  const plans = base + '/trips/' + id + '/ai-plans';
  const { requestId, preview } = (
    await request(api).post(plans).set(owner.auth).send({ interests: [], pace: 'thu_tha' })
  ).body;
  expect(preview).toHaveLength(8);
  await request(api)
    .post(plans + '/' + requestId + '/apply')
    .set(owner.auth)
    .send({})
    .expect((res) => expect(res.status).toBeLessThan(300));
  const items = await db.collection('trips').doc(id).collection('items').get();
  expect(items.size).toBe(8);
  expect(items.docs.every((d) => d.get('verified') === false && !d.get('location'))).toBe(true);
  expect(send).toHaveBeenCalledTimes(1);
});
it('TC-BUDGET-01…05: ngân sách nhóm, ghi chi một lần, quyền xem và hiệu lực quyết toán', async () => {
  const owner = await active(),
    member = await active(),
    other = await active();
  const { id } = (
    await request(app)
      .post(base + '/trips')
      .set(owner.auth)
      .send(trip)
      .expect(201)
  ).body;
  const path = base + '/trips/' + id;
  const { code } = (
    await request(app)
      .post(path + '/invites')
      .set(owner.auth)
      .expect(201)
  ).body;
  for (const u of [member, other])
    await request(app)
      .post(base + '/invites/' + code + '/accept')
      .set(u.auth)
      .expect(200);
  await request(app)
    .put(path + '/budget')
    .set(member.auth)
    .send({ total: 1000001 })
    .expect(403);
  await request(app)
    .put(path + '/budget')
    .set(owner.auth)
    .send({ total: 1000001, ratios: { food: 20, transport: 20, lodging: 20, reserve: 20 } })
    .expect(400);
  await request(app)
    .put(path + '/budget')
    .set(owner.auth)
    .send({ total: 1000001 })
    .expect(204);
  const input = {
    amount: 100000,
    category: 'food',
    description: 'Ăn trưa',
    date: trip.startDate,
    payerId: owner.uid,
    sharerIds: [owner.uid, member.uid],
  };
  const add = () =>
    request(app)
      .post(path + '/expenses')
      .set(member.auth)
      .set('Idempotency-Key', 'first');
  await add()
    .send({ ...input, payerId: 'unknown' })
    .expect(400);
  const cost = path + '/expenses/' + (await add().send(input).expect(201)).body.id;
  await add().send(input).expect(201);
  await request(app).delete(cost).set(other.auth).expect(403);
  await request(app)
    .post(path + '/settlements')
    .set(other.auth)
    .expect(204);
  const view = async () => (await request(app).get(path).set(other.auth).expect(200)).body.budget;
  const budget = await view();
  expect(budget.spent).toBe(100000);
  const qr = path + '/settlements/0/qr?version=' + encodeURIComponent(budget.settlement.computedAt);
  await request(app).get(qr).set(other.auth).expect(403);
  const payee = { bankBin: '970416', accountNo: '0000000000', accountName: 'DEMO TEST' };
  await request(app)
    .put(path + '/payees/me')
    .set(owner.auth)
    .send(payee)
    .expect(204);
  expect((await view()).payee).toBeUndefined();
  expect((await request(app).get(qr).set(member.auth).expect(200)).body).toMatchObject({
    amount: 50000,
    payee,
  });
  await request(app).patch(cost).set(owner.auth).send({ amount: 80000 }).expect(200);
  expect((await view()).settlement.status).toBe('stale');
  await request(app).get(qr).set(member.auth).expect(409);
  await request(app).delete(cost).set(member.auth).expect(204);
  expect((await view()).spent).toBe(0);
});
it('TC-AUTH-06: hồ sơ riêng tư, tên mới đồng bộ đến thành viên', async () => {
  const user = await active();
  const other = await active();
  const { id } = (
    await request(app)
      .post(base + '/trips')
      .set(user.auth)
      .send(trip)
      .expect(201)
  ).body;
  const edit = (fields: object) =>
    request(app)
      .patch(base + '/me/profile')
      .set(user.auth)
      .send(fields);
  await edit({ uid: other.uid, displayName: 'Thử' }).expect(403);
  await edit({ displayName: ' ' }).expect(400);
  await edit({ avatarUrl: 'invalid' }).expect(400);
  await edit({
    displayName: 'An An',
    phone: '0123456789',
    email: 'other@example.test',
    role: 'admin',
  }).expect(204);
  const me = (
    await request(app)
      .get(base + '/me')
      .set(user.auth)
      .expect(200)
  ).body;
  expect(me).toMatchObject({ displayName: 'An An', phone: '0123456789', role: 'user' });
  expect(me.email).not.toBe('other@example.test');
  const data = (
    await request(app)
      .get(base + '/trips/' + id)
      .set(user.auth)
      .expect(200)
  ).body;
  expect(data.members[0]).toMatchObject({ displayName: 'An An' });
  expect(data.members[0]).not.toHaveProperty('phone');
});
it('TC-ADMIN-01/02: quyền, thu hồi phiên, lỗi email, nhật ký và mở khoá', async () => {
  const admin = await active(),
    user = await active();
  const auth = firebaseAuth(env);
  const email = (await auth.getUser(admin.uid)).email!;
  await auth.setCustomUserClaims(admin.uid, { role: 'admin', status: 'active' });
  await db.collection('users').doc(admin.uid).update({ role: 'admin' });
  const header = { Authorization: 'Bearer ' + (await signIn(email, password)) };
  const path = base + '/admin/users/';
  const reason = 'Tạm khoá theo yêu cầu';
  await request(app).get(path).set(user.auth).expect(403);
  await request(app)
    .post(path + user.uid + '/lock')
    .set(user.auth)
    .send({ reason })
    .expect(403);
  await request(app)
    .post(path + admin.uid + '/lock')
    .set(header)
    .send({ reason })
    .expect(400);
  await request(app)
    .post(path + user.uid + '/lock')
    .set(header)
    .send({ reason: ' ' })
    .expect(400);
  const target = (await auth.getUser(user.uid)).email!;
  const rows = (await request(app).get(path).query({ q: target }).set(header).expect(200)).body;
  expect(rows).toEqual([
    { uid: user.uid, email: target, displayName: 'Thành viên', role: 'user', status: 'active' },
  ]);
  // DEF-27: tìm tên không phân biệt hoa thường
  for (const q of ['thành viên', 'THÀNH V', 'Thành Viên'])
    expect(
      (await request(app).get(path).query({ q }).set(header).expect(200)).body.map(
        (u: { displayName: string }) => u.displayName,
      ),
    ).toContain('Thành viên');
  const lock = await request(app)
    .post(path + user.uid + '/lock')
    .set(header)
    .send({ reason })
    .expect(200);
  expect(lock.body).toEqual({ status: 'locked', result: 'email-failed' });
  expect((await auth.getUser(user.uid)).disabled).toBe(true);
  await request(app)
    .get(base + '/me')
    .set(user.auth)
    .expect(403);
  await request(app)
    .post(path + user.uid + '/unlock')
    .set(header)
    .send({ reason })
    .expect(200);
  const token = await signIn(target, password);
  await request(app)
    .get(base + '/me')
    .set('Authorization', 'Bearer ' + token)
    .expect(200);
  await request(app)
    .get(base + '/admin/audit')
    .set('Authorization', 'Bearer ' + token)
    .expect(403);
  const entries = (
    await request(app)
      .get(base + '/admin/audit')
      .set(header)
      .expect(200)
  ).body;
  expect(entries.filter((row: { targetUid: string }) => row.targetUid === user.uid)).toEqual(
    ['unlock', 'lock'].map((action) =>
      expect.objectContaining({
        action,
        reason,
        result: 'email-failed',
        actorUid: admin.uid,
        actor: `Thành viên (${email})`,
        target: `Thành viên (${target})`,
      }),
    ),
  );
});
