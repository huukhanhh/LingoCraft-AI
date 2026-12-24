#!/usr/bin/env node
/**
 * Đặt quyền System Admin cho một tài khoản đã xác minh email (US-ADMIN-01, BR-12).
 * Giao diện không cấp được quyền này; người giữ service account chạy script trên máy mình.
 *
 *   FIREBASE_SERVICE_ACCOUNT="$(cat <file JSON>)" node scripts/set-admin.mjs <email>            # chỉ xem
 *   FIREBASE_SERVICE_ACCOUNT="$(cat <file JSON>)" node scripts/set-admin.mjs <email> --confirm  # ghi
 *
 * Xong thì tài khoản đó đăng xuất và đăng nhập lại để nhận quyền.
 */
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const [email, flag] = process.argv.slice(2);

function stop(message) {
  console.error(message);
  process.exit(1);
}

function connect() {
  const { FIREBASE_SERVICE_ACCOUNT, FIREBASE_AUTH_EMULATOR_HOST, FIRESTORE_EMULATOR_HOST } =
    process.env;
  if (FIREBASE_AUTH_EMULATOR_HOST && FIRESTORE_EMULATOR_HOST) {
    const projectId = process.env.FIREBASE_PROJECT_ID ?? 'demo-trekmate';
    return { app: initializeApp({ projectId }), target: `${projectId} (Emulator)` };
  }
  if (FIREBASE_AUTH_EMULATOR_HOST || FIRESTORE_EMULATOR_HOST)
    stop('Chỉ có một trong hai biến Emulator. Đặt đủ cả hai hoặc bỏ cả hai.');
  if (!FIREBASE_SERVICE_ACCOUNT) stop('Thiếu biến FIREBASE_SERVICE_ACCOUNT.');
  let account;
  try {
    account = JSON.parse(FIREBASE_SERVICE_ACCOUNT);
  } catch {
    stop('FIREBASE_SERVICE_ACCOUNT không phải JSON hợp lệ.');
  }
  return { app: initializeApp({ credential: cert(account) }), target: account.project_id };
}

if (!email?.includes('@') || (flag && flag !== '--confirm'))
  stop('Cách dùng: node scripts/set-admin.mjs <email> [--confirm]');

const { app, target } = connect();
const auth = getAuth(app);
const user = await auth.getUserByEmail(email).catch((error) => {
  if (error.code === 'auth/user-not-found') return null;
  throw error;
});
if (!user) stop(`Project ${target}: không có tài khoản này.`);
if (user.disabled || user.customClaims?.status !== 'active')
  stop(`Project ${target}: tài khoản chưa xác minh email hoặc đang bị khoá.`);

const profile = getFirestore(app).collection('users').doc(user.uid);
if (!(await profile.get()).exists) stop(`Project ${target}: tài khoản chưa có hồ sơ.`);

if (flag !== '--confirm') {
  console.info(`Project ${target}: sẽ đặt ${email} làm Admin. Thêm --confirm để ghi.`);
} else {
  await profile.update({ role: 'admin', updatedAt: Timestamp.now() });
  await auth.setCustomUserClaims(user.uid, { ...user.customClaims, role: 'admin' });
  console.info(`Project ${target}: ${email} đã là Admin. Đăng xuất rồi đăng nhập lại.`);
}
