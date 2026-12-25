import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { Timestamp } from 'firebase-admin/firestore';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/create-app.js';
import { createFirebaseDeps } from '../../src/lib/deps.js';
import { firebaseAuth, firestore } from '../../src/lib/firebase-admin.js';
import { budgetService } from '../../src/services/budget.js';
import { commentService } from '../../src/services/comments.js';
import { tripService } from '../../src/services/trips.js';
import { emulatorEnv, signIn } from './setup.js';

const env = emulatorEnv();
const db = firestore(env);
const app = createApp({ env, deps: createFirebaseDeps(env) });
const base = '/api/v1';
const password = randomUUID();

async function activeUser(displayName: string) {
  const email = `${randomUUID()}@example.test`;
  const { uid } = await firebaseAuth(env).createUser({ email, password });
  await firebaseAuth(env).setCustomUserClaims(uid, { status: 'active', role: 'user' });
  await db
    .collection('users')
    .doc(uid)
    .set({ uid, displayName, email, status: 'active', role: 'user' });
  return {
    uid,
    displayName,
    auth: { Authorization: 'Bearer ' + (await signIn(email, password)) },
  };
}

async function createRichTrip() {
  const [owner, member, outsider] = await Promise.all([
    activeUser('An Tổ chức'),
    activeUser('Bình Thành viên'),
    activeUser('Chi Người ngoài'),
  ]);
  const { id } = (
    await request(app)
      .post(`${base}/trips`)
      .set(owner.auth)
      .send({
        name: 'Phú Quốc 4N3Đ',
        destination: 'Phú Quốc',
        startDate: '2028-08-01',
        endDate: '2028-08-04',
        travelerCount: 2,
      })
      .expect(201)
  ).body as { id: string };
  const path = `${base}/trips/${id}`;

  // Mời thành viên, tạo thêm 1 link mời đang chờ và 1 link chỉ để xem
  const { code: inviteCode } = (
    await request(app).post(`${path}/invites`).set(owner.auth).expect(201)
  ).body as { code: string };
  await request(app).post(`${base}/invites/${inviteCode}/accept`).set(member.auth).expect(200);
  const { code: pendingInvite } = (
    await request(app).post(`${path}/invites`).set(owner.auth).expect(201)
  ).body as { code: string };
  const { code: shareCode } = (await request(app).post(`${path}/share`).set(owner.auth).expect(201))
    .body as { code: string };

  // Tạo dữ liệu ở mọi collection con: items, tasks, comments, budget, expenses, settlements, payees
  await request(app)
    .post(`${path}/items`)
    .set(owner.auth)
    .send({ day: 1, title: 'Lặn ngắm san hô', startTime: '09:00' })
    .expect(204);
  await request(app)
    .post(`${path}/tasks`)
    .set(owner.auth)
    .send({ title: 'Đặt vé máy bay', assigneeId: member.uid })
    .expect(201);
  await request(app)
    .post(`${path}/comments`)
    .set(member.auth)
    .send({ text: 'Hẹn gặp ở sân bay nhé' })
    .expect(201);
  await request(app).put(`${path}/budget`).set(owner.auth).send({ total: 6000000 }).expect(204);
  await request(app)
    .post(`${path}/expenses`)
    .set(owner.auth)
    .send({
      description: 'Đặt cọc resort',
      amount: 1500000,
      category: 'lodging',
      date: '2028-08-01',
      payerId: owner.uid,
      sharerIds: [owner.uid, member.uid],
    })
    .expect(201);
  await request(app).post(`${path}/settlements`).set(owner.auth).expect(204);
  await request(app)
    .put(`${path}/payees/me`)
    .set(owner.auth)
    .send({ bankBin: '970416', accountNo: '0000000000', accountName: 'AN TO CHUC' })
    .expect(204);

  // Thêm bản ghi aiRequests gắn với chuyến này
  await db
    .collection('aiRequests')
    .doc(`req-${id}`)
    .set({
      id: `req-${id}`,
      tripId: id,
      uid: owner.uid,
      status: 'succeeded',
      createdAt: Timestamp.now(),
    });

  return { id, path, owner, member, outsider, inviteCode, pendingInvite, shareCode };
}

