import { afterEach, expect, it, vi } from 'vitest';
import {
  googleIdentityReady,
  loadGoogleIdentity,
  pickGoogleAccount,
} from '../src/lib/google-identity';
import { loginWithGoogle } from '../src/lib/session';

const auth = vi.hoisted(() => ({ signOut: vi.fn(async () => {}), languageCode: '' }));
const sdk = vi.hoisted(() => {
  const user = { getIdToken: async () => 'token' };
  return {
    signInWithPopup: vi.fn(async () => ({ user })),
    signInWithCredential: vi.fn(async () => ({ user })),
    credential: vi.fn((_id: null, accessToken: string) => ({ accessToken })),
  };
});
vi.mock('../src/lib/firebase', () => ({ auth }));
vi.mock('firebase/auth', () => ({
  signInWithPopup: sdk.signInWithPopup,
  signInWithCredential: sdk.signInWithCredential,
  signInWithCustomToken: vi.fn(async () => {}),
  GoogleAuthProvider: class {
    static credential = sdk.credential;
    setCustomParameters() {}
  },
}));

/** DEF-38: cửa sổ mở thẳng Google; thiếu client ID hoặc script thì vẫn dùng cửa sổ của Firebase. */
type Config = Parameters<
  NonNullable<NonNullable<NonNullable<Window['google']>['accounts']>['oauth2']>['initTokenClient']
>[0];

function fakeGoogle(answer: (config: Config) => void) {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'web.apps.googleusercontent.com');
  window.google = {
    accounts: {
      oauth2: { initTokenClient: (config) => ({ requestAccessToken: () => answer(config) }) },
    },
  };
}

const scripts = () => document.querySelectorAll('script[src*="accounts.google.com"]');

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  delete window.google;
  scripts().forEach((script) => script.remove());
});

it('TC-AUTH-08-16 (DEF-38): chỉ tải script Google khi có client ID, tải hỏng thì lần sau tải lại', () => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
  loadGoogleIdentity();
  expect(scripts()).toHaveLength(0);

  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'web.apps.googleusercontent.com');
  loadGoogleIdentity();
  loadGoogleIdentity();
  expect(scripts()).toHaveLength(1);
  expect(googleIdentityReady()).toBe(false);

  scripts()[0]!.dispatchEvent(new Event('error'));
  expect(scripts()).toHaveLength(0);
});

it('TC-AUTH-08-17 (DEF-38): đủ điều kiện thì dùng cửa sổ Google, không mở cửa sổ Firebase', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
  const onChosen = vi.fn();
  fakeGoogle((config) => {
    expect(config).toMatchObject({ prompt: 'select_account', scope: 'openid email profile' });
    config.callback({ access_token: 'g-token' });
  });
  expect(await loginWithGoogle(onChosen)).toBe('ok');
  expect(sdk.credential).toHaveBeenCalledWith(null, 'g-token');
  expect(sdk.signInWithCredential).toHaveBeenCalledOnce();
  expect(sdk.signInWithPopup).not.toHaveBeenCalled();
  expect(onChosen).toHaveBeenCalledOnce();
});

it('TC-AUTH-08-17 (DEF-38): script Google chưa có thì vẫn đăng nhập bằng cửa sổ Firebase', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'web.apps.googleusercontent.com');
  expect(await loginWithGoogle()).toBe('ok');
  expect(sdk.signInWithPopup).toHaveBeenCalledOnce();
});

it.each([
  ['popup_closed', 'cancelled'],
  ['popup_failed_to_open', 'blocked'],
  ['unknown', 'failed'],
])('TC-AUTH-08-18 (DEF-38): cửa sổ Google báo %s → %s', async (type, result) => {
  fakeGoogle((config) => config.error_callback({ type }));
  expect(await loginWithGoogle()).toBe(result);
  expect(sdk.signInWithCredential).not.toHaveBeenCalled();
});

it('TC-AUTH-08-18 (DEF-38): từ chối cấp quyền thì coi như huỷ', async () => {
  fakeGoogle((config) => config.callback({ error: 'access_denied' }));
  await expect(pickGoogleAccount()).rejects.toMatchObject({ code: 'auth/user-cancelled' });
});
