import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/create-app.js';
import { createFirebaseDeps } from '../../src/lib/deps.js';
import { firebaseAuth, firestore } from '../../src/lib/firebase-admin.js';
import { emulatorEnv, identity, resetEmulators, signIn, signInGoogle } from './setup.js';

/** FR-33 với Firebase thật: tài khoản mới, tài khoản đã có và tài khoản đăng ký dở dang. */
const env = emulatorEnv();
const auth = firebaseAuth(env);
const db = firestore(env);
const EMAIL = 'ha.nguyen@example.test';
const PASSWORD = 'Matkhau2026';
const codes: string[] = [];
const app = createApp({
  env,
  deps: {
    ...createFirebaseDeps(env),
    mailer: {
      async sendOtp(_to: string, _name: string, code: string) {
        codes.push(code);
      },
    },
  },
  logger: { log: () => {} },
});
const post = (path: string, tok?: string, body: object = {}) => {
  const req = request(app).post('/api/v1' + path);
  return (tok ? req.set('Authorization', `Bearer ${tok}`) : req).send(body);
};
const me = (tok: string) => request(app).get('/api/v1/me').set('Authorization', `Bearer ${tok}`);
const register = () =>
  post('/auth/register', undefined, { displayName: 'Người lạ', email: EMAIL, password: PASSWORD });

beforeEach(async () => {
  codes.length = 0;
  await resetEmulators();
});

/** Đăng nhập Google trọn luồng như web: gọi API rồi vào bằng custom token nếu có. */
async function google(email = EMAIL) {
  const idToken = await signInGoogle(email);
  const res = await post('/auth/google', idToken);
  expect(res.status).toBe(200);
  const { customToken } = res.body as { customToken?: string };
  if (!customToken) return idToken;
  return (await identity('signInWithCustomToken', { token: customToken })).idToken as string;
}
const STRANGER = 'nguoi.la@example.test';

describe('Đăng nhập Google trên Emulator', () => {
  it('TC-AUTH-08-06: email mới → hồ sơ và claim active, không cần OTP; lần sau vào đúng tài khoản đó', async () => {
    const profile = (await me(await google())).body;
    expect(profile).toMatchObject({ email: EMAIL, displayName: 'Nguyễn Hà', status: 'active' });
    expect((await db.collection('users').doc(profile.uid).get()).data()).toMatchObject({
      uid: profile.uid,
      email: EMAIL,
      status: 'active',
      role: 'user',
      interests: [],
    });
    expect((await db.collection('users').get()).size).toBe(1);

    await auth.setCustomUserClaims(profile.uid, { status: 'active', role: 'admin' });
    expect((await me(await google())).body).toMatchObject({ uid: profile.uid, role: 'admin' });
  });

  it('TC-AUTH-08-07: người khác đăng ký trước mà chưa xác minh → mật khẩu, phiên, mã cũ hết hiệu lực', async () => {
    const { uid } = (await register()).body as { uid: string };
    const stranger = await signIn(EMAIL, PASSWORD);
    const profile = (await me(await google())).body;
    expect(profile).toMatchObject({ displayName: 'Nguyễn Hà', status: 'active' });
    expect((await me(stranger)).status).toBe(401);
    await expect(signIn(EMAIL, PASSWORD)).rejects.toThrow();
    expect((await db.collection('users').doc(uid).get()).exists).toBe(false);
    expect((await db.collection('otpCodes').doc(uid).get()).exists).toBe(false);
  });

  it('TC-AUTH-08-08: đã xác minh bằng OTP → vào đúng tài khoản cũ, vẫn dùng được mật khẩu', async () => {
    const { uid } = (await register()).body as { uid: string };
    await post('/auth/otp/verify', await signIn(EMAIL, PASSWORD), { code: codes[0]! });
    expect((await auth.getUser(uid)).emailVerified).toBe(true);
    expect((await me(await google())).body).toMatchObject({ uid, displayName: 'Người lạ' });
    expect((await me(await signIn(EMAIL, PASSWORD))).body.uid).toBe(uid);
  });

  it('TC-AUTH-08-12: tài khoản tạo thẳng trên Firebase bằng email người khác → bị thay, phiên cũ chết', async () => {
    const made = await identity('signUp', { email: EMAIL, password: PASSWORD });
    const stranger = made.idToken as string;
    expect((await post('/auth/otp/resend', stranger)).status).toBe(400);
    const profile = (await me(await google())).body;
    expect(profile.uid).not.toBe(made.localId);
    expect((await me(stranger)).status).toBe(401);
    await expect(signIn(EMAIL, PASSWORD)).rejects.toThrow();
  });

  it('TC-AUTH-08-13: người lạ nối Google của họ vào tài khoản mang email người khác → không vào được', async () => {
    await register();
    const linked = await signInGoogle(STRANGER, 'Lạ', await signIn(EMAIL, PASSWORD));
    expect((await post('/auth/google', linked)).status).toBe(403);
    const victim = (await me(await google())).body;
    expect(victim).toMatchObject({ email: EMAIL, status: 'active' });
    // Emulator không gỡ chỉ mục Google của tài khoản đã xoá nên không đăng nhập lại STRANGER được
    const { providerData } = await auth.getUser(victim.uid);
    expect(providerData.map((p) => p.email)).toEqual([EMAIL]);
    expect((await me(linked)).status).toBe(401);
  });

  it('TC-AUTH-08-14: đổi email sang người khác trước khi nhập OTP → không kích hoạt, mã chỉ gửi về email đăng ký', async () => {
    await post('/auth/register', undefined, {
      displayName: 'Lạ',
      email: STRANGER,
      password: PASSWORD,
    });
    await identity('update', { idToken: await signIn(STRANGER, PASSWORD), email: EMAIL });
    const { uid } = await auth.getUserByEmail(EMAIL);
    const res = await post('/auth/otp/verify', await signIn(EMAIL, PASSWORD), { code: codes[0]! });
    expect(res.status).toBe(403);
    const record = await auth.getUser(uid);
    expect(record.emailVerified).toBe(false);
    expect(record.customClaims?.status).toBe('pending');
  });

  it('TC-AUTH-08-15: tài khoản active đổi email sang người khác → không được đánh dấu; chủ email có tài khoản riêng', async () => {
    const { uid } = (
      await post('/auth/register', undefined, {
        displayName: 'Lạ',
        email: STRANGER,
        password: PASSWORD,
      })
    ).body as { uid: string };
    await post('/auth/otp/verify', await signIn(STRANGER, PASSWORD), { code: codes[0]! });
    await identity('update', { idToken: await signIn(STRANGER, PASSWORD), email: EMAIL });
    const stranger = await signIn(EMAIL, PASSWORD);
    await me(stranger);
    expect((await auth.getUser(uid)).emailVerified).toBe(false);

    const victim = (await me(await google())).body;
    expect(victim).toMatchObject({ email: EMAIL, displayName: 'Nguyễn Hà', status: 'active' });
    expect(victim.uid).not.toBe(uid);
    expect((await auth.getUser(uid)).email).toBe(STRANGER);
    expect((await me(await google())).body.uid).toBe(victim.uid);
  });
});
