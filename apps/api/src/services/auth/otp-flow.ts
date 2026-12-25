import type { ResendOtpResponse, VerifyOtpResponse } from '@trekmate/shared';
import { OTP_RESEND_SECONDS } from '@trekmate/shared';
import { AppError } from '../../lib/app-error.js';
import type { AppDeps, AuthUser } from '../../lib/deps.js';
import type { Logger } from '../../lib/logger.js';
import { evaluateOtpAttempt, generateOtp, newOtpRecord, resendWaitSeconds } from '../otp/otp.js';

type Deps = Pick<AppDeps, 'accounts' | 'mailer'>;

/** Endpoint #3 `POST /auth/otp/verify` (api-spec §4, US-AUTH-03-AC01…AC04). */
export async function verifyOtp(
  { accounts }: Deps,
  logger: Logger,
  user: AuthUser,
  code: string,
  now: Date = new Date(),
): Promise<VerifyOtpResponse> {
  // Đã active (bấm lặp, hoặc mở lại trang sau khi xác minh) → trả như thành công, không ghi gì
  if (user.status === 'active') return { status: 'active' };

  const result = await accounts.updateOtp(user.uid, (record) =>
    evaluateOtpAttempt(record, user.uid, code, now),
  );
  switch (result.kind) {
    case 'invalid':
      // AC02: vẫn pending, báo số lần còn lại
      throw new AppError(
        'otp-invalid',
        result.attemptsLeft > 0
          ? `Mã không đúng. Bạn còn ${result.attemptsLeft} lần thử.`
          : 'Mã không đúng. Mã này không còn dùng được, hãy gửi mã mới.',
        { attemptsLeft: result.attemptsLeft },
      );
    case 'expired':
      // AC03
      throw new AppError('otp-expired', 'Mã đã hết hạn. Hãy gửi mã mới.');
    case 'exceeded':
      // AC04
      throw new AppError(
        'otp-attempts-exceeded',
        'Bạn đã nhập sai 5 lần. Mã này không còn dùng được, hãy gửi mã mới.',
        { attemptsLeft: 0 },
      );
    case 'ok':
      if (!(await accounts.activate(user.uid)))
        throw new AppError(
          'forbidden',
          'Email của tài khoản đã thay đổi sau khi đăng ký. Hãy đăng ký lại.',
        );
      logger.log('info', 'Xác minh email thành công', { uid: user.uid });
      return { status: 'active' };
  }
}

/** Endpoint #4 `POST /auth/otp/resend` (US-AUTH-03-AC05, US-AUTH-02-AC03). */
export async function resendOtp(
  { accounts, mailer }: Deps,
  logger: Logger,
  user: AuthUser,
  now: Date = new Date(),
): Promise<ResendOtpResponse> {
  if (user.status === 'active') return { retryAfterSec: 0 }; // không còn gì để xác minh
  if (user.google) {
    // Phiên Google bị ngắt giữa chừng: không cần mã, đăng nhập Google lại là xong (FR-33)
    throw new AppError(
      'validation-failed',
      'Tài khoản Google không cần mã. Hãy về trang đăng nhập và bấm Tiếp tục với Google.',
    );
  }
  const contact = await accounts.getContact(user.uid);
  if (!contact) throw new AppError('validation-failed', 'Tài khoản chưa đăng ký xong.');

  const wait = resendWaitSeconds(await accounts.getOtp(user.uid), now);
  if (wait > 0) {
    throw new AppError('otp-resend-too-soon', `Bạn có thể gửi lại sau ${wait} giây.`, {
      retryAfterSec: wait,
    });
  }

  const code = generateOtp();
  // Mã mới thay mã cũ: đủ 5 lần thử, hạn 10 phút tính lại (A-2)
  await accounts.saveOtp(user.uid, newOtpRecord(user.uid, code, now));
  try {
    await mailer.sendOtp(contact.email, contact.displayName, code);
  } catch (error) {
    await accounts.deleteOtp(user.uid).catch(() => undefined);
    logger.log('warn', 'Gửi lại email OTP thất bại', {
      uid: user.uid,
      error: error instanceof Error ? error.message : String(error),
    });
    throw new AppError(
      'email-send-failed',
      'Chưa gửi được email xác minh. Hãy thử lại sau ít phút.',
    );
  }
  logger.log('info', 'Gửi lại OTP', { uid: user.uid });
  return { retryAfterSec: OTP_RESEND_SECONDS };
}
