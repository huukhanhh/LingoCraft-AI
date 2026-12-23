import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { PROJECT_ID, requireEmulators } from './setup.js';

/** firestore.rules theo ma trận quyền db-schema.md §5. Mỗi dòng ma trận ít nhất một TC. */
let testEnv: RulesTestEnvironment;

const ACTIVE = { status: 'active' };
const rulesPath = fileURLToPath(new URL('../../../../firestore.rules', import.meta.url));

beforeAll(async () => {
  requireEmulators();
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? '').split(':');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync(rulesPath, 'utf8'), host, port: Number(port) },
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/u-org'), { status: 'active' });
    await setDoc(doc(db, 'users/u-out'), { status: 'active' });
    await setDoc(doc(db, 'users/u-mem'), { displayName: 'Bình', status: 'active' });
    await setDoc(doc(db, 'trips/trip-x'), {
      name: 'Đà Lạt',
      organizerId: 'u-org',
      memberIds: ['u-org', 'u-mem'],
    });
    for (const sub of [
      'members/u-mem',
      'items/i1',
      'tasks/t1',
      'budget/main',
      'expenses/e1',
      'settlements/latest',
      'payees/u-mem',
    ]) {
      await setDoc(doc(db, `trips/trip-x/${sub}`), { v: 1 });
    }
    await setDoc(doc(db, 'otpCodes/u-mem'), { hash: 'x' });
    await setDoc(doc(db, 'invites/abc'), { tripId: 'trip-x' });
    await setDoc(doc(db, 'aiRequests/r1'), { tripId: 'trip-x' });
    await setDoc(doc(db, 'aiUsage/u-mem_20261215'), { count: 1 });
    await setDoc(doc(db, 'adminAuditLogs/l1'), { action: 'lock' });
  });
});

const as = (uid: string, claims: Record<string, string> = ACTIVE) =>
  testEnv.authenticatedContext(uid, claims).firestore();

describe('Security Rules (db-schema.md §5)', () => {
  it('TC-RULES-01: users — chính chủ active hoặc pending đọc được, người khác và khách thì không', async () => {
    await assertSucceeds(getDoc(doc(as('u-mem'), 'users/u-mem')));
    await assertSucceeds(getDoc(doc(as('u-mem', { status: 'pending' }), 'users/u-mem')));
    await assertFails(getDoc(doc(as('u-mem', { status: 'locked' }), 'users/u-mem')));
    await assertFails(getDoc(doc(as('u-org'), 'users/u-mem')));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'users/u-mem')));
  });

  it('TC-RULES-02: trips — thành viên active đọc được; người ngoài, pending, locked thì không', async () => {
    await assertSucceeds(getDoc(doc(as('u-mem'), 'trips/trip-x')));
    await assertFails(getDoc(doc(as('u-out'), 'trips/trip-x')));
    await assertFails(getDoc(doc(as('u-mem', { status: 'pending' }), 'trips/trip-x')));
    await assertFails(getDoc(doc(as('u-mem', { status: 'locked' }), 'trips/trip-x')));
  });

  it('TC-RULES-03: collection con của chuyến — thành viên đọc được, người ngoài thì không', async () => {
    for (const path of [
      'members/u-mem',
      'items/i1',
      'tasks/t1',
      'budget/main',
      'expenses/e1',
      'settlements/latest',
      'payees/u-mem',
    ]) {
      await assertSucceeds(getDoc(doc(as('u-mem'), `trips/trip-x/${path}`)));
      await assertFails(getDoc(doc(as('u-out'), `trips/trip-x/${path}`)));
    }
  });

  it('TC-RULES-08: hồ sơ bị khoá chặn đọc bằng claim active cũ', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/u-mem'), { status: 'locked' });
    });
    await assertFails(getDoc(doc(as('u-mem'), 'users/u-mem')));
    await assertFails(getDoc(doc(as('u-mem'), 'trips/trip-x')));
    await assertFails(getDoc(doc(as('u-mem'), 'trips/trip-x/tasks/t1')));
  });

  it('TC-RULES-07: không đọc trực tiếp thông tin ngân hàng của người khác', async () => {
    await assertFails(getDoc(doc(as('u-org'), 'trips/trip-x/payees/u-mem')));
  });
  it('TC-RULES-04: client không ghi được gì, kể cả Organizer và chính chủ (DEC-09)', async () => {
    await assertFails(setDoc(doc(as('u-mem'), 'users/u-mem'), { role: 'admin' }));
    await assertFails(setDoc(doc(as('u-org'), 'trips/trip-x'), { name: 'Đổi tên' }));
    await assertFails(setDoc(doc(as('u-mem'), 'trips/trip-x/tasks/t2'), { title: 'Mua vé' }));
    await assertFails(setDoc(doc(as('u-mem'), 'trips/new'), { memberIds: ['u-mem'] }));
  });

  it('TC-RULES-05: collection chỉ API — không ai đọc được từ client, kể cả admin', async () => {
    const admin = as('u-adm', { status: 'active', role: 'admin' });
    for (const path of [
      'otpCodes/u-mem',
      'invites/abc',
      'aiRequests/r1',
      'aiUsage/u-mem_20261215',
      'adminAuditLogs/l1',
    ]) {
      await assertFails(getDoc(doc(as('u-mem'), path)));
      await assertFails(getDoc(doc(admin, path)));
    }
  });

  it('TC-RULES-06: collection con lạ trong chuyến bị từ chối', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'trips/trip-x/secrets/s1'), { v: 1 });
    });
    await assertFails(getDoc(doc(as('u-mem'), 'trips/trip-x/secrets/s1')));
  });
});
