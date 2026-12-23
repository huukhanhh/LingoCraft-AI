import { describe, expect, it } from 'vitest';
import { toAuthFailure, toAuthUser } from '../src/lib/deps.js';

describe('toAuthUser — đọc custom claim (BR-12, từ chối mặc định)', () => {
  it('TC-SETUP-02-14: thiếu claim status → pending; thiếu role → user', () => {
    expect(toAuthUser({ uid: 'u1' })).toEqual({
      uid: 'u1',
      email: null,
      status: 'pending',
      role: 'user',
    });
  });

  it('TC-SETUP-02-15: claim lạ không được nâng quyền', () => {
    const user = toAuthUser({ uid: 'u1', status: 'superuser', role: 'Admin' });
    expect(user.status).toBe('pending');
    expect(user.role).toBe('user');
  });

  it('TC-SETUP-02-16: claim hợp lệ giữ nguyên', () => {
    expect(
      toAuthUser({ uid: 'u1', email: 'a@example.test', status: 'active', role: 'admin' }),
    ).toEqual({
      uid: 'u1',
      email: 'a@example.test',
      status: 'active',
      role: 'admin',
    });
  });
});

describe('toAuthFailure — lỗi verifyIdToken', () => {
  const err = (code: string) => Object.assign(new Error(code), { code });

  it('TC-SETUP-02-26: mã auth/* đúng lý do', () => {
    expect(toAuthFailure(err('auth/user-disabled'))?.reason).toBe('disabled');
    expect(toAuthFailure(err('auth/id-token-expired'))?.reason).toBe('expired');
    expect(toAuthFailure(err('auth/id-token-revoked'))?.reason).toBe('revoked');
    expect(toAuthFailure(err('auth/argument-error'))?.reason).toBe('invalid');
  });

  it('TC-SETUP-02-27: Firebase không gọi được hoặc lỗi nội bộ → null (thành 500, không 401)', () => {
    expect(toAuthFailure(err('app/network-error'))).toBeNull();
    expect(toAuthFailure(err('auth/internal-error'))).toBeNull();
    expect(toAuthFailure(new Error('ECONNREFUSED'))).toBeNull();
  });
});
