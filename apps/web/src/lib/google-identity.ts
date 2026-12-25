/**
 * Cửa sổ chọn tài khoản của Google Identity Services. Mở thẳng trang Google khi bấm, không đi qua
 * trang trung gian của Firebase nên nhanh hơn và không hiện tên miền Firebase (DEF-38).
 */
interface TokenClient {
  requestAccessToken(): void;
}

interface GoogleOAuth {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    prompt: string;
    callback: (response: { access_token?: string; error?: string }) => void;
    error_callback: (error: { type?: string }) => void;
  }): TokenClient;
}

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth } };
  }
}

const SCRIPT = 'https://accounts.google.com/gsi/client?hl=vi';
const clientId = () => import.meta.env.VITE_GOOGLE_CLIENT_ID;

/** Tải sẵn script của Google; chưa đặt client ID thì không tải gì. */
export function loadGoogleIdentity(): void {
  if (!clientId() || document.querySelector(`script[src="${SCRIPT}"]`)) return;
  const script = document.createElement('script');
  script.src = SCRIPT;
  script.async = true;
  // Tải hỏng thì gỡ ra để lần mở trang đăng nhập sau tải lại
  script.onerror = () => script.remove();
  document.head.append(script);
}

/** Đã đủ client ID và script. Chưa đủ thì dùng cửa sổ của Firebase. */
export const googleIdentityReady = (): boolean =>
  Boolean(clientId() && window.google?.accounts?.oauth2);

/** Mở cửa sổ Google và trả access token. Lỗi dùng cùng mã với Firebase để gom một chỗ. */
export function pickGoogleAccount(): Promise<string> {
  return new Promise((resolve, reject) => {
    const fail = (code: string) => reject(Object.assign(new Error(code), { code }));
    window
      .google!.accounts!.oauth2!.initTokenClient({
        client_id: clientId()!,
        scope: 'openid email profile',
        prompt: 'select_account',
        callback: ({ access_token, error }) => {
          if (access_token) resolve(access_token);
          else fail(error === 'access_denied' ? 'auth/user-cancelled' : 'auth/internal-error');
        },
        error_callback: ({ type }) => {
          if (type === 'popup_closed') fail('auth/popup-closed-by-user');
          else if (type === 'popup_failed_to_open') fail('auth/popup-blocked');
          else fail('auth/internal-error');
        },
      })
      .requestAccessToken();
  });
}