describe('Task 3: Xoá chuyến (DEC-23)', () => {
  it('TC-TRIP-DELETE-01-01: chưa đăng nhập nhận 401; thành viên thường và người ngoài nhận 403, dữ liệu không đổi', async () => {
    const { id, path, owner, member, outsider, shareCode } = await createRichTrip();

    await request(app).delete(path).expect(401);
    expect((await request(app).delete(path).set(member.auth).expect(403)).body.error.code).toBe(
      'not-trip-organizer',
    );
    expect((await request(app).delete(path).set(outsider.auth).expect(403)).body.error.code).toBe(
      'not-trip-member',
    );

    // Dữ liệu chuyến và link chia sẻ vẫn còn nguyên
    expect((await db.collection('trips').doc(id).get()).exists).toBe(true);
    await request(app).get(path).set(owner.auth).expect(200);
    await request(app).get(`${base}/shared/${shareCode}`).expect(200);
  });

  it('TC-TRIP-DELETE-01-02/03/04: người tổ chức xoá chuyến → 204, mất khỏi danh sách, link hết dùng, không còn dữ liệu sót', async () => {
    const { id, path, owner, member, outsider, inviteCode, pendingInvite, shareCode } =
      await createRichTrip();

    // Tạo một chuyến khác của cùng người tổ chức để chắc chắn không xoá nhầm
    const { id: otherId } = (
      await request(app)
        .post(`${base}/trips`)
        .set(owner.auth)
        .send({
          name: 'Chuyến còn lại',
          destination: 'Huế',
          startDate: '2028-09-01',
          endDate: '2028-09-02',
          travelerCount: 2,
        })
        .expect(201)
    ).body as { id: string };
    await db
      .collection('aiRequests')
      .doc(`req-${otherId}`)
      .set({
        id: `req-${otherId}`,
        tripId: otherId,
        uid: owner.uid,
        status: 'succeeded',
        createdAt: Timestamp.now(),
      });

    await request(app).delete(path).set(owner.auth).expect(204);

    // Chuyến không còn trong danh sách của mọi thành viên và không mở được nữa
    const ownerTrips = (await request(app).get(`${base}/trips`).set(owner.auth).expect(200))
      .body as { id: string }[];
    const memberTrips = (await request(app).get(`${base}/trips`).set(member.auth).expect(200))
      .body as { id: string }[];
    expect(ownerTrips.map((t) => t.id)).toEqual([otherId]);
    expect(memberTrips).toEqual([]);
    await request(app).get(path).set(owner.auth).expect(403);
    await request(app).get(path).set(member.auth).expect(403);

    // Link mời và link chỉ để xem hết dùng được
    for (const code of [inviteCode, pendingInvite]) {
      expect(
        (await request(app).get(`${base}/invites/${code}`).set(outsider.auth).expect(404)).body
          .error.code,
      ).toBe('invite-not-found');
      expect(
        (await request(app).post(`${base}/invites/${code}/accept`).set(outsider.auth).expect(404))
          .body.error.code,
      ).toBe('invite-not-found');
    }
    await request(app).get(`${base}/shared/${shareCode}`).expect(404);

    // Không còn dữ liệu sót: document trips/{id}, mọi collection con, invites và aiRequests
    const tripRef = db.collection('trips').doc(id);
    expect((await tripRef.get()).exists).toBe(false);
    for (const sub of [
      'members',
      'items',
      'tasks',
      'comments',
      'budget',
      'expenses',
      'settlements',
      'payees',
    ]) {
      expect((await tripRef.collection(sub).get()).empty).toBe(true);
    }
    expect((await db.collection('invites').where('tripId', '==', id).get()).empty).toBe(true);
    expect((await db.collection('aiRequests').where('tripId', '==', id).get()).empty).toBe(true);

    // Chuyến khác và aiRequests của chuyến khác vẫn còn nguyên
    expect((await db.collection('trips').doc(otherId).get()).exists).toBe(true);
    expect((await db.collection('aiRequests').doc(`req-${otherId}`).get()).exists).toBe(true);
  });

  it('TC-TRIP-DELETE-01-10: xoá nhiều đợt và chặn các thao tác đã qua middleware trước khi xoá', async () => {
    const { id, path, owner } = await createRichTrip();
    const trip = db.collection('trips').doc(id);
    const batch = db.batch();
    for (let i = 0; i < 400; i++) batch.create(db.collection('invites').doc(), { tripId: id });
    await batch.commit();

    await request(app).delete(path).set(owner.auth).expect(204);
    await request(app).delete(path).set(owner.auth).expect(403);
    // Mô phỏng request đã qua kiểm quyền nhưng service ghi dữ liệu sau DELETE.
    await expect(tripService(db, owner.uid).invite(id)).rejects.toMatchObject({
      code: 'not-found',
    });
    await expect(
      commentService(trip, owner.uid).create({ text: 'Gửi muộn' }),
    ).rejects.toMatchObject({ code: 'not-found' });
    await expect(
      budgetService(trip, owner.uid).bank({
        bankBin: '123456',
        accountNo: '1234',
        accountName: 'DEMO',
      }),
    ).rejects.toMatchObject({ code: 'not-found' });
    expect((await db.collection('invites').where('tripId', '==', id).get()).empty).toBe(true);
    expect((await trip.collection('payees').get()).empty).toBe(true);
    expect((await trip.collection('comments').get()).empty).toBe(true);
  });

  it('TC-TRIP-DELETE-01-11: lỗi giữa lúc dọn vẫn thu hồi quyền và cho Organizer xoá lại', async () => {
    const { id, path, owner, member, shareCode } = await createRichTrip();
    const trip = db.collection('trips').doc(id);
    const failure = vi
      .spyOn(db, 'recursiveDelete')
      .mockRejectedValueOnce(new Error('Giả lập lỗi dọn dữ liệu'));
    try {
      await request(app).delete(path).set(owner.auth).expect(500);
      expect(failure).toHaveBeenCalledOnce();
    } finally {
      failure.mockRestore();
    }
    expect((await trip.get()).get('memberIds')).toEqual([owner.uid]);
    await request(app).get(path).set(member.auth).expect(403);
    await request(app).get(path).set(owner.auth).expect(200);
    await request(app)
      .get(base + '/shared/' + shareCode)
      .expect(404);
    await request(app)
      .post(path + '/share')
      .set(owner.auth)
      .expect(404);
    const late = db.collection('invites').doc();
    await late.set({
      tripId: id,
      status: 'active',
      expiresAt: Timestamp.fromMillis(Date.now() + 60000),
    });
    await request(app)
      .post(base + '/invites/' + late.id + '/accept')
      .set(member.auth)
      .expect(404);

    await request(app).delete(path).set(owner.auth).expect(204);
    expect((await trip.get()).exists).toBe(false);
    expect(await trip.listCollections()).toHaveLength(0);
    for (const name of ['invites', 'aiRequests'])
      expect((await db.collection(name).where('tripId', '==', id).get()).empty).toBe(true);
  });
});
