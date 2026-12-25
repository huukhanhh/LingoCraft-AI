#!/usr/bin/env node
/**
 * US-SETUP-01-AC02: bundle frontend không chứa khoá phía server.
 * Cách dùng: node scripts/check-bundle-secrets.mjs apps/web/dist
 * Kiểm 2 thứ: (1) tên biến server-only xuất hiện trong bundle;
 * (2) GIÁ TRỊ của các biến đó (nếu có trong môi trường CI) xuất hiện trong bundle.
 * Không in giá trị ra log.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SERVER_ONLY = ['GEMINI_API_KEY', 'FIREBASE_SERVICE_ACCOUNT', 'SMTP_PASS', 'SMTP_USER'];

const dir = process.argv[2];
if (!dir) {
  console.error('Thiếu thư mục bundle. Ví dụ: node scripts/check-bundle-secrets.mjs apps/web/dist');
  process.exit(2);
}

function* files(path) {
  for (const name of readdirSync(path)) {
    const full = join(path, name);
    if (statSync(full).isDirectory()) yield* files(full);
    else if (/\.(js|css|html|map|json)$/.test(name)) yield full;
  }
}

const values = SERVER_ONLY.map((name) => [name, process.env[name]]).filter(
  ([, v]) => typeof v === 'string' && v.length >= 8,
);

const problems = [];
for (const file of files(dir)) {
  const text = readFileSync(file, 'utf8');
  for (const name of SERVER_ONLY)
    if (text.includes(name)) problems.push(`${file}: có tên biến ${name}`);
  for (const [name, value] of values)
    if (text.includes(value)) problems.push(`${file}: có GIÁ TRỊ của ${name}`);
}

if (problems.length) {
  console.error('Bundle frontend chứa secret phía server (US-SETUP-01-AC02):');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.info(`OK: không thấy secret phía server trong ${dir} (${values.length} giá trị được so).`);
