// Run on a clean demo project. Navigate manually, so credentials never enter this script.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const [origin, output, mode] = process.argv.slice(2);
if (!origin || !output || (mode && mode !== '--public')) {
  throw new Error('node scripts/screenshots.mjs <origin> <new-directory> [--public]');
}
const url = new URL(origin);
if (
  !['http:', 'https:'].includes(url.protocol) ||
  (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) ||
  url.username ||
  url.password ||
  url.pathname !== '/' ||
  url.search ||
  url.hash
) {
  throw new Error('Chỉ dùng địa chỉ gốc HTTPS hoặc localhost.');
}
const { chromium } = createRequire(import.meta.url)('playwright-core');
const screens = [
  'AUTH-02',
  'USER-02',
  'USER-03',
  'TRIP-01',
  'TRIP-02',
  'TRIP-04',
  'TRIP-05',
  'TRIP-06',
  'TRIP-07',
  'TRIP-09',
  'TRIP-10',
  'BUD-01',
  'BUD-02',
  'BUD-04',
  'BUD-05',
];
const browser = await chromium.launch({
  headless: !!mode,
  executablePath: process.env.CHROMIUM_PATH,
});
const terminal = createInterface({ input: stdin, output: stdout });
try {
  await mkdir(output);
  const page = await browser.newPage();
  await page.goto(url.origin + '/auth/register');
  await page.getByRole('button', { name: 'Đăng ký và nhận mã' }).waitFor();
  for (const id of mode ? ['AUTH-02'] : screens) {
    for (const [size, width, height] of [
      ['mobile', 390, 844],
      ['desktop', 1280, 840],
    ]) {
      await page.setViewportSize({ width, height });
      if (
        !mode &&
        (
          await terminal.question(
            id +
              ' ' +
              size +
              ' · Mở đúng màn bằng dữ liệu demo, ẩn mã mời, QR và thông tin riêng. Gõ CHUP để lưu, Enter để bỏ qua. ',
          )
        ).trim() !== 'CHUP'
      )
        continue;
      if (new URL(page.url()).origin !== url.origin) throw new Error('Sai môi trường.');
      const visible = await page.locator('body').innerText();
      if (
        /@|\/invite\/|\d{9,}/u.test(visible) ||
        ((await page
          .locator(
            'input[type=password]:not(:placeholder-shown),input[autocomplete=one-time-code],svg:has(title),svg[aria-label*="QR"],canvas',
          )
          .count()) &&
          id !== 'AUTH-02')
      ) {
        console.warn('Bỏ qua màn có thể chứa thông tin riêng.');
        continue;
      }
      if (
        id === 'AUTH-02' &&
        (new URL(page.url()).pathname !== '/auth/register' ||
          (await page
            .locator('input')
            .evaluateAll((inputs) => inputs.some((input) => input.value))))
      )
        throw new Error('Cần mở form đăng ký trống.');
      const image = await page.screenshot({
        fullPage: true,
        animations: 'disabled',
        mask: [
          page.locator(
            'input[type=email],input[type=password],input[type=tel],input[readonly],img[src^="data:"],svg:has(title),svg[aria-label*="QR"]',
          ),
        ],
      });
      await writeFile(join(output, id + '-' + size + '.png'), image, { flag: 'wx' });
    }
  }
} finally {
  terminal.close();
  await browser.close();
}
