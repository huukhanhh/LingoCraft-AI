import type { AccountRole, AccountStatus, MeResponse } from '@trekmate/shared';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import type { Env } from '../config/env.js';
import { createMailer, type Mailer } from '../services/mail/mailer.js';
import type { OtpRecord } from '../services/otp/otp.js';
import { firebaseAuth, firestore } from './firebase-admin.js';

/** Người gọi đã xác thực, lấy từ ID token (custom claim là nguồn sự thật — db-schema.md §3 users). */
export interface AuthUser {
  uid: string;
  email: string | null;
  /** Thiếu claim thì coi là `pending` (từ chối mặc định). */
  status: AccountStatus;
  /** Thiếu claim thì coi là `user`. */
  role: AccountRole;
  /** Firebase đã ghi nhận email là thật chưa. Dùng để đồng bộ tài khoản cũ (DEC-18). */
  emailVerified?: boolean;
  /** Có khi phiên này đăng nhập bằng Google và Google đã xác minh email (FR-33). */
  google?: { name: string };
}

/** Lý do token không dùng được, để middleware `auth` chọn mã lỗi. */
export type AuthFailureReason = 'invalid' | 'expired' | 'revoked' | 'disabled';

export class AuthFailure extends Error {
  constructor(readonly reason: AuthFailureReason) {
    super(reason);
    this.name = 'AuthFailure';
  }
}

export interface TokenVerifier {
  /** Ném AuthFailure khi token không dùng được. */
  verify(idToken: string): Promise<AuthUser>;
}

/** Phần của Trip cần để kiểm quyền (db-schema.md §3 trips). */
export interface TripAccessInfo {
  id: string;
  organizerId: string;
  memberIds: string[];
}

export interface TripReader {
  getAccessInfo(tripId: string): Promise<TripAccessInfo | null>;
}

/** Email đã có tài khoản Firebase Auth (US-AUTH-02-AC02). */
export class EmailInUse extends Error {
  constructor() {
    super('email-in-use');
    this.name = 'EmailInUse';
  }
}

export interface NewAccount {
  email: string;
  password: string;
  displayName: string;
}

/** Thao tác ghi tài khoản của luồng đăng ký / OTP. Mỗi hàm một bước để service lo thứ tự và dọn dẹp. */
export interface AccountStore {
  /** Tạo user Firebase Auth. Ném EmailInUse khi email đã có. */
  createAuthUser(input: NewAccount): Promise<string>;
  setClaims(uid: string, claims: { status: AccountStatus; role: AccountRole }): Promise<void>;
  /** Ghi `users/{uid}` lần đầu (db-schema.md §3). */
  createProfile(uid: string, profile: { email: string; displayName: string }): Promise<void>;
  saveOtp(uid: string, otp: OtpRecord): Promise<void>;
  deleteOtp(uid: string): Promise<void>;
  getOtp(uid: string): Promise<OtpRecord | null>;
  /**
   * Đọc `otpCodes/{uid}`, chạy `decide`, ghi kết quả trong MỘT transaction, để hai request đoán mã
   * cùng lúc không qua được giới hạn 5 lần (A-2). `next`: null = xoá, 'keep' = không ghi.
   */
  updateOtp<T>(
    uid: string,
    decide: (record: OtpRecord | null) => { result: T; next: OtpRecord | null | 'keep' },
  ): Promise<T>;
  /** Hồ sơ cá nhân cho GET /me. Vai trò và trạng thái đọc từ claim. */
  getProfile(
    uid: string,
  ): Promise<Pick<MeResponse, 'displayName' | 'avatarUrl' | 'phone' | 'interests' | 'pace'>>;
  /** Tên hiển thị cho email OTP. */
  getDisplayName(uid: string): Promise<string | null>;
  /** Claim `status: active` + `users.status = active` (api-spec §4 #3). */
  activate(uid: string): Promise<void>;
  /**
   * Kích hoạt tài khoản đăng nhập bằng Google, không cần OTP (FR-33, DEC-18). Trả custom token khi
   * phải thu hồi các phiên cũ của một tài khoản đăng ký dở dang, `null` khi không cần đăng nhập lại.
   */
  activateGoogle(
    uid: string,
    profile: { email: string; displayName: string },
  ): Promise<string | null>;
  /**
   * Báo cho Firebase biết email đã xác minh bằng OTP. Thiếu bước này, lần đầu đăng nhập Google
   * Firebase sẽ xoá mật khẩu của tài khoản.
   */
  markEmailVerified(uid: string): Promise<void>;
  /** Dọn tài khoản dở dang khi một bước sau createAuthUser lỗi. */
  deleteAccount(uid: string): Promise<void>;
}

