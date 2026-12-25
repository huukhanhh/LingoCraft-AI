#!/usr/bin/env node
/* global document -- mã trong page.evaluate chạy ở trình duyệt */
/**
 * Chụp ảnh cho 06-release/user-guide.md (release-guide.md §3), tên ảnh theo Screen ID.
 * Dữ liệu demo tự tạo trên Firebase Emulator, chỉ dùng email @example.test.
 *
 * Mở 3 terminal ở gốc repo: `npm run emulators`, `npm run dev:api`, `npm run dev:web`. Sau đó:
 *   npm install --no-save playwright && npx playwright install chromium
 *   node scripts/screenshots.mjs
 *
 * Màn TRIP-03 dùng phản hồi AI mẫu trong file này, không gọi Gemini.
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const { chromium } = createRequire(import.meta.url)('playwright');

process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
const WEB = process.env.WEB_URL ?? 'http://localhost:5173';
const OUT = process.argv[2] ?? '06-release/screenshots';
const password = randomUUID();
const app = initializeApp({ projectId: 'demo-trekmate' });
const db = getFirestore(app);

async function person(displayName, role = 'user') {
  const email = `demo-${randomUUID().slice(0, 6)}@example.test`;
  const { uid } = await getAuth(app).createUser({ email, password });
  await getAuth(app).setCustomUserClaims(uid, { status: 'active', role });
  await db
    .collection('users')
    .doc(uid)
    .set({ uid, displayName, email, role, status: 'active', interests: ['am_thuc', 'van_hoa'] });
  const res = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  const { idToken } = await res.json();
  const call = async (path, body, method = 'POST') => {
    const r = await fetch(WEB + '/api/v1' + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken },
      body: body && JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${await r.text()}`);
    return r.status === 204 ? undefined : r.json();
  };
  return { uid, email, call };
}

const [an, binh, chi, admin] = [
  await person('An (demo)'),
  await person('Bình (demo)'),
  await person('Chi (demo)'),
  await person('Quản trị (demo)', 'admin'),
];
const { id } = await an.call('/trips', {
  name: 'Hà Nội 4N3Đ (demo)',
  destination: 'Hà Nội',
  startDate: '2027-01-15',
  endDate: '2027-01-18',
  travelerCount: 4,
});
const trip = '/trips/' + id;
const { code } = await an.call(trip + '/invites');
await binh.call(`/invites/${code}/accept`);

const places = [
  ['Ăn sáng phở', 'Phố cổ Hà Nội', '08:00', 60, 60000, 21.034, 105.851],
  ['Thăm Lăng Bác', 'Lăng Chủ tịch Hồ Chí Minh', '09:30', 90, 0, 21.0368, 105.8346],
  ['Dạo Hồ Gươm', 'Hồ Hoàn Kiếm', '14:00', 90, 0, 21.0287, 105.8524],
  ['Thăm Văn Miếu', 'Văn Miếu - Quốc Tử Giám', '16:00', 60, 70000, 21.0293, 105.8355],
];
const activities = places.map(
  ([title, placeName, startTime, durationMin, estimatedCost, lat, lng], order) => ({
    day: 1,
    title,
    placeName,
    startTime,
    durationMin,
    estimatedCost,
    order,
    verified: true,
    placeId: 'demo-' + order,
    location: { lat, lng },
    source: 'ai',
  }),
);
for (const item of activities) {
  const ref = db.collection(`trips/${id}/items`).doc();
  await ref.set({ ...item, id: ref.id });
}

const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const tasks = [
  ['Đặt phòng homestay', an, 'done'],
  ['Mua vé tàu khứ hồi', binh, 'in_progress'],
  ['Thuê xe máy', binh, 'todo'],
];
for (const [title, who, status] of tasks) {
  const task = await an.call(trip + '/tasks', {
    title,
    assigneeId: who.uid,
    dueDate: '2027-01-10',
  });
  if (status !== 'todo') await an.call(`${trip}/tasks/${task.id}`, { status }, 'PATCH');
}
await an.call(trip + '/budget', { total: 14000000 }, 'PUT');
const expenses = [
  ['Đặt cọc homestay', 'lodging', 3500000, an],
  ['Vé tàu', 'transport', 2400000, binh],
  ['Ăn tối ngày 1', 'food', 800000, an],
];
for (const [description, category, amount, payer] of expenses)
  await an.call(trip + '/expenses', {
    description,
    category,
    amount,
    date: today,
    payerId: payer.uid,
    sharerIds: [an.uid, binh.uid],
  });
await an.call(
  trip + '/payees/me',
  { bankBin: '970416', accountNo: '0000000000', accountName: 'TAI KHOAN DEMO' },
  'PUT',
);
await an.call(trip + '/settlements');
const { settlement } = (await an.call(trip, undefined, 'GET')).budget;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const sizes = {
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 800 } },
};
async function session(size, who) {
  const context = await browser.newContext({
    ...sizes[size],
    deviceScaleFactor: size === 'mobile' ? 2 : 1,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  });
  const page = await context.newPage();
  if (who) {
    await page.goto(WEB + '/auth/login');
    await page.getByLabel('Email').fill(who.email);
    await page.getByRole('textbox', { name: 'Mật khẩu', exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await page.waitForURL('**/app/trips');
  }
  const shot = async (screen, path, ready, fullPage = true) => {
    if (path) await page.goto(WEB + path);
    await page.getByText(ready).filter({ visible: true }).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
    // Kéo khung nhìn bằng cả trang, để thanh điều hướng dưới đáy nằm cuối ảnh thay vì giữa ảnh
    const { viewport } = sizes[size];
    if (fullPage) {
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ ...viewport, height: Math.max(viewport.height, height) });
    }
    await page.screenshot({ path: `${OUT}/${screen}-${size}.png` });
    await page.setViewportSize(viewport);
    console.info(`${screen}-${size}.png`);
  };
  return { page, shot, close: () => context.close() };
}

