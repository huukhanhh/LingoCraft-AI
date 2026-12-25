import type { AccountRole, AccountStatus } from '@trekmate/shared';
import {
  AuthFailure,
  EmailInUse,
  type AppDeps,
  type AuthUser,
  type TripAccessInfo,
} from '../src/lib/deps.js';
import type { OtpRecord } from '../src/services/otp/otp.js';

/** Người dùng mẫu theo token giả. Email dạng @example.test (build-test.md §3). */
export const USERS = {
  organizer: { uid: 'u-org', email: 'an.sv@example.test', status: 'active', role: 'user' },
  member: { uid: 'u-mem', email: 'binh.sv@example.test', status: 'active', role: 'user' },
  outsider: { uid: 'u-out', email: 'tuan.it@example.test', status: 'active', role: 'user' },
  pending: { uid: 'u-pen', email: 'moi.dk@example.test', status: 'pending', role: 'user' },
  lockedClaim: { uid: 'u-lck', email: 'khoa@example.test', status: 'locked', role: 'user' },
  google: {
    uid: 'u-goo',
    email: 'Google.Moi@example.test',
    status: 'pending',
    role: 'user',
    emailVerified: true,
    google: { name: 'Nguyễn Hà' },
  },
  unsynced: {
    uid: 'u-old',
    email: 'cu@example.test',
    status: 'active',
    role: 'user',
    emailVerified: false,
  },
  admin: { uid: 'u-adm', email: 'admin@example.test', status: 'active', role: 'admin' },
} satisfies Record<string, AuthUser>;

export type TokenName = keyof typeof USERS | 'disabled' | 'expired' | 'revoked' | 'garbage';

/** Token giả: `tok-<tên>`. */
export const token = (name: TokenName) => `tok-${name}`;

export const SECRET_TRIP_NAME = 'Đà Lạt bí mật 4N3Đ';

export const TRIPS: Record<string, TripAccessInfo & { name: string }> = {
  'trip-x': {
    id: 'trip-x',
    name: SECRET_TRIP_NAME,
    organizerId: 'u-org',
    memberIds: ['u-org', 'u-mem'],
  },
};

/** Email đã có sẵn tài khoản trong bản giả (US-AUTH-02-AC02). */
export const EXISTING_EMAIL = 'da.co@example.test';

export interface FakeAccount {
  email: string;
  password: string;
  displayName: string;
  claims?: { status: AccountStatus; role: AccountRole };
  profile?: { email: string; displayName: string };
}

/** Bước của AccountStore / Mailer có thể cho lỗi để test nhánh lỗi. */
export type FailStep =
  'setClaims' | 'createProfile' | 'saveOtp' | 'sendOtp' | 'activate' | 'markEmailVerified';

export function fakeDeps() {
  const tripReads: string[] = [];
  const accounts = new Map<string, FakeAccount>();
  const otps = new Map<string, OtpRecord>();
  const sentMails: { to: string; displayName: string; code: string }[] = [];
  const fail = new Set<FailStep>();
  const activated: string[] = [];
  const googleActivated: { uid: string; email: string; displayName: string }[] = [];
  const emailVerified: string[] = [];
  let seq = 0;
  const check = (step: FailStep) => {
    if (fail.has(step)) throw new Error(`fake ${step} failed`);
  };
  const deps = {
    tripReads,
    accountsById: accounts,
    otps,
    sentMails,
    fail,
    activated,
    googleActivated,
    emailVerified,
    mailer: {
      async sendOtp(to: string, displayName: string, code: string) {
        check('sendOtp');
        sentMails.push({ to, displayName, code });
      },
    },
    accounts: {
      async createAuthUser(input: { email: string; password: string; displayName: string }) {
        const taken =
          input.email === EXISTING_EMAIL ||
          [...accounts.values()].some((a) => a.email === input.email);
        if (taken) throw new EmailInUse();
        const uid = `u-new-${++seq}`;
        accounts.set(uid, { ...input });
        return uid;
      },
      async setClaims(uid: string, claims: { status: AccountStatus; role: AccountRole }) {
        check('setClaims');
        accounts.get(uid)!.claims = claims;
      },
      async createProfile(uid: string, profile: { email: string; displayName: string }) {
        check('createProfile');
        accounts.get(uid)!.profile = profile;
      },
      async saveOtp(uid: string, otp: OtpRecord) {
        check('saveOtp');
        otps.set(uid, otp);
      },
      async deleteOtp(uid: string) {
        otps.delete(uid);
      },
      async getOtp(uid: string) {
        const r = otps.get(uid);
        return r ? { ...r } : null;
      },
      async updateOtp<T>(
        uid: string,
        decide: (record: OtpRecord | null) => { result: T; next: OtpRecord | null | 'keep' },
      ) {
        const r = otps.get(uid);
        const { result, next } = decide(r ? { ...r } : null);
        if (next === null) otps.delete(uid);
        else if (next !== 'keep') otps.set(uid, next);
        return result;
      },
      async getProfile(uid: string) {
        return { displayName: accounts.get(uid)?.displayName ?? null };
      },
      async getContact(uid: string) {
        const account = accounts.get(uid);
        return account ? { email: account.email, displayName: account.displayName } : null;
      },
      async activate(uid: string) {
        check('activate');
        activated.push(uid);
        return true;
      },
      async activateGoogle(uid: string, profile: { email: string; displayName: string }) {
        googleActivated.push({ uid, ...profile });
        return null;
      },
      async markEmailVerified(uid: string) {
        check('markEmailVerified');
        emailVerified.push(uid);
        return true;
      },
      async deleteAccount(uid: string) {
        accounts.delete(uid);
        otps.delete(uid);
      },
    },
    verifier: {
      async verify(idToken) {
        const name = idToken.replace(/^tok-/, '');
        if (name === 'disabled') throw new AuthFailure('disabled');
        if (name === 'expired') throw new AuthFailure('expired');
        if (name === 'revoked') throw new AuthFailure('revoked');
        const user = (USERS as Record<string, AuthUser>)[name];
        if (!user || !idToken.startsWith('tok-')) throw new AuthFailure('invalid');
        return { ...user };
      },
    },
    trips: {
      async getAccessInfo(tripId) {
        tripReads.push(tripId);
        const trip = TRIPS[tripId];
        // Bản thật chỉ trả trường cần kiểm quyền; trả cả tên ở đây để test chắc chắn tên không lọt ra response.
        return trip ? { ...trip } : null;
      },
    },
  } satisfies AppDeps & Record<string, unknown>;
  return deps;
}

export type FakeDeps = ReturnType<typeof fakeDeps>;
