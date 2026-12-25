import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/create-app.js';
import { createFirebaseDeps } from '../../src/lib/deps.js';
import { firebaseAuth, firestore } from '../../src/lib/firebase-admin.js';
import { emulatorEnv, resetEmulators, signIn, signInGoogle, sleep } from './setup.js';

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

describe('Đăng nhập Google trên Emulator', () => {
  it('TC-AUTH-08-06: email mới → hồ sơ và claim active, không cần OTP; gọi lại không đổi vai trò', async () => {
    const tok = await signInGoogle(EMAIL);
    expect((await me(tok)).body.status).toBe('pending');
    expect((await post('/auth/google', tok)).body).toEqual({ status: 'active' });
    const { uid } = await auth.getUserByEmail(EMAIL);
    expect((await db.collection('users').doc(uid).get()).data()).toMatchObject({
      uid,
      email: EMAIL,
      displayName: 'Nguyễn Hà',
      status: 'active',
      role: 'user',
      interests: [],
    });
    expect((await me(await signInGoogle(EMAIL))).body).toMatchObject({ status: 'active' });

    // Token cũ còn ghi pending không được hạ quyền tài khoản vừa thành Admin
    await auth.setCustomUserClaims(uid, { status: 'active', role: 'admin' });
    await post('/auth/google', tok);
    expect((await auth.getUser(uid)).customClaims).toEqual({ status: 'active', role: 'admin' });
  });

  it('TC-AUTH-08-07: người khác đăng ký trước mà chưa xác minh → mất mật khẩu, mất phiên, mã cũ bị xoá', async () => {
    const { uid } = (await register()).body as { uid: string };
    const stranger = await signIn(EMAIL, PASSWORD);
    await sleep(1100); // Firebase thu hồi phiên theo giây
    const res = await post('/auth/google', await signInGoogle(EMAIL));
    expect(res.body).toEqual({ status: 'active', customToken: expect.any(String) });
    expect((await me(stranger)).status).toBe(401);
    await expect(signIn(EMAIL, PASSWORD)).rejects.toThrow();
    expect((await db.collection('users').doc(uid).get()).get('displayName')).toBe('Nguyễn Hà');
    expect((await db.collection('otpCodes').doc(uid).get()).exists).toBe(false);
  });

  it('TC-AUTH-08-08: đã xác minh bằng OTP → vào đúng tài khoản cũ, vẫn dùng được mật khẩu', async () => {
    const { uid } = (await register()).body as { uid: string };
    await post('/auth/otp/verify', await signIn(EMAIL, PASSWORD), { code: codes[0]! });
    expect((await auth.getUser(uid)).emailVerified).toBe(true);
    const profile = (await me(await signInGoogle(EMAIL))).body;
    expect(profile).toMatchObject({ uid, displayName: 'Người lạ', status: 'active' });
    expect((await me(await signIn(EMAIL, PASSWORD))).body.uid).toBe(uid);
  });
});
