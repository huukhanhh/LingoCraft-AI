import type { GoogleSignInResponse } from '@trekmate/shared';
import { api, ApiError, setTokenGetter } from './api-client';
import { googleIdentityReady, loadGoogleIdentity, pickGoogleAccount } from './google-identity';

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

/** Tải sẵn SDK để cửa sổ Google mở ngay khi bấm; chờ tải lâu thì trình duyệt chặn cửa sổ. */
export function prepareGoogle(): void {
  loadGoogleIdentity();
  void Promise.all([import('firebase/auth'), loadAuth()]).catch(() => undefined);
}

export type GoogleResult = 'ok' | 'cancelled' | 'blocked' | 'locked' | 'network' | 'failed';

/**
 * Đăng nhập bằng Google (FR-33). Lần đầu thì API kích hoạt tài khoản, không cần OTP.
 * `onChosen` chạy khi người dùng đã chọn xong tài khoản và cửa sổ Google đóng lại.
 */
export async function loginWithGoogle(onChosen?: () => void): Promise<GoogleResult> {
  const sdk = await import('firebase/auth');
  const auth = await loadAuth();
  try {
    let user;
    if (googleIdentityReady()) {
      const accessToken = await pickGoogleAccount();
      onChosen?.();
      const credential = sdk.GoogleAuthProvider.credential(null, accessToken);
      ({ user } = await sdk.signInWithCredential(auth, credential));
    } else {
      const provider = new sdk.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      auth.languageCode = 'vi';
      ({ user } = await sdk.signInWithPopup(auth, provider));
      onChosen?.();
    }
    const { customToken } = await api<GoogleSignInResponse>('/auth/google', { method: 'POST' });
    if (customToken) await sdk.signInWithCustomToken(auth, customToken);
    else await user.getIdToken(true);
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
