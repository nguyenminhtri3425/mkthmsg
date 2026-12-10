// Chạy apps-script/Code.gs trong Node với Google Sheet giả lập từ file lưới JSON (không gọi Google).
// Dùng để kiểm thử Code.gs và tạo data/snapshot.json (dữ liệu thật → file này bị gitignore).
//   node scripts/gas-local.mjs <grids.json> [config.json] [--out data/snapshot.json]
// grids.json: { "Tên tab": [[ô, ô, …], …] } — ô ngày ghi dạng yyyy-mm-dd.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const out = outIdx >= 0 ? args.splice(outIdx, 2)[1] : null;
if (!args[0]) { console.error('Cách dùng: node scripts/gas-local.mjs <grids.json> [config.json] [--out data/snapshot.json]'); process.exit(1); }
const tabs = {};
for (const f of args) Object.assign(tabs, JSON.parse(readFileSync(f, 'utf8')));

function makeSheet(name, rows) {
  let data = rows.map(r => r.map(v => v == null ? '' : v));
  const width = () => data.reduce((a, r) => Math.max(a, r.length), 0);
  const sh = {
    getName: () => name, getSheetId: () => 1, hideSheet() {}, protect: () => ({ setDescription: () => ({ setWarningOnly() {} }) }),
    getLastRow: () => data.length, getLastColumn: () => width(),
    clearContents() { data = []; },
    getRange(r, c, nr, nc) {
      const grid = () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => ((data[r - 1 + i] || [])[c - 1 + j] ?? '')));
      const rng = {
        getValues: grid, getDisplayValues: () => grid().map(row => row.map(String)),
        setNumberFormat: () => rng,
        setValues(v) { v.forEach((row, i) => { data[r - 1 + i] = data[r - 1 + i] || []; row.forEach((x, j) => { data[r - 1 + i][c - 1 + j] = x; }); }); return rng; }
      };
      return rng;
    }
  };
  return sh;
}
const sheets = Object.entries(tabs).map(([n, rows]) => makeSheet(n, rows));
const ss = {
  getSheets: () => sheets, getUrl: () => '(local)',
  getSheetByName: n => sheets.find(s => s.getName() === n) || null,
  insertSheet(n) { const s = makeSheet(n, []); sheets.push(s); return s; }
};
const store = {};
const ctx = {
  console, JSON, Math, Date, Object, Array, String, Number, RegExp, Error,
  SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
  CacheService: { getScriptCache: () => ({ get: k => store[k] ?? null, getAll: ks => Object.fromEntries(ks.map(k => [k, store[k]])), put(k, v) { store[k] = v; }, putAll(o) { Object.assign(store, o); }, remove(k) { delete store[k]; } }) },
  Session: { getScriptTimeZone: () => 'Asia/Ho_Chi_Minh', getActiveUser: () => ({ getEmail: () => '' }) },
  Utilities: { formatDate: d => d.toISOString().slice(0, 10) }
};
vm.createContext(ctx);
for (const f of ['Parser.gs', 'Ops.gs', 'BotCore.gs', 'Code.gs']) vm.runInContext(readFileSync(join(root, 'apps-script', f), 'utf8'), ctx, { filename: f });

vm.runInContext('debugParseAll()', ctx);
const all = vm.runInContext('apiGetAll_()', ctx);
const months = all.state.months;
for (const k of Object.keys(months).sort()) {
  const ts = months[k], by = {};
  ts.forEach(t => { by[t.p] = (by[t.p] || 0) + 1; });
  console.log(k, ts.length, 'việc ·', Object.entries(by).sort((a, b) => b[1] - a[1]).map(([p, n]) => p + ' ' + n).join(', '));
}
if (out) {
  all.meta = Object.assign({}, all.meta, { source: 'Snapshot dữ liệu thật (chỉ xem nội bộ)' });
  mkdirSync(dirname(join(root, out)), { recursive: true });
  writeFileSync(join(root, out), JSON.stringify(all));
  console.log('Đã ghi', out);
}
