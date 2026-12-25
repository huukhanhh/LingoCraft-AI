import type { Auth, UserCredential } from 'firebase/auth';
import type { GoogleSignInResponse } from '@trekmate/shared';
import { api, ApiError, setTokenGetter } from './api-client';
import { canRedirectToGoogle, googleLoginUrl, takeGoogleReply } from './google-redirect';

/**
 * Phiên đăng nhập của SPA. Màn hình gọi các hàm ở đây, không import Firebase trực tiếp.
 * US-AUTH-01 bổ sung đăng nhập từ AUTH-01, đăng xuất, theo dõi phiên.
 */
const loadAuth = async () => (await import('./firebase')).auth;

/** Gắn ID token vào mọi lời gọi `api()` (api-spec §1). Gọi một lần ở main.tsx. */
export function initSession(): void {
  setTokenGetter(async () => {
    const auth = await loadAuth().catch(() => null);
    if (!auth?.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/network-request-failed')
        throw new ApiError('internal', 'Không thể kết nối. Hãy thử lại.', 0);
      const reason = code === 'auth/user-disabled' ? 'account-locked' : 'session-expired';
      window.dispatchEvent(new CustomEvent('session-error', { detail: reason }));
      throw new ApiError(reason, 'Phiên không còn hiệu lực.', 401);
    }
  });
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const { signInWithEmailAndPassword } = await import('firebase/auth');
  await signInWithEmailAndPassword(await loadAuth(), email, password);
}

/** Email của phiên hiện tại, chờ SDK khôi phục phiên sau khi tải lại trang. */
export async function currentEmail(): Promise<string | null> {
  const auth = await loadAuth();
  await auth.authStateReady();
  return auth.currentUser?.email ?? null;
}

/** Lấy token mới để nhận claim vừa đổi (api-spec §4 #3: sau khi xác minh OTP). */
export async function refreshToken(): Promise<void> {
  await (await loadAuth()).currentUser?.getIdToken(true);
}

/** Kết quả đăng nhập AUTH-01, đã gom mã lỗi Firebase thành các nhánh màn hình cần. */
export type LoginResult = 'ok' | 'invalid' | 'locked' | 'too-many' | 'network';

/**
 * Đăng nhập bằng email + mật khẩu (US-AUTH-01). Firebase gộp sai email / sai mật khẩu thành
 * `auth/invalid-credential` khi bật Email Enumeration Protection; màn hình luôn báo chung (AC02).
 */
export async function login(email: string, password: string): Promise<LoginResult> {
  try {
    await signInWithPassword(email, password);
    return 'ok';
  } catch (error) {
    const code = (error as { code?: unknown } | null)?.code;
    switch (code) {
      case 'auth/user-disabled':
        return 'locked'; // AC04: Admin khoá = disable user (api-spec #31)
      case 'auth/too-many-requests':
        return 'too-many';
      case 'auth/network-request-failed':
        return 'network';
      default:
        return 'invalid';
    }
  }
}

/** Tải sẵn SDK và đánh thức API, để lúc chọn xong tài khoản không phải chờ. */
export function prepareGoogle(): void {
  void Promise.all([import('firebase/auth'), loadAuth(), api('/health')]).catch(() => undefined);
}

export type GoogleResult = 'ok' | 'cancelled' | 'blocked' | 'locked' | 'network' | 'failed';

/**
 * Bấm nút Google (FR-33). `leaving`: tab đang chuyển sang trang Google, kết quả xử lý ở
 * `finishGoogle` khi quay về. Chưa có client ID thì đăng nhập xong ngay trong cửa sổ của Firebase.
 */
export async function loginWithGoogle(): Promise<GoogleResult | 'leaving'> {
  if (canRedirectToGoogle()) {
    window.location.assign(googleLoginUrl());
    return 'leaving';
  }
  return signInToTrekMate((sdk, auth) => {
    const provider = new sdk.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    auth.languageCode = 'vi';
    return sdk.signInWithPopup(auth, provider);
  });
}

/** Google vừa trả người dùng về: đổi kết quả lấy phiên TrekMate. */
export async function finishGoogle(): Promise<GoogleResult> {
  const reply = takeGoogleReply();
  if (typeof reply === 'string') {
    await dropUnfinishedGoogle();
    return reply;
  }
  return signInToTrekMate((sdk, auth) =>
    sdk.signInWithCredential(auth, sdk.GoogleAuthProvider.credential(null, reply.accessToken)),
  );
}

/** Tải lại trang khi API chưa kịp kích hoạt: bỏ phiên Google dở dang, giữ phiên đang dùng được. */
async function dropUnfinishedGoogle(): Promise<void> {
  const auth = await loadAuth();
  await auth.authStateReady();
  const token = await auth.currentUser?.getIdTokenResult();
  if (token?.signInProvider === 'google.com' && token.claims.status !== 'active')
    await auth.signOut();
}

/** Lấy phiên Firebase từ Google. Lần đầu thì API kích hoạt tài khoản, không cần OTP. */
async function signInToTrekMate(
  signIn: (sdk: typeof import('firebase/auth'), auth: Auth) => Promise<UserCredential>,
): Promise<GoogleResult> {
  const [sdk, auth] = await Promise.all([import('firebase/auth'), loadAuth()]);
  try {
    await signIn(sdk, auth);
    const { customToken } = await api<GoogleSignInResponse>('/auth/google', { method: 'POST' });
    // Không có customToken: tài khoản đã active từ trước, token vừa cấp đã đủ claim
    if (customToken) await sdk.signInWithCustomToken(auth, customToken);
    return 'ok';
  } catch (error) {
    switch ((error as { code?: unknown } | null)?.code) {
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
      case 'auth/user-cancelled':
        return 'cancelled';
      case 'auth/popup-blocked':
        return 'blocked';
      case 'auth/user-disabled':
      case 'account-locked':
        return 'locked';
      case 'auth/network-request-failed':
        return 'network';
      default:
        // Không giữ phiên chưa kích hoạt xong, để bấm lại là làm từ đầu
        await auth.signOut().catch(() => undefined);
        return 'failed';
    }
  }
}

export async function signOut(): Promise<void> {
  await (await loadAuth()).signOut();
}
