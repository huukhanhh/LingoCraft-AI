import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/error-handler.js';
import { createGuards } from '../src/middleware/guards.js';
import { requestId } from '../src/middleware/request-id.js';
import { validate } from '../src/middleware/validate.js';
import { SECRET_TRIP_NAME, fakeDeps, token } from './fakes.js';

/**
 * App thử: gắn các bộ guard lên route giả có cùng dạng với bảng endpoint api-spec.md §3,
 * vì endpoint thật của chuyến và Admin thuộc story T4–T5.
 */
function guardedApp() {
  const deps = fakeDeps();
  const g = createGuards(deps);
  const ok = (_req: express.Request, res: express.Response) =>
    res.json({ ok: true, uid: res.locals.user?.uid });
  const app = express();
  app.use(requestId);
  app.use(express.json());
  app.get('/me', ...g.pendingOrActive, ok);
  app.get('/trips', ...g.user, ok);
  app.get('/admin/users', ...g.admin, ok);
  app.get('/trips/:tripId', ...g.tripMember, ok);
  app.patch('/trips/:tripId', ...g.tripOrganizer, ok);
  app.post(
    '/trips',
    ...g.user,
    validate(
      z.object({
        name: z.string().min(1, 'Nhập tên chuyến'),
        travelerCount: z.number().int().min(1).max(20),
      }),
    ),
    (req, res) => res.status(201).json(req.body),
  );
  app.use(errorHandler({ log: () => {} }));
  return { app, deps };
}

const bearer = (name: Parameters<typeof token>[0]) => `Bearer ${token(name)}`;

describe('US-SETUP-02-AC01 — không có phiên → 401, không có dữ liệu', () => {
  it('TC-SETUP-02-01: thiếu header Authorization → 401 unauthenticated', async () => {
    const res = await request(guardedApp().app).get('/trips');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: { code: 'unauthenticated', message: expect.any(String) } });
  });

  it('TC-SETUP-02-02: header sai dạng hoặc token hỏng → 401 unauthenticated', async () => {
    const { app } = guardedApp();
    for (const header of ['tok-member', 'Basic abc', 'Bearer', 'Bearer not-a-token']) {
      const res = await request(app).get('/trips').set('Authorization', header);
      expect(res.status, header).toBe(401);
      expect(res.body.error.code, header).toBe('unauthenticated');
      expect(res.body.ok, header).toBeUndefined();
    }
  });

  it('TC-SETUP-02-03: token hết hạn hoặc bị thu hồi → 401 session-expired', async () => {
    const { app } = guardedApp();
    for (const name of ['expired', 'revoked'] as const) {
      const res = await request(app).get('/trips').set('Authorization', bearer(name));
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('session-expired');
    }
  });

  it('TC-SETUP-02-04: không có phiên thì không đọc dữ liệu chuyến', async () => {
    const { app, deps } = guardedApp();
    await request(app).get('/trips/trip-x');
    expect(deps.tripReads).toEqual([]);
  });
});

describe('US-SETUP-02-AC02 — tài khoản bị khoá còn giữ phiên cũ → 403 account-locked', () => {
  it('TC-SETUP-02-05: user bị disabled (token cũ vẫn hợp lệ chữ ký) → 403 account-locked', async () => {
    const res = await request(guardedApp().app)
      .get('/trips')
      .set('Authorization', bearer('disabled'));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('account-locked');
  });

  it('TC-SETUP-02-06: claim status = locked → 403 account-locked ở mọi nhóm quyền, kể cả /me', async () => {
    const { app } = guardedApp();
    for (const path of ['/me', '/trips', '/admin/users', '/trips/trip-x']) {
      const res = await request(app).get(path).set('Authorization', bearer('lockedClaim'));
      expect(res.status, path).toBe(403);
      expect(res.body.error.code, path).toBe('account-locked');
    }
  });

  it('TC-SETUP-02-07: tài khoản pending chỉ gọi được route cho phép pending', async () => {
    const { app } = guardedApp();
    const me = await request(app).get('/me').set('Authorization', bearer('pending'));
    expect(me.status).toBe(200);
    const trips = await request(app).get('/trips').set('Authorization', bearer('pending'));
    expect(trips.status).toBe(403);
    expect(trips.body.error.code).toBe('account-pending');
  });
});

