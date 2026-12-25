import { budgetService } from '../../src/services/budget.js';
import { commentService } from '../../src/services/comments.js';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Task, TripComment, TripView } from '@trekmate/shared';
import { createApp } from '../../src/create-app.js';
import { createFirebaseDeps } from '../../src/lib/deps.js';
import { firebaseAuth, firestore } from '../../src/lib/firebase-admin.js';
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

async function setupTrip() {
  const [owner, memberA, memberB, outsider] = await Promise.all([
    activeUser('An Tổ chức'),
    activeUser('Bình Thành viên'),
    activeUser('Chi Thành viên'),
    activeUser('Dũng Người ngoài'),
  ]);
  const { id } = (
    await request(app)
      .post(`${base}/trips`)
      .set(owner.auth)
      .send({
        name: 'Đà Nẵng 3N2Đ',
        destination: 'Đà Nẵng',
        startDate: '2028-08-01',
        endDate: '2028-08-03',
        travelerCount: 3,
      })
      .expect(201)
  ).body as { id: string };
  const path = `${base}/trips/${id}`;
  const { code } = (await request(app).post(`${path}/invites`).set(owner.auth).expect(201))
    .body as { code: string };
  for (const person of [memberA, memberB]) {
    await request(app).post(`${base}/invites/${code}/accept`).set(person.auth).expect(200);
  }
  return { id, path, code, owner, memberA, memberB, outsider };
}

