// Build: tạo bản web tĩnh (dist/) và file cho Google Apps Script (apps-script/).
// Chạy: node scripts/build.mjs
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compat } from './css-compat.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => join(root, 'src', f);
const read = (p) => readFileSync(p, 'utf8');
const HEADER = '// TỰ SINH từ src/ bởi scripts/build.mjs — đừng sửa trực tiếp file này.\n';

// 1) Bản web tĩnh cho GitHub Pages
const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'data'), { recursive: true });
for (const f of ['index.html', 'app.js', 'ops.js', 'config.js']) copyFileSync(src(f), join(dist, f));
writeFileSync(join(dist, 'styles.css'), compat(read(src('styles.css'))));
copyFileSync(join(root, 'data', 'demo.json'), join(dist, 'data', 'demo.json'));
writeFileSync(join(dist, '.nojekyll'), '');

// 2) Apps Script: một file HTML tự chứa + parser + logic dữ liệu dùng chung
let html = read(src('index.html'));
html = html.replace(/<!--INLINE:([\w.]+)-->[\s\S]*?<!--\/INLINE-->/g, (_, file) => {
  const body = read(src(file));
  if (file.endsWith('.css')) return `<style>\n${compat(body)}\n</style>`;
  if (body.includes('</script')) throw new Error(`${file} chứa "</script" — không thể inline`);
  return `<script>\n${body}\n</script>`;
});
writeFileSync(join(root, 'apps-script', 'Index.html'), html);
writeFileSync(join(root, 'apps-script', 'Parser.gs'), HEADER + read(src('parser.js')));
writeFileSync(join(root, 'apps-script', 'Ops.gs'), HEADER + read(src('ops.js')));
writeFileSync(join(root, 'apps-script', 'BotCore.gs'), HEADER + read(src('bot.js')));

// 3) Bản xem thử với dữ liệu thật (chỉ khi có data/snapshot.json — file này không đưa lên git)
if (existsSync(join(root, 'data', 'snapshot.json'))) {
  copyFileSync(join(root, 'data', 'snapshot.json'), join(dist, 'data', 'snapshot.json'));
}
console.log('Đã build: dist/ và apps-script/{Index.html, Parser.gs, Ops.gs, BotCore.gs}');