describe('US-SETUP-02-AC03 — vai trò user gọi API quản trị → 403', () => {
  it('TC-SETUP-02-08: user thường → 403 forbidden', async () => {
    const res = await request(guardedApp().app)
      .get('/admin/users')
      .set('Authorization', bearer('member'));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('forbidden');
  });

  it('TC-SETUP-02-09: admin → 200', async () => {
    const res = await request(guardedApp().app)
      .get('/admin/users')
      .set('Authorization', bearer('admin'));
    expect(res.status).toBe(200);
  });
});

describe('US-SETUP-02-AC04 — không phải thành viên chuyến X → 403, không lộ tên chuyến', () => {
  it('TC-SETUP-02-10: người ngoài đọc chuyến X → 403 not-trip-member, body không chứa tên chuyến', async () => {
    const res = await request(guardedApp().app)
      .get('/trips/trip-x')
      .set('Authorization', bearer('outsider'));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('not-trip-member');
    expect(JSON.stringify(res.body)).not.toContain(SECRET_TRIP_NAME);
    expect(JSON.stringify(res.body)).not.toContain('trip-x');
  });

  it('TC-SETUP-02-11: chuyến không tồn tại trả giống hệt người ngoài (không dò được id)', async () => {
    const { app } = guardedApp();
    const missing = await request(app)
      .get('/trips/khong-co')
      .set('Authorization', bearer('outsider'));
    const outsider = await request(app)
      .get('/trips/trip-x')
      .set('Authorization', bearer('outsider'));
    expect(missing.status).toBe(outsider.status);
    expect(missing.body).toEqual(outsider.body);
  });

  it('TC-SETUP-02-12: thành viên đọc được; chỉ Organizer sửa được', async () => {
    const { app } = guardedApp();
    expect(
      (await request(app).get('/trips/trip-x').set('Authorization', bearer('member'))).status,
    ).toBe(200);
    const memberPatch = await request(app)
      .patch('/trips/trip-x')
      .set('Authorization', bearer('member'));
    expect(memberPatch.status).toBe(403);
    expect(memberPatch.body.error.code).toBe('not-trip-organizer');
    expect(
      (await request(app).patch('/trips/trip-x').set('Authorization', bearer('organizer'))).status,
    ).toBe(200);
  });

  it('TC-SETUP-02-13: Admin không phải thành viên cũng không đọc được chuyến', async () => {
    const res = await request(guardedApp().app)
      .get('/trips/trip-x')
      .set('Authorization', bearer('admin'));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('not-trip-member');
  });
});

describe('Firebase gián đoạn', () => {
  it('TC-SETUP-02-28: verifier ném lỗi không phải AuthFailure → 500 internal, không phải 401', async () => {
    const deps = fakeDeps();
    deps.verifier.verify = async () => {
      throw Object.assign(new Error('connect ECONNREFUSED'), { code: 'app/network-error' });
    };
    const g = createGuards(deps);
    const app = express();
    app.use(requestId);
    app.get('/trips', ...g.user, (_req, res) => res.json({ ok: true }));
    app.use(errorHandler({ log: () => {} }));
    const res = await request(app).get('/trips').set('Authorization', bearer('member'));
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('internal');
  });
});

describe('Middleware validate (api-spec.md §2)', () => {
  it('TC-API-VAL-01: sai dữ liệu → 400 validation-failed kèm fields theo tên trường', async () => {
    const res = await request(guardedApp().app)
      .post('/trips')
      .set('Authorization', bearer('member'))
      .send({ name: '', travelerCount: 30 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation-failed');
    expect(res.body.error.fields).toMatchObject({
      name: 'Nhập tên chuyến',
      travelerCount: expect.any(String),
    });
  });

  it('TC-API-VAL-02: đúng dữ liệu → handler nhận body đã parse, bỏ trường lạ', async () => {
    const res = await request(guardedApp().app)
      .post('/trips')
      .set('Authorization', bearer('member'))
      .send({ name: 'Hội An', travelerCount: 4, organizerId: 'u-hacker' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ name: 'Hội An', travelerCount: 4 });
  });

  it('TC-API-VAL-03: kiểm quyền chạy trước validate (không phiên → 401, không phải 400)', async () => {
    const res = await request(guardedApp().app).post('/trips').send({});
    expect(res.status).toBe(401);
  });
});
