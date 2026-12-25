import { loadEnv } from '../../src/config/env.js';

export const PROJECT_ID = 'demo-trekmate';

/** Dừng sớm, rõ lý do, khi ai đó chạy nhầm test Emulator bằng `vitest` trần. */
export function requireEmulators(): void {
  for (const name of ['FIREBASE_AUTH_EMULATOR_HOST', 'FIRESTORE_EMULATOR_HOST']) {
    if (!process.env[name]) {
      throw new Error(`Thiếu ${name}. Chạy bằng "npm run test:emulator" ở gốc repo.`);
    }
  }
}

export function emulatorEnv() {
  requireEmulators();
  return loadEnv({
    NODE_ENV: 'test',
    WEB_ORIGIN: 'http://localhost:5173',
    LOG_LEVEL: 'silent',
    FIREBASE_PROJECT_ID: PROJECT_ID,
    FIREBASE_AUTH_EMULATOR_HOST: process.env.FIREBASE_AUTH_EMULATOR_HOST,
    FIRESTORE_EMULATOR_HOST: process.env.FIRESTORE_EMULATOR_HOST,
  });
}

/** Đăng nhập email + mật khẩu qua REST của Auth Emulator, lấy ID token thật của Emulator. */
export async function signIn(email: string, password: string): Promise<string> {
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const res = await fetch(
    `http://${host}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  const body = (await res.json()) as { idToken?: string };
  if (!body.idToken) throw new Error(`Đăng nhập Emulator thất bại cho ${email}`);
  return body.idToken;
}

/** Gọi thẳng REST của Auth như một client có web key, không qua API của TrekMate. */
export async function identity(method: string, body: object): Promise<Record<string, unknown>> {
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const res = await fetch(
    `http://${host}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=demo-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true, ...body }),
    },
  );
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) throw new Error(`accounts:${method} lỗi: ${JSON.stringify(json)}`);
  return json;
}

/** Đăng nhập Google giả lập: Auth Emulator nhận `id_token` là JSON thay cho token thật của Google. */
export async function signInGoogle(
  email: string,
  name = 'Nguyễn Hà',
  linkTo?: string,
): Promise<string> {
  const idToken = JSON.stringify({ sub: 'g-' + email, email, email_verified: true, name });
  const body = await identity('signInWithIdp', {
    postBody: new URLSearchParams({ id_token: idToken, providerId: 'google.com' }).toString(),
    requestUri: 'http://localhost',
    returnIdpCredential: true,
    ...(linkTo && { idToken: linkTo }),
  });
  return body.idToken as string;
}

/** Xoá sạch Auth và Firestore của Emulator giữa các test. */
export async function resetEmulators(): Promise<void> {
  const auth = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const fs = process.env.FIRESTORE_EMULATOR_HOST;
  await fetch(`http://${auth}/emulator/v1/projects/${PROJECT_ID}/accounts`, { method: 'DELETE' });
  await fetch(`http://${fs}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`, {
    method: 'DELETE',
  });
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