/** Phụ thuộc bên ngoài của app. Test truyền bản giả; production dùng Firebase. */
export interface AppDeps {
  fetch?: typeof fetch;
  verifier: TokenVerifier;
  trips: TripReader;
  accounts: AccountStore;
  mailer: Mailer;
}

function otpToDoc(otp: OtpRecord) {
  return {
    codeHash: otp.codeHash,
    expiresAt: Timestamp.fromDate(otp.expiresAt),
    attemptsLeft: otp.attemptsLeft,
    lastSentAt: Timestamp.fromDate(otp.lastSentAt),
  };
}

function otpFromDoc(data: Record<string, unknown> | undefined): OtpRecord | null {
  if (!data) return null;
  const { codeHash, expiresAt, attemptsLeft, lastSentAt } = data;
  if (
    typeof codeHash !== 'string' ||
    !(expiresAt instanceof Timestamp) ||
    !(lastSentAt instanceof Timestamp) ||
    typeof attemptsLeft !== 'number'
  ) {
    return null;
  }
  return { codeHash, attemptsLeft, expiresAt: expiresAt.toDate(), lastSentAt: lastSentAt.toDate() };
}

const STATUSES: readonly string[] = ['pending', 'active', 'locked'];

/**
 * Lỗi của verifyIdToken → AuthFailure, hoặc `null` khi lỗi không do token (Firebase không gọi được,
 * lỗi nội bộ): khi đó ném lại để errorHandler trả 500 `internal`, KHÔNG trả 401 khiến FE đăng xuất
 * người dùng chỉ vì dịch vụ gián đoạn. Thứ tự kiểm của SDK: chữ ký/hạn → disabled → revoked.
 */
export function toAuthFailure(error: unknown): AuthFailure | null {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code !== 'string' || !code.startsWith('auth/') || code === 'auth/internal-error') {
    return null;
  }
  switch (code) {
    case 'auth/user-disabled':
      return new AuthFailure('disabled');
    case 'auth/id-token-expired':
      return new AuthFailure('expired');
    case 'auth/id-token-revoked':
      return new AuthFailure('revoked');
    default:
      return new AuthFailure('invalid');
  }
}

export function toAuthUser(claims: Record<string, unknown> & { uid: string }): AuthUser {
  const status =
    typeof claims.status === 'string' && STATUSES.includes(claims.status)
      ? (claims.status as AccountStatus)
      : 'pending';
  const provider = (claims.firebase as { sign_in_provider?: unknown } | undefined)
    ?.sign_in_provider;
  return {
    uid: claims.uid,
    email: typeof claims.email === 'string' ? claims.email : null,
    status,
    role: claims.role === 'admin' ? 'admin' : 'user',
    ...(typeof claims.email_verified === 'boolean' && { emailVerified: claims.email_verified }),
    ...(provider === 'google.com' &&
      claims.email_verified === true && {
        google: { name: typeof claims.name === 'string' ? claims.name : '' },
      }),
  };
}

