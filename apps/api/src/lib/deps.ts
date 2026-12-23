import type { AccountRole, AccountStatus } from '@trekmate/shared';
import type { Env } from '../config/env.js';
import { firebaseAuth, firestore } from './firebase-admin.js';

/** Người gọi đã xác thực, lấy từ ID token (custom claim là nguồn sự thật — db-schema.md §3 users). */
export interface AuthUser {
  uid: string;
  email: string | null;
  /** Thiếu claim thì coi là `pending` (từ chối mặc định). */
  status: AccountStatus;
  /** Thiếu claim thì coi là `user`. */
  role: AccountRole;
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

/** Phụ thuộc bên ngoài của app. Test truyền bản giả; production dùng Firebase. */
export interface AppDeps {
  sendOtp?: (env: Env, email: string, code: string) => Promise<void>;
  fetch?: typeof fetch;
  verifier: TokenVerifier;
  trips: TripReader;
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
  return {
    uid: claims.uid,
    email: typeof claims.email === 'string' ? claims.email : null,
    status,
    role: claims.role === 'admin' ? 'admin' : 'user',
  };
}

export function createFirebaseDeps(env: Env): AppDeps {
  return {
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
