import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { firebaseAuth, firestore } from '../../src/lib/firebase-admin.js';
import { emulatorEnv } from './setup.js';

const env = emulatorEnv();
const script = fileURLToPath(new URL('../../../../scripts/set-admin.mjs', import.meta.url));

const run = (...args: string[]) =>
  new Promise<{ code: number; output: string }>((resolve) => {
    execFile(process.execPath, [script, ...args], (error, stdout, stderr) =>
      resolve({ code: error ? 1 : 0, output: stdout + stderr }),
    );
  });

async function account(status: 'active' | 'pending') {
  const email = randomUUID() + '@example.test';
  const { uid } = await firebaseAuth(env).createUser({ email });
  await firebaseAuth(env).setCustomUserClaims(uid, { status, role: 'user' });
  await firestore(env).collection('users').doc(uid).set({ uid, email, status, role: 'user' });
  const read = async () => ({
    claims: (await firebaseAuth(env).getUser(uid)).customClaims,
    role: (await firestore(env).collection('users').doc(uid).get()).get('role'),
  });
  return { email, read };
}

it('TC-ADMIN-01-07: script đặt quyền Admin chỉ ghi khi có --confirm, giữ nguyên trạng thái', async () => {
  const user = await account('active');
  expect((await run(user.email)).code).toBe(0);
  expect(await user.read()).toEqual({ claims: { status: 'active', role: 'user' }, role: 'user' });
  expect((await run(user.email, '--confirm')).code).toBe(0);
  expect(await user.read()).toEqual({ claims: { status: 'active', role: 'admin' }, role: 'admin' });
});

it('TC-ADMIN-01-08: script từ chối tài khoản chưa xác minh hoặc không tồn tại', async () => {
  const pending = await account('pending');
  expect((await run(pending.email, '--confirm')).code).toBe(1);
  expect((await pending.read()).role).toBe('user');
  expect((await run(randomUUID() + '@example.test', '--confirm')).code).toBe(1);
});
