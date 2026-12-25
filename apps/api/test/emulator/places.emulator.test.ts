import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import type { Item, PlacesResponse } from '@trekmate/shared';
import { createApp } from '../../src/create-app.js';
import { createFirebaseDeps } from '../../src/lib/deps.js';
import { firestore, firebaseAuth } from '../../src/lib/firebase-admin.js';
import { emulatorEnv, signIn } from './setup.js';

const env = emulatorEnv();
const db = firestore(env);
const send = vi.fn<typeof fetch>();
const api = createApp({
  env,
  deps: { ...createFirebaseDeps(env), fetch: send },
  logger: { log: vi.fn() },
});
async function user() {
  const [email, password] = [randomUUID() + '@example.test', randomUUID()];
  const { uid } = await firebaseAuth(env).createUser({ email, password });
  await firebaseAuth(env).setCustomUserClaims(uid, { status: 'active', role: 'user' });
  await db.doc('users/' + uid).set({ uid, displayName: 'An', status: 'active', email });
  return { uid, auth: { Authorization: 'Bearer ' + (await signIn(email, password)) } };
}

it('TC-PLACE-01-04 (FR-35, BR-11): Organizer xem, thêm vào lịch với vị trí của server; Member bị chặn', async () => {
  const [owner, member] = [await user(), await user()];
  const { id } = (
    await request(api)
      .post('/api/v1/trips')
      .set(owner.auth)
      .send({
        name: 'Hè',
        destination: 'Huế',
        startDate: '2027-05-02',
        endDate: '2027-05-03',
        travelerCount: 2,
      })
      .expect(201)
  ).body;
  await db.doc('trips/' + id).update({ memberIds: [owner.uid, member.uid] });
  const path = `/api/v1/trips/${id}/places`;
  await request(api).get(path).set(owner.auth).expect(400);
  await request(api)
    .get(path + '?kind=sight')
    .set(member.auth)
    .expect(403);
  const { area, places } = (
    await request(api)
      .get(path + '?kind=sight')
      .set(owner.auth)
      .expect(200)
  ).body as PlacesResponse;
  expect(area).toBe('hue');
  const [place] = places;
  const add = (body: object, auth = owner.auth) =>
    request(api)
      .post(path)
      .set(auth)
      .send({ area, placeId: place!.id, day: 2, ...body });

  await add({}, member.auth).expect(403);
  await add({ day: 3 }).expect(400);
  await add({ placeId: 'khong-co' }).expect(404);
  // Toạ độ client gửi kèm không được dùng
  await add({ location: { lat: 0, lng: 0 } }).expect(204);
  const items = await db.collection(`trips/${id}/items`).get();
  expect(items.docs.map((d) => d.data() as Item)).toEqual([
    expect.objectContaining({
      day: 2,
      title: place!.name,
      placeName: place!.name,
      placeId: 'ov-' + place!.id,
      location: place!.location,
      verified: true,
      source: 'manual',
    }),
  ]);
  // Không gọi dịch vụ ngoài
  expect(send).not.toHaveBeenCalled();

  // Đổi tên địa điểm thì vị trí cũ không còn đúng
  await request(api)
    .patch(`/api/v1/trips/${id}/items/${items.docs[0]!.id}`)
    .set(owner.auth)
    .send({ placeName: 'Nơi khác' })
    .expect(204);
  const changed = (await items.docs[0]!.ref.get()).data() as Item;
  expect(changed.verified).toBe(false);
  expect(changed.location).toBeUndefined();
});
