/**
 * Đăng nhập Google bằng cách chuyển cả tab sang trang Google rồi quay về `/auth/google`.
 * Không mở cửa sổ phụ, không đi qua trang trung gian của Firebase hay của thư viện Google (DEF-38).
 */
export const GOOGLE_RETURN_PATH = '/auth/google';

const KEY = 'googleLogin';
const clientId = () => import.meta.env.VITE_GOOGLE_CLIENT_ID;

/** Chưa đặt client ID (máy dev, Preview) thì dùng cửa sổ của Firebase. */
export const canRedirectToGoogle = (): boolean => Boolean(clientId());

/** Địa chỉ trang chọn tài khoản. Nhớ `state` để lúc quay về biết đúng là lượt do tab này mở. */
export function googleLoginUrl(): string {
  const state = crypto.randomUUID();
  sessionStorage.setItem(KEY, state);
  const params = new URLSearchParams({
    client_id: clientId()!,
    redirect_uri: location.origin + GOOGLE_RETURN_PATH,
    response_type: 'token',
    scope: 'openid email profile',
    prompt: 'select_account',
    hl: 'vi',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export type GoogleReply = { accessToken: string } | 'cancelled' | 'failed';

/**
 * Đọc kết quả Google để ở phần `#` của địa chỉ, dùng một lần. Xoá ngay khỏi thanh địa chỉ để
 * token không nằm lại trong lịch sử trình duyệt.
 */
export function takeGoogleReply(): GoogleReply {
  const reply = new URLSearchParams(location.hash.slice(1));
  const state = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  history.replaceState(history.state, '', location.pathname);
  if (!state || reply.get('state') !== state) return 'failed';
  if (reply.get('error') === 'access_denied') return 'cancelled';
  const accessToken = reply.get('access_token');
  return accessToken ? { accessToken } : 'failed';
}
