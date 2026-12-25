import { DISPLAY_NAME_MAX, DISPLAY_NAME_MIN, type GoogleSignInResponse } from '@trekmate/shared';
import { AppError } from '../../lib/app-error.js';
import type { AppDeps, AuthUser } from '../../lib/deps.js';
import type { Logger } from '../../lib/logger.js';

/** Tên Google có thể trống hoặc dài hơn giới hạn của `users.displayName`. */
function displayNameFor(name: string, email: string): string {
  for (const candidate of [name, email.split('@')[0] ?? '']) {
    const text = candidate.trim().slice(0, DISPLAY_NAME_MAX).trim();
    if (text.length >= DISPLAY_NAME_MIN) return text;
  }
  return 'Thành viên';
}

/** Endpoint #4b `POST /auth/google` (FR-33, DEC-18). Google đã xác minh email nên không cần OTP. */
export async function signInWithGoogle(
  { accounts }: Pick<AppDeps, 'accounts'>,
  logger: Logger,
  user: AuthUser,
): Promise<GoogleSignInResponse> {
  if (user.status === 'active') return { status: 'active' };
  if (!user.google || !user.email) {
    throw new AppError('forbidden', 'Phiên này không đăng nhập bằng Google.');
  }
  const customToken = await accounts.activateGoogle(user.uid, {
    email: user.email.toLowerCase(),
    displayName: displayNameFor(user.google.name, user.email),
  });
  logger.log('info', 'Kích hoạt tài khoản Google', { uid: user.uid });
  return { status: 'active', ...(customToken && { customToken }) };
}
