import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GooglePage } from '../src/pages/auth/GooglePage';
import { LoginPage } from '../src/pages/auth/LoginPage';
import { googleLoginUrl, takeGoogleReply } from '../src/lib/google-redirect';
import { finishGoogle, loginWithGoogle } from '../src/lib/session';

const auth = vi.hoisted(() => ({
  signOut: vi.fn(async () => {}),
  authStateReady: async () => {},
  currentUser: null as null | object,
  languageCode: '',
}));
const sdk = vi.hoisted(() => ({
  signInWithPopup: vi.fn(async () => ({})),
  signInWithCredential: vi.fn(async (): Promise<object> => ({})),
  signInWithCustomToken: vi.fn(async () => ({})),
  credential: vi.fn((_id: null, accessToken: string) => ({ accessToken })),
}));
vi.mock('../src/lib/firebase', () => ({ auth }));
vi.mock('firebase/auth', () => ({
  signInWithPopup: sdk.signInWithPopup,
  signInWithCredential: sdk.signInWithCredential,
  signInWithCustomToken: sdk.signInWithCustomToken,
  GoogleAuthProvider: class {
    static credential = sdk.credential;
    setCustomParameters() {}
  },
}));

/** DEF-38: chuyển cả tab sang Google rồi quay về, không cửa sổ phụ, không trang trung gian. */
const CLIENT = 'web.apps.googleusercontent.com';

/** Bắt đầu một lượt đăng nhập rồi đặt địa chỉ như lúc Google trả về. */
function comeBack(reply: Record<string, string>) {
  const state = new URL(googleLoginUrl()).searchParams.get('state')!;
  history.replaceState(null, '', '/auth/google#' + new URLSearchParams({ state, ...reply }));
}

function renderReturn() {
  render(
    <MemoryRouter initialEntries={['/auth/google']}>
      <Routes>
        <Route path="/auth/google" element={<GooglePage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/account-status" element={<p>trang trạng thái</p>} />
        <Route path="/app/trips" element={<p>danh sách chuyến</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const mockApi = (body: object) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify(body)));

beforeEach(() => vi.stubEnv('VITE_GOOGLE_CLIENT_ID', CLIENT));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  auth.currentUser = null;
  sessionStorage.clear();
  history.replaceState(null, '', '/');
});

it('TC-AUTH-08-16 (DEF-38): địa chỉ mở ra là trang Google, quay về đúng web này', () => {
  const url = new URL(googleLoginUrl());
  expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    client_id: CLIENT,
    redirect_uri: location.origin + '/auth/google',
    response_type: 'token',
    prompt: 'select_account',
  });
  expect(new URL(googleLoginUrl()).searchParams.get('state')).not.toBe(
    url.searchParams.get('state'),
  );
});

it('TC-AUTH-08-16 (DEF-38): thiếu client ID thì dùng cửa sổ của Firebase', async () => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
  mockApi({});
  expect(await loginWithGoogle()).toBe('ok');
  expect(sdk.signInWithPopup).toHaveBeenCalledOnce();
});

it('TC-AUTH-08-17 (DEF-38): kết quả chỉ đọc được một lần và bị xoá khỏi địa chỉ', () => {
  comeBack({ access_token: 'g-token' });
  expect(takeGoogleReply()).toEqual({ accessToken: 'g-token' });
  expect(location.href).toBe(location.origin + '/auth/google');
  expect(takeGoogleReply()).toBe('failed');
});

it('TC-AUTH-08-17 (DEF-38): bỏ kết quả không do tab này yêu cầu', () => {
  comeBack({ access_token: 'token-la', state: 'nguoi-khac' });
  expect(takeGoogleReply()).toBe('failed');
  history.replaceState(null, '', '/auth/google#access_token=token-la');
  expect(takeGoogleReply()).toBe('failed');
});

it('TC-AUTH-08-18 (DEF-38): quay về với tài khoản đã chọn → danh sách chuyến', async () => {
  mockApi({ status: 'active', customToken: 'c-token' });
  comeBack({ access_token: 'g-token' });
  renderReturn();
  expect(await screen.findByText('danh sách chuyến')).toBeVisible();
  expect(sdk.credential).toHaveBeenCalledWith(null, 'g-token');
  expect(sdk.signInWithCustomToken).toHaveBeenCalledWith(auth, 'c-token');
  expect(sdk.signInWithPopup).not.toHaveBeenCalled();
});

it('TC-AUTH-08-18 (DEF-38): huỷ ở trang Google → về đăng nhập, không báo lỗi', async () => {
  mockApi({});
  comeBack({ error: 'access_denied' });
  renderReturn();
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(sdk.signInWithCredential).not.toHaveBeenCalled();
});

it('TC-AUTH-08-18 (DEF-38): bị khoá → AUTH-05; lỗi khác → về đăng nhập kèm lý do, bỏ phiên', async () => {
  mockApi({});
  sdk.signInWithCredential.mockRejectedValueOnce({ code: 'auth/user-disabled' });
  comeBack({ access_token: 'g-token' });
  renderReturn();
  expect(await screen.findByText('trang trạng thái')).toBeVisible();

  sdk.signInWithCredential.mockRejectedValueOnce({ code: 'auth/internal-error' });
  comeBack({ access_token: 'g-token' });
  renderReturn();
  expect(await screen.findByRole('alert')).toHaveTextContent('Chưa đăng nhập được bằng Google');
  expect(auth.signOut).toHaveBeenCalled();
});

it.each([
  ['google.com', undefined, 1],
  ['google.com', 'active', 0],
  ['password', 'pending', 0],
])(
  'TC-AUTH-08-19: tải lại giữa chừng, phiên %s trạng thái %s → đăng xuất %i lần',
  async (signInProvider, status, times) => {
    auth.currentUser = { getIdTokenResult: async () => ({ signInProvider, claims: { status } }) };
    expect(await finishGoogle()).toBe('failed');
    expect(auth.signOut).toHaveBeenCalledTimes(times);
  },
);

it('TC-AUTH-08-20: lỗi chỉ hiện một lần, không nằm lại trong lịch sử trang', async () => {
  mockApi({});
  let state: unknown = 'chưa đọc';
  function Spy() {
    state = useLocation().state;
    return null;
  }
  render(
    <MemoryRouter initialEntries={[{ pathname: '/auth/login', state: { alert: 'Lỗi thử' } }]}>
      <LoginPage />
      <Spy />
    </MemoryRouter>,
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('Lỗi thử');
  await vi.waitFor(() => expect(state).toBeNull());
  expect(screen.getByRole('alert')).toBeVisible();
});
