import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { toAuthUser } from '../src/lib/deps.js';
import { fakeDeps, token, USERS, type TokenName } from './fakes.js';
import { testApp } from './helpers.js';

/** FR-33 — endpoint #4b `POST /auth/google` (DEC-18). */
function post(who: TokenName, path = '/auth/google') {
  const deps = fakeDeps();
  const res = request(testApp({}, deps))
    .post('/api/v1' + path)
    .set('Authorization', `Bearer ${token(who)}`);
  return { deps, res };
}

describe('POST /auth/google (FR-33)', () => {
  it('TC-AUTH-08-01: phiên Google lần đầu → kích hoạt với tên Google, email chữ thường', async () => {
    const { deps, res } = post('google');
    expect((await res).body).toEqual({ status: 'active' });
    expect(deps.googleActivated).toEqual([
      { uid: USERS.google.uid, email: 'google.moi@example.test', displayName: 'Nguyễn Hà' },
    ]);
  });

  it('TC-AUTH-08-02: phiên mật khẩu chưa xác minh OTP → 403, không kích hoạt; đã active → không ghi', async () => {
    const pending = post('pending');
    expect((await pending.res).status).toBe(403);
    expect(pending.deps.googleActivated).toEqual([]);
    const active = post('member');
    expect((await active.res).status).toBe(200);
    expect(active.deps.googleActivated).toEqual([]);
  });

  it('TC-AUTH-08-03: phiên Google không xin được mã OTP', async () => {
    const { deps, res } = post('google', '/auth/otp/resend');
    expect((await res).status).toBe(400);
    expect(deps.sentMails).toEqual([]);
  });

  it('TC-AUTH-08-04: chỉ tin phiên Google có email đã xác minh', () => {
    const claims = { uid: 'u', email: 'a@example.test', name: 'An' };
    const google = { sign_in_provider: 'google.com' };
    expect(toAuthUser({ ...claims, email_verified: true, firebase: google }).google).toEqual({
      name: 'An',
    });
    expect(
      toAuthUser({ ...claims, email_verified: false, firebase: google }).google,
    ).toBeUndefined();
    expect(
      toAuthUser({ ...claims, email_verified: true, firebase: { sign_in_provider: 'password' } })
        .google,
    ).toBeUndefined();
  });
});
