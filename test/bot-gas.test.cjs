// Chạy Bot.gs + Code.gs thật trong Node với Google Sheet giả và Telegram giả (dữ liệu giả). Chạy: npm test
// Cần build trước (npm run build) để có apps-script/BotCore.gs, Parser.gs, Ops.gs.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function makeEnv(nowIso) {
  let now = new Date(nowIso);
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(now.getTime()); } static now() { return now.getTime(); } }

  const sheets = [];
  function makeSheet(name, rows) {
    const data = rows.map((r) => r.slice());
    const width = () => data.reduce((a, r) => Math.max(a, r.length), 0);
    const chain = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : () => chain) });
    const sh = {
      data, getName: () => name, getSheetId: () => sheets.length, hideSheet() {}, setFrozenRows() {}, setColumnWidth() {},
      protect: () => chain,
      getLastRow: () => { let n = data.length; while (n && data[n - 1].every((v) => v === '' || v == null)) n--; return n; },
      getLastColumn: () => width(),
      clearContents() { data.length = 0; },
      appendRow(row) { data.splice(sh.getLastRow(), 0, row.slice()); },
      getRange(r, c, nr, nc) {
        if (typeof r === 'string') return chain;
        nr = nr || 1; nc = nc || 1;
        const grid = () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => ((data[r - 1 + i] || [])[c - 1 + j] ?? '')));
        const put = (i, j, x) => { while (data.length < r + i) data.push([]); data[r - 1 + i][c - 1 + j] = x; };
        const rng = Object.assign(Object.create(chain), {
          getValues: grid, getDisplayValues: () => grid().map((row) => row.map((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v)))),
          getValue: () => grid()[0][0], setValue(v) { put(0, 0, v); return rng; },
          setValues(v) { v.forEach((row, i) => row.forEach((x, j) => put(i, j, x))); return rng; },
          setNumberFormat: () => rng, setFontWeight: () => rng, setBackground: () => rng, setFontColor: () => rng, setDataValidation: () => rng, setNote: () => rng
        });
        return rng;
      }
    };
    sheets.push(sh);
    return sh;
  }
  makeSheet('CẤU HÌNH - Thành viên', [
    ['Tên', 'Vị trí', 'Mô tả', 'Còn làm việc', 'Bí danh'],
    ['Linh', 'Trưởng phòng', '', 'Có', ''],
    ['Tiên', 'MKT', '', 'Có', ''],
    ['Diệu', 'Thiết kế', '', 'Có', ''],
    ['Hương', 'MKT Sản', '', 'Có', '']
  ]);
  const ss = { getUrl: () => '(gia)', getSheets: () => sheets, getSheetByName: (n) => sheets.find((s) => s.getName() === n) || null, insertSheet: (n) => makeSheet(n, []) };

  const props = { TG_TOKEN: 'gia-lap', TG_BOSS: 'Linh' };
  const cache = {};
  const sent = [], updates = [];
  let triggers = [];
  const tz = (d) => new Date(d.getTime() + 7 * 3600e3); // giờ VN
  const p2 = (n) => String(n).padStart(2, '0');
  const ctx = {
    console: { log() {}, warn() {}, error: (...a) => { throw new Error(a.join(' ')); } },
    JSON, Math, Object, Array, String, Number, RegExp, Error, Proxy, parseInt, Date: FakeDate,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, newDataValidation: () => new Proxy({}, { get: () => function () { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] ?? null, getAll: (ks) => Object.fromEntries(ks.map((k) => [k, cache[k]])), put(k, v) { cache[k] = v; }, putAll(o) { Object.assign(cache, o); }, remove(k) { delete cache[k]; }, removeAll(ks) { ks.forEach((k) => delete cache[k]); } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Session: { getScriptTimeZone: () => 'Asia/Ho_Chi_Minh', getActiveUser: () => ({ getEmail: () => '' }) },
    ScriptApp: {
      getProjectTriggers: () => triggers.map((h) => ({ getHandlerFunction: () => h })),
      deleteTrigger: (t) => { triggers = triggers.filter((h) => h !== t.getHandlerFunction()); },
      newTrigger: (h) => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => triggers.push(h) }), everyHours: () => ({ create: () => triggers.push(h) }) }) })
    },
    Utilities: {
      getUuid: () => 'aaaabbbb-cccc-dddd-eeee-ffff00001111',
      formatDate(d, _tz, f) {
        const x = tz(d), Y = x.getUTCFullYear(), M = p2(x.getUTCMonth() + 1), D = p2(x.getUTCDate()), h = x.getUTCHours(), mi = p2(x.getUTCMinutes());
        return f.replace('yyyy', Y).replace('MM', M).replace('dd', D).replace('HH', p2(h)).replace('mm', mi).replace(/\bH\b/, String(h)).replace(/\bu\b/, String(x.getUTCDay() || 7));
      }
    },
    UrlFetchApp: {
      fetch(url, opt) {
        const method = url.split('/').pop(), body = JSON.parse(opt.payload);
        sent.push({ method, body });
        let result = true;
        if (method === 'getMe') result = { username: 'hmsg_test_bot' };
        if (method === 'getUpdates') result = updates.filter((u) => u.update_id >= (body.offset || 0));
        return { getContentText: () => JSON.stringify({ ok: true, result }), getResponseCode: () => 200 };
      }
    }
  };
  vm.createContext(ctx);
  for (const f of ['Parser.gs', 'Ops.gs', 'BotCore.gs', 'Code.gs', 'Bot.gs']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'apps-script', f), 'utf8'), ctx, { filename: f });

  let uid = 1, mid = 100;
  const users = { Linh: 11, Tiên: 22, Diệu: 33, Hương: 44, Lạ: 99 };
  const env = {
    ctx, ss, props, sent, run: (code) => vm.runInContext(code, ctx), triggers: () => triggers,
    setNow: (iso) => { now = new Date(iso); },
    msg(who, text, replyTo) {
      const m = { message_id: mid++, chat: { id: users[who], type: 'private' }, from: { id: users[who] }, text };
      if (replyTo) m.reply_to_message = { text: replyTo };
      updates.push({ update_id: uid++, message: m });
    },
    tap(who, data) { updates.push({ update_id: uid++, callback_query: { id: 'cq' + uid, data, from: { id: users[who], username: 'u' + users[who] }, message: { message_id: 5, chat: { id: users[who] } } } }); },
    poll() { sent.length = 0; env.run('botPoll()'); return sent.slice(); },
    toChat: (out, who) => out.filter((s) => s.method === 'sendMessage' && String(s.body.chat_id) === String(users[who])).map((s) => s.body),
    tab: (n) => ss.getSheetByName(n).data,
    state: () => env.run('loadState_()')
  };
  return env;
}

