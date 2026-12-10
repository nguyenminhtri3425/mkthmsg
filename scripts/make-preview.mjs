// Gộp dist/ + data/demo.json (dữ liệu GIẢ) thành một file HTML mở trực tiếp được: XEM-THU-giao-dien-HMSG.html
// Chạy sau npm run build:  node scripts/make-preview.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = f => readFileSync(join(root, 'dist', f), 'utf8');
const demo = readFileSync(join(root, 'data', 'demo.json'));
const url = 'data:application/json;base64,' + demo.toString('base64');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
let html = dist('index.html').replace(/<!--INLINE:([\w.]+)-->[\s\S]*?<!--\/INLINE-->/g, (_, f) => {
  let src = dist(f);
  if (f === 'config.js') src = src.replace(/DEMO_DATA_URL:\s*'[^']*'/, () => "DEMO_DATA_URL: '" + url + "'");
  return f.endsWith('.css') ? '<style>' + src + '</style>' : '<script>' + safe(src) + '</script>';
});
writeFileSync(join(root, 'XEM-THU-giao-dien-HMSG.html'), html);
console.log('Đã ghi XEM-THU-giao-dien-HMSG.html (dữ liệu giả)');