export function createFirebaseDeps(env: Env): AppDeps {
  const users = () => firestore(env).collection('users');
  const otpCodes = () => firestore(env).collection('otpCodes');
  return {
    mailer: createMailer(env),
    accounts: {
      async createAuthUser({ email, password, displayName }) {
        try {
          const user = await firebaseAuth(env).createUser({ email, password, displayName });
          return user.uid;
        } catch (error) {
          if ((error as { code?: unknown } | null)?.code === 'auth/email-already-exists') {
            throw new EmailInUse();
          }
          throw error;
        }
      },
      async setClaims(uid, claims) {
        await firebaseAuth(env).setCustomUserClaims(uid, claims);
      },
      async createProfile(uid, { email, displayName }) {
        // create() thay vì set(): không ghi đè nếu document đã tồn tại vì lý do nào đó
        await users().doc(uid).create({
          uid,
          email,
          displayName,
          interests: [],
          status: 'pending',
          role: 'user',
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      },
      async saveOtp(uid, otp) {
        await otpCodes().doc(uid).set(otpToDoc(otp));
      },
      async getOtp(uid) {
        return otpFromDoc((await otpCodes().doc(uid).get()).data());
      },
      async updateOtp(uid, decide) {
        const ref = otpCodes().doc(uid);
        return firestore(env).runTransaction(async (tx) => {
          const { result, next } = decide(otpFromDoc((await tx.get(ref)).data()));
          if (next === null) tx.delete(ref);
          else if (next !== 'keep') tx.set(ref, otpToDoc(next));
          return result;
        });
      },
      async getProfile(uid) {
        const data = (await users().doc(uid).get()).data();
        // Chỉ trả các trường hồ sơ. Trạng thái và vai trò do middleware cung cấp.
        return {
          displayName: data?.displayName ?? null,
          avatarUrl: data?.avatarUrl,
          phone: data?.phone,
          interests: data?.interests,
          pace: data?.pace,
        };
      },
      async getDisplayName(uid) {
        const name: unknown = (await users().doc(uid).get()).get('displayName');
        return typeof name === 'string' ? name : null;
      },
      async activate(uid) {
        // Claim trước: claim là nguồn sự thật khi kiểm quyền; document chỉ để hiển thị (db-schema §3)
        await firebaseAuth(env).setCustomUserClaims(uid, { status: 'active', role: 'user' });
        await firebaseAuth(env).updateUser(uid, { emailVerified: true });
        await users()
          .doc(uid)
          .set({ status: 'active', updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      },
      async markEmailVerified(uid) {
        await firebaseAuth(env).updateUser(uid, { emailVerified: true });
      },
      async activateGoogle(uid, { email, displayName }) {
        const auth = firebaseAuth(env);
        const record = await auth.getUser(uid);
        // Token gửi lên có thể cũ hơn claim: không ghi đè vai trò của tài khoản đã có trạng thái
        if (record.customClaims?.status && record.customClaims.status !== 'pending') return null;

        const ref = users().doc(uid);
        const existed = (await ref.get()).exists;
        if (existed) {
          // Có người đăng ký email này bằng mật khẩu mà chưa xác minh, có thể không phải chủ email:
          // bỏ mật khẩu đó và thu hồi mọi phiên cũ trước khi mở tài khoản.
          if (record.providerData.some((p) => p.providerId === 'password'))
            await auth.updateUser(uid, { providersToUnlink: ['password'] });
          await auth.revokeRefreshTokens(uid);
        }
        const now = FieldValue.serverTimestamp();
        await ref.set(
          {
            uid,
            email,
            displayName,
            status: 'active',
            role: 'user',
            updatedAt: now,
            ...(existed ? {} : { interests: [], createdAt: now }),
          },
          { merge: true },
        );
        // Claim ghi sau hồ sơ: lỗi giữa chừng thì tài khoản vẫn pending và lần sau làm lại được
        await auth.setCustomUserClaims(uid, { status: 'active', role: 'user' });
        await otpCodes().doc(uid).delete();
        return existed ? auth.createCustomToken(uid) : null;
      },
      async deleteOtp(uid) {
        await otpCodes().doc(uid).delete();
      },
      async deleteAccount(uid) {
        await Promise.allSettled([
          firebaseAuth(env).deleteUser(uid),
          users().doc(uid).delete(),
          otpCodes().doc(uid).delete(),
        ]);
      },
    },
    verifier: {
      async verify(idToken) {
        try {
          // checkRevoked = true: bắt được tài khoản bị khoá (disabled) và phiên bị thu hồi (api-spec.md §1)
          const decoded = await firebaseAuth(env).verifyIdToken(idToken, true);
          return toAuthUser(decoded);
        } catch (error) {
          throw toAuthFailure(error) ?? error;
        }
      },
    },
    trips: {
      async getAccessInfo(tripId) {
        const snap = await firestore(env).collection('trips').doc(tripId).get();
        if (!snap.exists) return null;
        const data = snap.data() ?? {};
        return {
          id: snap.id,
          organizerId: typeof data.organizerId === 'string' ? data.organizerId : '',
          memberIds: Array.isArray(data.memberIds)
            ? data.memberIds.filter((m) => typeof m === 'string')
            : [],
        };
      },
    },
  };
}