const at = '/app/trips/' + id;
const guest = await session('mobile');
await guest.shot('AUTH-01', '/auth/login', 'Quên mật khẩu?');
await guest.shot('AUTH-02', '/auth/register', 'Xác nhận mật khẩu');
await guest.page.getByLabel('Tên hiển thị').fill('Dũng (demo)');
await guest.page.getByLabel('Email').fill(`demo-${randomUUID().slice(0, 6)}@example.test`);
await guest.page.getByRole('textbox', { name: 'Mật khẩu', exact: true }).fill(password);
await guest.page.getByRole('textbox', { name: 'Xác nhận mật khẩu' }).fill(password);
await guest.page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
await guest.shot('AUTH-03', undefined, 'Xác thực');
await guest.close();

const invited = await session('mobile', chi);
await invited.shot('USER-03', '/invite/' + code, 'Tham gia');
await invited.close();

const mobile = await session('mobile', an);
await mobile.shot('USER-05', '/app/preferences', 'Lưu sở thích');
await mobile.shot('USER-04', '/app/profile', 'Lưu hồ sơ');
await mobile.shot('USER-02', '/app/trips/new', 'Tạo chuyến đi mới');
await mobile.shot('TRIP-01', at, 'việc còn lại');
await mobile.shot('TRIP-04', at + '/itinerary', 'Ăn sáng phở');
await mobile.page.goto(WEB + at + '/map');
await mobile.page.getByRole('button', { name: 'Danh sách' }).click();
await mobile.page.getByRole('button', { name: 'Đề xuất tuyến' }).click();
await mobile.shot('TRIP-06', undefined, 'Áp dụng');
await mobile.shot('TRIP-07', at + '/members', 'Hiệu lực đến');
await mobile.shot('TRIP-09', at + '/tasks', 'Thuê xe máy');
await mobile.shot('BUD-01', at + '/budget/setup', 'Lưu hạn mức');
await mobile.shot('BUD-02', at + '/budget', 'Cả chuyến');
await mobile.shot('BUD-03', at + '/expenses', 'Đặt cọc homestay');
await mobile.page.getByRole('button', { name: 'Thêm khoản chi' }).click();
await mobile.shot('BUD-04', undefined, 'Lưu khoản chi');
await mobile.shot('BUD-05', at + '/settlement', 'Xem VietQR');
await mobile.shot(
  'BUD-06',
  `${at}/settlement/0/qr?version=${encodeURIComponent(settlement.computedAt)}`,
  'Đối chiếu tên',
);
await mobile.page.route('**/ai-plans', (route) =>
  route.request().method() === 'GET'
    ? route.fulfill({ json: [] })
    : route.fulfill({ json: { requestId: 'demo', status: 'succeeded', preview: activities } }),
);
await mobile.shot('TRIP-02', at + '/ai', 'Tạo gợi ý');
await mobile.page.getByRole('button', { name: 'Tạo gợi ý' }).click();
await mobile.shot('TRIP-03', undefined, 'Xem trước lịch trình', false);
await mobile.close();

const desktop = await session('desktop', an);
await desktop.shot('USER-01', '/app/trips', 'Sắp diễn ra');
await desktop.shot('TRIP-09', at + '/tasks', 'Thuê xe máy');
await desktop.shot('BUD-02', at + '/budget', 'Cả chuyến');
await desktop.close();

const manager = await session('desktop', admin);
await manager.page.goto(WEB + '/admin/users');
await manager.page.getByLabel(/Tìm theo/).fill(binh.email);
await manager.page.getByRole('button', { name: 'Tìm' }).click();
await manager.page.getByRole('button', { name: 'Khoá', exact: true }).click();
await manager.shot('ADMIN-03', undefined, 'Xác nhận khoá');
await manager.close();
await browser.close();