test('bot: cài đặt, kết nối, giao việc, gửi duyệt, duyệt, nhắc việc, dashboard', () => {
  const E = makeEnv('2026-12-10T02:00:00Z'); // 9:00 thứ Năm giờ VN
  const link = E.run('caiDatBot()');
  assert.equal(link, 'https://t.me/hmsg_test_bot?start=aaaabbbbcccc');
  assert.deepEqual(E.triggers().sort(), ['botNhac', 'botPoll']);
  assert.deepEqual(E.tab('Việc')[0].slice(0, 3), ['ID', 'Việc', 'Người làm']);

  // Người lạ không có link: bị từ chối; sai mã cũng vậy
  E.msg('Lạ', '/start'); E.msg('Lạ', '/start sai-ma'); E.msg('Lạ', '/giao Tiên việc gì đó');
  let out = E.poll();
  assert.equal(E.toChat(out, 'Lạ').length, 3);
  assert.ok(E.toChat(out, 'Lạ').every((m) => /link tham gia/.test(m.text)));
  assert.equal(E.tab('Việc').length, 1);

  // Kết nối bằng link: chọn tên
  for (const n of ['Linh', 'Tiên', 'Diệu', 'Hương']) { E.msg(n, '/start aaaabbbbcccc'); E.tap(n, 'reg:' + n); }
  E.poll();
  assert.deepEqual(E.tab('CẤU HÌNH - Telegram').slice(1).map((r) => r[0]), ['Linh', 'Tiên', 'Diệu', 'Hương']);
  E.msg('Lạ', '/start aaaabbbbcccc'); E.tap('Lạ', 'reg:Tiên');
  out = E.poll();
  assert.match(out.find((s) => s.method === 'sendMessage').body.text, /Mọi tên trong team đều đã có người kết nối/);
  assert.equal(E.tab('CẤU HÌNH - Telegram').length, 5);

  // Hương giao Diệu
  E.msg('Hương', '/giao Dieu thiết kế banner CLB tiền sản hạn mai');
  out = E.poll();
  const row = E.tab('Việc')[1];
  assert.equal(row[0], '1'); assert.equal(row[2], 'Diệu'); assert.equal(row[3], 'Hương'); assert.equal(row[4], 'Sản'); assert.equal(row[6], 'Chưa làm');
  const toDieu = E.toChat(out, 'Diệu')[0];
  assert.match(toDieu.text, /Hương giao việc cho bạn/);
  assert.deepEqual(toDieu.reply_markup.inline_keyboard.flat().map((b) => b.callback_data), ['s:1:doing', 's:1:review', 's:1:wait']);
  let t = E.state().months['2026-12'].find((x) => x.id === 'viec-1');
  assert.equal(t.p, 'Diệu'); assert.equal(t.by, 'Hương'); assert.equal(t.due, 11); assert.equal(t.b, 'san'); assert.equal(t.s, 'todo');

  // Diệu không tự bấm Xong được (cần duyệt); gửi duyệt → Hương nhận nút Duyệt
  E.tap('Diệu', 's:1:done'); out = E.poll();
  assert.match(out.find((s) => s.method === 'answerCallbackQuery').body.text, /cần Hương duyệt/);
  E.tap('Diệu', 's:1:review'); out = E.poll();
  assert.equal(E.tab('Việc')[1][6], 'Chờ duyệt');
  assert.deepEqual(E.toChat(out, 'Hương')[0].reply_markup.inline_keyboard.flat().map((b) => b.callback_data), ['s:1:done', 's:1:doing']);
  // Tiên (không liên quan) không duyệt được
  E.tap('Tiên', 's:1:done'); out = E.poll();
  assert.equal(E.tab('Việc')[1][6], 'Chờ duyệt');
  // Diệu trả lời tin của việc bằng link
  E.msg('Diệu', 'file đây https://example.com/banner', '📌 #1 thiết kế banner CLB tiền sản');
  out = E.poll();
  assert.equal(E.tab('Việc')[1][7], 'https://example.com/banner');
  assert.match(E.toChat(out, 'Hương')[0].text, /gửi link kết quả/);
  // Hương duyệt → xong, Diệu được báo, dashboard có lịch sử
  E.tap('Hương', 's:1:done'); out = E.poll();
  assert.equal(E.tab('Việc')[1][6], 'Xong');
  assert.match(E.toChat(out, 'Diệu')[0].text, /Hương đã duyệt/);
  t = E.state().months['2026-12'].find((x) => x.id === 'viec-1');
  assert.equal(t.s, 'done'); assert.equal(t.link, 'https://example.com/banner');
  assert.deepEqual(t.hist.map((h) => h.to), ['review', 'done']);

  // Lỗi cú pháp + giao cho người chưa có trong team
  E.msg('Linh', '/giao Nam viết bài'); out = E.poll();
  assert.match(E.toChat(out, 'Linh')[0].text, /Chưa có tên người làm/);

  // Linh giao Tiên một việc đã trễ; Hương thêm tay một việc giao miệng trên Sheet
  E.msg('Linh', '/giao Tiên | viết bài tai mũi họng | 9/12'); E.poll();
  E.ss.getSheetByName('Việc').appendRow(['', 'In standee hội nghị', 'Diệu', 'Hương', '', '2026-12-10', '', '', '', '', '', '']);

  // 7:05 sáng thứ Sáu: nhận việc thêm tay + nhắc sáng
  E.setNow('2026-12-11T00:05:00Z');
  E.sent.length = 0; E.run('botNhac()');
  const rows = E.tab('Việc');
  assert.equal(rows[3][0], '3'); assert.equal(rows[3][9], 'Tay'); assert.equal(rows[3][6], 'Chưa làm');
  const morningTien = E.toChat(E.sent, 'Tiên').map((m) => m.text).join('\n');
  assert.match(morningTien, /Trễ hạn:\n• #2 viết bài tai mũi họng/);
  const dieu = E.toChat(E.sent, 'Diệu').map((m) => m.text).join('\n');
  assert.match(dieu, /Việc mới từ Hương \(ghi trên Sheet\)/);
  assert.match(dieu, /Trễ hạn:\n• #3 In standee/);
  const linh = E.toChat(E.sent, 'Linh').map((m) => m.text);
  assert.equal(linh.length, 1); // chỉ 1 tin tóm tắt cả team, không gửi thêm tin "việc đã giao"
  assert.match(linh[0], /Tình hình team sáng 11\/12[\s\S]*Trễ hạn \(2\):\n• #2 .* — Tiên\n• #3 .* — Diệu/);
  // Hương (người giao, không phải trưởng phòng) vẫn nhận tin việc mình giao đang trễ
  assert.match(E.toChat(E.sent, 'Hương').map((m) => m.text).join('\n'), /Đang trễ:\n• #3 .* — Diệu/);
  assert.ok(E.state().months['2026-12'].some((x) => x.id === 'viec-3' && x.by === 'Hương'));
  // chạy lại trong giờ: không gửi trùng
  E.setNow('2026-12-11T01:05:00Z'); E.sent.length = 0; E.run('botNhac()');
  assert.equal(E.toChat(E.sent, 'Tiên').length, 0);
  // 15:10 thứ Sáu: nhắc chiều (không có việc hạn hôm nay chưa xong) + tổng kết tuần cho Linh
  E.setNow('2026-12-11T08:10:00Z'); E.sent.length = 0; E.run('botNhac()');
  assert.match(E.toChat(E.sent, 'Linh').map((m) => m.text).join('\n'), /Tổng kết tuần[\s\S]*Diệu: xong 1 · đang mở 1 · 🔴 trễ 1/);
  // ngoài giờ: im lặng
  E.setNow('2026-12-11T10:00:00Z'); E.sent.length = 0; E.run('botNhac()');
  assert.equal(E.sent.length, 0);
  // Chủ nhật: im lặng
  E.setNow('2026-12-13T01:00:00Z'); E.sent.length = 0; E.run('botNhac()');
  assert.equal(E.sent.length, 0);

  // Dashboard đổi trạng thái → ghi lại tab Việc + báo người làm
  const cur = E.state().months['2026-12'].find((x) => x.id === 'viec-2');
  const upd = Object.assign({}, cur, { s: 'doing' });
  E.sent.length = 0;
  E.run('apiApply_(' + JSON.stringify({ ops: [{ op: 'upsert', m: '2026-12', task: upd, base: cur.rev }] }) + ')');
  assert.equal(E.tab('Việc')[2][6], 'Đang làm');
  assert.match(E.toChat(E.sent, 'Tiên')[0].text, /cập nhật trên dashboard/);

  // Đồng bộ dashboard từ Sheet: tab Việc là nguồn trạng thái, không nhân đôi việc
  E.ss.getSheetByName('Việc').getRange(2, 7).setValue('Delay');
  const sync = E.run('apiSync_()');
  const viec = sync.state.months['2026-12'].filter((x) => /^viec-/.test(x.id));
  assert.equal(viec.length, 3);
  assert.equal(viec.find((x) => x.id === 'viec-1').s, 'wait');
});

test('tự đồng bộ dashboard mỗi giờ: chỉ trong giờ làm', () => {
  const E = makeEnv('2026-12-12T03:00:00Z'); // 10:00 thứ Bảy
  E.run('batDongBoTuDong()');
  assert.deepEqual(E.triggers(), ['dongBoTuDong']);
  E.run('batDongBoTuDong()'); // chạy lại không tạo trùng
  assert.deepEqual(E.triggers(), ['dongBoTuDong']);
  const v0 = E.state().ver;
  E.run('dongBoTuDong()');
  assert.ok(E.state().ver > v0);
  E.setNow('2026-12-13T03:00:00Z'); // Chủ nhật
  const v1 = E.state().ver;
  E.run('dongBoTuDong()');
  assert.equal(E.state().ver, v1);
  E.setNow('2026-12-12T11:00:00Z'); // 18:00 thứ Bảy
  E.run('dongBoTuDong()');
  assert.equal(E.state().ver, v1);
});

test('NGUON mặc định "tele": dashboard chỉ tính việc ở tab Việc, bỏ việc cũ từ tab Content', () => {
  const E = makeEnv('2026-12-10T02:00:00Z');
  E.run('caiDatBot()');
  E.ss.getSheetByName('Việc').appendRow(['', 'Viết bài dinh dưỡng mùa đông', 'Tiên', 'Linh', '', '2026-12-18', '', '', '', '', '2026-12-10', '']);
  // trạng thái dashboard cũ có việc lấy từ tab Content + một việc thêm tay trên dashboard
  E.run(`saveState_({ ver: 1, kpi: {}, months: { '2026-12': [
    MktOps.normTask({ id: 'c1', p: 'Tiên', t: 'Bài cũ từ Content', d: [3], src: 'Tab Content 1226 · dòng 9' }),
    MktOps.normTask({ id: 'm1', p: 'Linh', t: 'Việc thêm trên dashboard', d: [4], src: 'Thêm tay' })
  ] } })`);
  const r = E.run('apiSync_()');
  const ids = r.state.months['2026-12'].map((t) => t.id).sort();
  assert.deepEqual(ids, ['m1', 'viec-r2']);
  assert.equal(r.report.removed, 1);
  assert.deepEqual(E.run('Object.keys(monthTabs_())'), []);
  E.props.NGUON = 'tat-ca';
  assert.equal(E.run('onlyTele_()'), false);
});

test('dòng thêm tay: đồng bộ trước khi bot điền ID không làm trùng việc trên dashboard', () => {
  const E = makeEnv('2026-12-10T15:00:00Z'); // 22:00 tối
  E.run('caiDatBot()');
  E.ss.getSheetByName('Việc').appendRow(['', '[TEST] Nhắc hạn hôm nay', 'Tiên', 'Tiên', '', '2026-12-11', 'Chưa làm', '', '', '', '', '']);
  E.ss.getSheetByName('Việc').appendRow(['', '[TEST] Nhắc trễ hạn', 'Tiên', 'Tiên', '', '2026-12-09', 'Đang làm', '', '', '', '', '']);
  let ids = E.run('apiSync_()').state.months['2026-12'].map((t) => t.id).sort().join(',');
  assert.equal(ids, 'viec-r2,viec-r3');
  E.setNow('2026-12-11T00:10:00Z'); // 7:10 sáng: bot điền ID 1, 2
  E.run('botNhac()');
  ids = E.state().months['2026-12'].map((t) => t.id).sort().join(',');
  assert.equal(ids, 'viec-1,viec-2');
  ids = E.run('apiSync_()').state.months['2026-12'].map((t) => t.id).sort().join(',');
  assert.equal(ids, 'viec-1,viec-2');
  // trường hợp ngược: state còn tên tạm, đồng bộ (không qua bot) cũng đổi sang ID thật
  E.run(`(function(){ var s = loadState_(); s.months['2026-12'].forEach(function (t) { if (t.id === 'viec-1') t.id = 'viec-r2'; }); saveState_(s); })()`);
  ids = E.run('apiSync_()').state.months['2026-12'].map((t) => t.id).sort().join(',');
  assert.equal(ids, 'viec-1,viec-2');
});
