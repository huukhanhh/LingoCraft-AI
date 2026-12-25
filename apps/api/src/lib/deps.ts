import type { AccountRole, AccountStatus, MeResponse } from '@trekmate/shared';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import type { Env } from '../config/env.js';
import { createMailer, type Mailer } from '../services/mail/mailer.js';
import type { OtpRecord } from '../services/otp/otp.js';
import { AppError } from './app-error.js';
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
  /**
   * Nơi nhận OTP. Lấy email lúc đăng ký, không lấy từ token: client tự đổi được email trên Firebase
   * Auth rồi xin mã về hộp thư khác. `null` khi chưa có hồ sơ (tài khoản không tạo qua API).
   */
  getContact(uid: string): Promise<{ email: string; displayName: string } | null>;
  /**
   * Claim `status: active` + `users.status = active` (api-spec §4 #3). `false` và không ghi gì khi
   * email trên Firebase Auth không còn là email đã nhận OTP.
   */
  activate(uid: string): Promise<boolean>;
  /**
   * Hoàn tất đăng nhập Google, không cần OTP (FR-33, DEC-18). Tài khoản chưa kích hoạt được thay
   * bằng tài khoản mới và trả custom token để đăng nhập vào đó; `null` khi tài khoản đã dùng được.
   */
  activateGoogle(
    uid: string,
    profile: { email: string; displayName: string },
  ): Promise<string | null>;
  /**
   * Báo cho Firebase biết email đã xác minh bằng OTP. Thiếu bước này, lần đầu đăng nhập Google
   * Firebase sẽ xoá mật khẩu của tài khoản. `false` khi email đã bị đổi sau lúc xác minh.
   */
  markEmailVerified(uid: string): Promise<boolean>;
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
  const createProfile = async (
    uid: string,
    { email, displayName }: { email: string; displayName: string },
    status: AccountStatus,
  ) => {
    // create() thay vì set(): không ghi đè nếu document đã tồn tại vì lý do nào đó
    await users().doc(uid).create({
      uid,
      email,
      displayName,
      interests: [],
      status,
      role: 'user',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  };
  /**
   * OTP chỉ chứng minh email lúc đăng ký (`users.email`). Client có thể tự đổi email trên Firebase
   * Auth, nên chỉ đánh dấu khi hai nơi còn trùng nhau, và xem lại sau khi ghi phòng khi đổi xen giữa.
   */
  const confirmEmail = async (uid: string): Promise<boolean> => {
    const auth = firebaseAuth(env);
    const [record, profile] = await Promise.all([auth.getUser(uid), users().doc(uid).get()]);
    const email: unknown = profile.get('email');
    if (!email || record.email !== email) return false;
    const updated = await auth.updateUser(uid, { emailVerified: true });
    if (updated.email === email) return true;
    await auth.updateUser(uid, { emailVerified: false });
    return false;
  };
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
      createProfile: (uid, profile) => createProfile(uid, profile, 'pending'),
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
      async getContact(uid) {
        const doc = await users().doc(uid).get();
        const email: unknown = doc.get('email');
        const name: unknown = doc.get('displayName');
        if (typeof email !== 'string') return null;
        return { email, displayName: typeof name === 'string' ? name : email };
      },
      async activate(uid) {
        if (!(await confirmEmail(uid))) return false;
        // Claim trước: claim là nguồn sự thật khi kiểm quyền; document chỉ để hiển thị (db-schema §3)
        await firebaseAuth(env).setCustomUserClaims(uid, { status: 'active', role: 'user' });
        await users()
          .doc(uid)
          .set({ status: 'active', updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        return true;
      },
      markEmailVerified: confirmEmail,
      async activateGoogle(uid, { email, displayName }) {
        const auth = firebaseAuth(env);
        const record = await auth.getUser(uid);
        const google = record.providerData.find(
          (p) => p.providerId === 'google.com' && p.email?.toLowerCase() === email,
        );
        // Tài khoản có thể đang nối với Google của người khác: chỉ nhận khi đúng Google của email này
        if (!google || record.email !== email)
          throw new AppError('forbidden', 'Tài khoản Google không khớp với email này.');

        const profile = await users().doc(uid).get();
        const status: unknown = record.customClaims?.status;
        if (status && status !== 'pending') {
          const owner: unknown = profile.get('email');
          if (!owner || owner === email) return null;
          // Chủ uid này đã đổi email sang email của người khác: trả tài khoản về email đã xác minh,
          // gỡ Google vừa bị nối nhầm, rồi tạo tài khoản riêng cho người đang đăng nhập.
          await auth.updateUser(uid, {
            email: String(owner),
            emailVerified: true,
            providersToUnlink: ['google.com'],
          });
          await auth.revokeRefreshTokens(uid);
        } else {
          // Chưa kích hoạt thì chưa có dữ liệu, và không biết ai đã tạo (có thể người khác dùng email
          // này trước). Bỏ hẳn để mật khẩu, phiên và liên kết cũ đều hết hiệu lực.
          await auth.deleteUser(uid);
          await Promise.all([users().doc(uid).delete(), otpCodes().doc(uid).delete()]);
        }

        const fresh = await auth.createUser({ email, emailVerified: true, displayName });
        await auth.updateUser(fresh.uid, {
          providerToLink: { providerId: 'google.com', uid: google.uid, email, displayName },
        });
        await createProfile(fresh.uid, { email, displayName }, 'active');
        // Claim ghi cuối: lỗi giữa chừng thì tài khoản vẫn pending và lần đăng nhập sau làm lại từ đầu
        await auth.setCustomUserClaims(fresh.uid, { status: 'active', role: 'user' });
        return auth.createCustomToken(fresh.uid);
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
