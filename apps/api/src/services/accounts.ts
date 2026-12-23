import { randomInt, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Timestamp } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';
import type { Preferences, Profile } from '@trekmate/shared';
import type { RouteContext } from '../routes/index.js';
import { AppError } from '../lib/app-error.js';
import { firebaseAuth, firestore } from '../lib/firebase-admin.js';
import type { AuthUser } from '../lib/deps.js';
import type { Env } from '../config/env.js';

const derive = promisify(scrypt);
async function mail(env: Env, email: string, code: string) {
  await deliver(
    env,
    email,
    'Xác minh tài khoản TrekMate',
    'Mã xác minh TrekMate của bạn là ' +
      code +
      '. Mã có hiệu lực trong 10 phút. Không chia sẻ mã này.',
  );
}
export async function deliver(env: Env, email: string, subject: string, text: string) {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) throw new Error('SMTP chưa cấu hình');
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    requireTLS: true,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  await transport.sendMail({
    from: env.MAIL_FROM ?? env.SMTP_USER,
    to: email,
    subject,
    text,
  });
}
function cooldown(sent?: Timestamp) {
  return Math.max(0, Math.ceil(((sent?.toMillis() ?? 0) + 60000 - Date.now()) / 1000));
}
function pending(profile: Profile | undefined) {
  if (profile?.status !== 'pending')
    throw new AppError('forbidden', 'Tài khoản không chờ xác minh.');
  return profile;
}
export function accounts({ env, deps, logger }: RouteContext) {
  const users = () => firestore(env).collection('users');
  const codes = () => firestore(env).collection('otpCodes');
  async function send(uid: string, requestId?: string) {
    const db = firestore(env);
    const ref = codes().doc(uid);
    const code = String(randomInt(1000000)).padStart(6, '0');
    const salt = randomBytes(16).toString('hex');
    const digest = (await derive(code, salt, 32)) as Buffer;
    const codeHash = salt + ':' + digest.toString('hex');
    const email = await db.runTransaction(async (tx) => {
      const profile = pending((await tx.get(users().doc(uid))).data() as Profile | undefined);
      const retryAfterSec = cooldown((await tx.get(ref)).get('lastSentAt'));
      if (retryAfterSec)
        throw new AppError('otp-resend-too-soon', 'Vui lòng chờ trước khi gửi lại.', {
          retryAfterSec,
        });
      tx.set(ref, {
        codeHash,
        attemptsLeft: 5,
        lastSentAt: Timestamp.now(),
        expiresAt: Timestamp.fromMillis(Date.now() + 600000),
      });
      return profile.email;
    });
    const start = Date.now();
    try {
      await (deps.sendOtp ?? mail)(env, email, code);
      logger.log('info', 'otp-sent', { uid, requestId, durationMs: Date.now() - start });
    } catch {
      logger.log('warn', 'email-send-failed', { uid, requestId, durationMs: Date.now() - start });
      throw new AppError(
        'email-send-failed',
        'Chưa gửi được email. Hãy yêu cầu gửi lại mã sau 60 giây.',
      );
    }
  }
  return {
    async register(
      input: { email: string; displayName: string; password: string },
      requestId?: string,
    ) {
      const auth = firebaseAuth(env);
      const { uid } = await auth.createUser(input).catch((e: unknown) => {
        const code = (e as { code?: string }).code;
        if (code === 'auth/email-already-exists')
          throw new AppError('email-already-in-use', 'Email đã được sử dụng.', {
            fields: { email: 'Email đã được sử dụng.' },
          });
        if (code === 'auth/invalid-password' || code === 'auth/password-does-not-meet-requirements')
          throw new AppError('validation-failed', 'Mật khẩu chưa đạt yêu cầu.');
        throw e;
      });
      const claims = { status: 'pending', role: 'user' };
      try {
        await auth.setCustomUserClaims(uid, claims);
        const now = Timestamp.now();
        await users()
          .doc(uid)
          .create({
            uid,
            email: input.email,
            displayName: input.displayName,
            interests: [],
            ...claims,
            createdAt: now,
            updatedAt: now,
          });
      } catch (e) {
        await auth.deleteUser(uid);
        throw e;
      }
      await send(uid, requestId);
      return { uid };
    },
    send,
    async verify(uid: string, code: string) {
      const db = firestore(env);
      const ref = codes().doc(uid);
      const user = users().doc(uid);
      // Trả lỗi sau khi commit để không hoàn tác số lượt sai (A-2).
      const result = await db.runTransaction(async (tx) => {
        const profile = (await tx.get(user)).data() as Profile | undefined;

        pending(profile);
        const snapshot = await tx.get(ref);
        const otp = snapshot.data();
        if (!otp || !otp.attemptsLeft)
          return new AppError('otp-attempts-exceeded', 'Vui lòng yêu cầu mã mới.');
        if (otp.expiresAt.toMillis() <= Date.now())
          return new AppError('otp-expired', 'Mã đã hết hạn. Hãy gửi lại mã.');
        const [salt, hash] = otp.codeHash.split(':');
        if (!timingSafeEqual((await derive(code, salt, 32)) as Buffer, Buffer.from(hash, 'hex'))) {
          const attemptsLeft = otp.attemptsLeft - 1;
          // Giữ mốc gửi để không vô hiệu hoá thời gian chờ khi đã hết lượt.
          tx.update(ref, { attemptsLeft, ...(!attemptsLeft ? { codeHash: '' } : {}) });
          return new AppError('otp-invalid', 'Mã chưa đúng. Còn ' + attemptsLeft + ' lần thử.', {
            attemptsLeft,
          });
        }
        tx.delete(ref);
        tx.update(user, { status: 'active', updatedAt: Timestamp.now() });
      });
      if (result) throw result;
      await activate(uid);
    },
    async me(actor: AuthUser) {
      const profile = (await users().doc(actor.uid).get()).data() as Profile | undefined;
      if (!profile) throw new AppError('user-not-found', 'Không tìm thấy hồ sơ.');
      if (profile.status === 'locked')
        throw new AppError('account-locked', 'Tài khoản của bạn đã bị khoá.');
      if (actor.status === 'pending' && profile.status === 'active') await activate(actor.uid);
      if (profile.status === 'pending')
        profile.retryAfterSec = cooldown((await codes().doc(actor.uid).get()).get('lastSentAt'));
      return profile;
    },
    async profile(
      uid: string,
      patch: Pick<Partial<Profile>, 'displayName' | 'avatarUrl' | 'phone' | 'uid'>,
    ) {
      if (patch.uid !== undefined && patch.uid !== uid)
        throw new AppError('forbidden', 'Bạn chỉ có thể chỉnh sửa tài khoản của mình.');
      const db = firestore(env);
      await db.runTransaction(async (tx) => {
        const memberships = await tx.get(
          db.collection('trips').where('memberIds', 'array-contains', uid),
        );
        const changes = {
          ...(patch.displayName ? { displayName: patch.displayName } : {}),
          ...(patch.avatarUrl ? { avatarUrl: patch.avatarUrl } : {}),
        };
        if (Object.keys(changes).length)
          for (const trip of memberships.docs)
            tx.update(trip.ref.collection('members').doc(uid), changes);
        tx.update(users().doc(uid), {
          ...changes,
          ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
          updatedAt: Timestamp.now(),
        });
      });
    },
    async preferences(uid: string, input: Preferences) {
      await users()
        .doc(uid)
        .update({ ...input, updatedAt: Timestamp.now() });
    },
  };
  // Có thể chạy lại khi Auth tạm thời gián đoạn sau khi Firestore đã commit.
  async function activate(uid: string) {
    const auth = firebaseAuth(env);
    const record = await auth.getUser(uid);
    if (record.disabled || record.customClaims?.status === 'locked')
      throw new AppError('account-locked', 'Tài khoản của bạn đã bị khoá.');
    const email = (await users().doc(uid).get()).get('email');
    if (!record.email || record.email.toLowerCase() !== email.toLowerCase())
      throw new AppError('forbidden', 'Email đã thay đổi, vui lòng liên hệ hỗ trợ.');
    await auth.updateUser(uid, { emailVerified: true });
    await auth.setCustomUserClaims(uid, { ...record.customClaims, status: 'active' });
  }
}