describe('Task 4: Rời chuyến và mời thành viên ra (DEC-24)', () => {
  it('TC-TRIP-LEAVE-01-01: chưa đăng nhập 401; người ngoài 403; thành viên thường mời người khác ra 403', async () => {
    const { path, owner, memberA, memberB, outsider } = await setupTrip();

    await request(app).delete(`${path}/members/${memberA.uid}`).expect(401);

    expect(
      (await request(app).delete(`${path}/members/${memberA.uid}`).set(outsider.auth).expect(403))
        .body.error.code,
    ).toBe('not-trip-member');

    // Thành viên thường mời thành viên khác hoặc người tổ chức ra → 403 forbidden
    expect(
      (await request(app).delete(`${path}/members/${memberB.uid}`).set(memberA.auth).expect(403))
        .body.error.code,
    ).toBe('forbidden');
    expect(
      (await request(app).delete(`${path}/members/${owner.uid}`).set(memberA.auth).expect(403)).body
        .error.code,
    ).toBe('forbidden');

    // Dữ liệu thành viên vẫn giữ nguyên
    const view = (await request(app).get(path).set(owner.auth).expect(200)).body as TripView;
    expect(view.memberIds).toEqual(expect.arrayContaining([owner.uid, memberA.uid, memberB.uid]));
  });

  it('TC-TRIP-LEAVE-01-02: người tổ chức không thể rời chuyến của mình', async () => {
    const { path, owner } = await setupTrip();

    const res = await request(app)
      .delete(`${path}/members/${owner.uid}`)
      .set(owner.auth)
      .expect(400);
    expect(res.body.error.code).toBe('validation-failed');
    expect(res.body.error.message).toContain('Xoá chuyến');

    const view = (await request(app).get(path).set(owner.auth).expect(200)).body as TripView;
    expect(view.memberIds).toContain(owner.uid);
  });

  it('TC-TRIP-LEAVE-01-03: người là người trả hoặc người cùng chia trong khoản chi thì chưa rời hay bị mời ra được', async () => {
    const { path, owner, memberA, memberB } = await setupTrip();

    // memberA là người trả (payerId), memberB là người cùng chia (sharerIds)
    await request(app)
      .post(`${path}/expenses`)
      .set(owner.auth)
      .send({
        amount: 300000,
        description: 'Bữa tối hải sản',
        date: '2028-08-01',
        category: 'food',
        payerId: memberA.uid,
        sharerIds: [owner.uid, memberB.uid],
      })
      .expect(201);

    // Người trả tự rời → 400
    const leavePayer = await request(app)
      .delete(`${path}/members/${memberA.uid}`)
      .set(memberA.auth)
      .expect(400);
    expect(leavePayer.body.error.message).toBe('Còn khoản chi chung, hãy xử lý trước');

    // Người tổ chức mời người trả ra → 400
    const kickPayer = await request(app)
      .delete(`${path}/members/${memberA.uid}`)
      .set(owner.auth)
      .expect(400);
    expect(kickPayer.body.error.message).toBe('Còn khoản chi chung, hãy xử lý trước');

    // Người cùng chia tự rời → 400
    const leaveSharer = await request(app)
      .delete(`${path}/members/${memberB.uid}`)
      .set(memberB.auth)
      .expect(400);
    expect(leaveSharer.body.error.message).toBe('Còn khoản chi chung, hãy xử lý trước');

    // Người tổ chức mời người cùng chia ra → 400
    const kickSharer = await request(app)
      .delete(`${path}/members/${memberB.uid}`)
      .set(owner.auth)
      .expect(400);
    expect(kickSharer.body.error.message).toBe('Còn khoản chi chung, hãy xử lý trước');

    // Cả hai vẫn còn trong chuyến
    const view = (await request(app).get(path).set(owner.auth).expect(200)).body as TripView;
    expect(view.memberIds).toEqual(expect.arrayContaining([owner.uid, memberA.uid, memberB.uid]));
  });

  it('TC-TRIP-LEAVE-01-04/06: thành viên tự rời → 204, mất quyền xem, xoá members/payees, bỏ giao việc, giữ bình luận tên "Thành viên"', async () => {
    const { id, path, code, owner, memberA, memberB } = await setupTrip();

    // Lưu thông tin nhận tiền của memberA và tính thử một bản quyết toán
    await request(app)
      .put(`${path}/payees/me`)
      .set(memberA.auth)
      .send({ bankBin: '970436', accountNo: '0123456789', accountName: 'BINH NGUYEN' })
      .expect(204);
    await request(app).post(`${path}/settlements`).set(owner.auth).expect(204);

    // Giao việc cho memberA và một việc khác cho memberB
    const taskA = (
      await request(app)
        .post(`${path}/tasks`)
        .set(owner.auth)
        .send({ title: 'Đặt xe máy', assigneeId: memberA.uid })
        .expect(201)
    ).body as { id: string };
    const taskB = (
      await request(app)
        .post(`${path}/tasks`)
        .set(owner.auth)
        .send({ title: 'Đặt khách sạn', assigneeId: memberB.uid })
        .expect(201)
    ).body as { id: string };

    // Bình luận cũ của memberA
    await request(app)
      .post(`${path}/comments`)
      .set(memberA.auth)
      .send({ text: 'Mình có việc bận nên xin rời chuyến nhé.' })
      .expect(201);

    // Tự rời chuyến
    await request(app).delete(`${path}/members/${memberA.uid}`).set(memberA.auth).expect(204);

    // Không còn mở được chuyến nữa và chuyến biến mất khỏi danh sách của memberA
    expect((await request(app).get(path).set(memberA.auth).expect(403)).body.error.code).toBe(
      'not-trip-member',
    );
    expect((await request(app).get(`${base}/trips`).set(memberA.auth).expect(200)).body).toEqual(
      [],
    );

    // Firestore đã xoá memberIds, members/{uid}, payees/{uid} và đánh dấu quyết toán cũ là stale
    expect((await db.doc(`trips/${id}/members/${memberA.uid}`).get()).exists).toBe(false);
    expect((await db.doc(`trips/${id}/payees/${memberA.uid}`).get()).exists).toBe(false);
    expect((await db.doc(`trips/${id}/settlements/latest`).get()).get('status')).toBe('stale');

    // Việc giao cho memberA trở thành chưa giao; việc của memberB không đổi
    const view = (await request(app).get(path).set(owner.auth).expect(200)).body as TripView;
    expect(view.memberIds).not.toContain(memberA.uid);
    const updatedA = view.tasks.find((t: Task) => t.id === taskA.id);
    const updatedB = view.tasks.find((t: Task) => t.id === taskB.id);
    expect(updatedA?.assigneeId).toBeNull();
    expect(updatedB?.assigneeId).toBe(memberB.uid);

    // Bình luận cũ vẫn còn và tên hiển thị là "Thành viên"
    const comments = (await request(app).get(`${path}/comments`).set(owner.auth).expect(200))
      .body as TripComment[];
    expect(comments).toHaveLength(1);
    expect(comments[0]).toMatchObject({
      authorId: memberA.uid,
      authorName: 'Thành viên',
      text: 'Mình có việc bận nên xin rời chuyến nhé.',
    });

    // Tự rời KHÔNG thu hồi link mời đang chờ của người tổ chức
    expect((await db.doc(`invites/${code}`).get()).get('status')).toBe('active');
  });

  it('TC-TRIP-LEAVE-01-05: người tổ chức mời thành viên ra → thu hồi link mời cũ, link mới vẫn mời lại được', async () => {
    const { id, path, code, owner, memberA } = await setupTrip();

    // Tạo thêm một link mời đang chờ nữa để kiểm thu hồi toàn bộ link đang chờ
    const { code: code2 } = (await request(app).post(`${path}/invites`).set(owner.auth).expect(201))
      .body as { code: string };

    // Người tổ chức mời memberA ra
    await request(app).delete(`${path}/members/${memberA.uid}`).set(owner.auth).expect(204);

    // memberA không còn truy cập được chuyến
    expect((await request(app).get(path).set(memberA.auth).expect(403)).body.error.code).toBe(
      'not-trip-member',
    );

    // Mọi link mời đang chờ cũ đều bị thu hồi → không vào lại được bằng link cũ
    for (const oldCode of [code, code2]) {
      expect(
        (await request(app).post(`${base}/invites/${oldCode}/accept`).set(memberA.auth).expect(410))
          .body.error.code,
      ).toBe('invite-revoked');
    }

    // Mời lại người không còn trong chuyến → 404
    expect(
      (await request(app).delete(`${path}/members/${memberA.uid}`).set(owner.auth).expect(404)).body
        .error.code,
    ).toBe('not-found');

    // Link mời mới vẫn mời lại được memberA bình thường
    const { code: freshCode } = (
      await request(app).post(`${path}/invites`).set(owner.auth).expect(201)
    ).body as { code: string };
    await request(app).post(`${base}/invites/${freshCode}/accept`).set(memberA.auth).expect(200);

    const view = (await request(app).get(path).set(memberA.auth).expect(200)).body as TripView;
    expect(view.id).toBe(id);
    expect(view.memberIds).toContain(memberA.uid);
  });
});

it('TC-TRIP-LEAVE-01-19: sau khi rời không thể ghi muộn thông tin nhận tiền hoặc bình luận', async () => {
  const { id, path, memberA } = await setupTrip();
  const ref = db.collection('trips').doc(id);
  const budget = budgetService(ref, memberA.uid);
  const comments = commentService(ref, memberA.uid);
  await request(app)
    .delete(path + '/members/' + memberA.uid)
    .set(memberA.auth)
    .expect(204);
  const denied = { status: 403, code: 'not-trip-member' };
  await expect(
    budget.bank({ bankBin: '970436', accountNo: '0123456789', accountName: 'DEMO' }),
  ).rejects.toMatchObject(denied);
  await expect(comments.create({ text: 'Gửi muộn' })).rejects.toMatchObject(denied);
  expect((await ref.collection('payees').doc(memberA.uid).get()).exists).toBe(false);
  expect((await ref.collection('comments').get()).empty).toBe(true);
});
