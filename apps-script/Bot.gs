/**
 * HMSG · Bot Telegram nhắc việc. Chạy chung dự án Apps Script với dashboard (Code.gs).
 * © 2026 Phòng Marketing HMSG.
 *
 * Bot dùng cách "hỏi tin mới mỗi phút" (getUpdates, trigger 1 phút), không cần mở web app cho người lạ,
 * nên dashboard vẫn giữ chế độ chạy dưới tài khoản người mở. Bấm nút trên Tele có thể chờ tối đa ~1 phút.
 *
 * - Tab "Việc": bot ghi việc giao trên Tele; team thêm tay việc giao miệng (ID để trống, bot tự điền).
 * - Tab "CẤU HÌNH - Telegram": ai đã kết nối bot (Tên ↔ Telegram ID). Bot tự ghi khi mọi người bấm link tham gia.
 * - Nhắc việc chỉ trong giờ làm (TG_HOURS, mặc định 7-16) và ngày làm (TG_DAYS, mặc định 1-6 = T2–T7).
 *
 * Script Properties:
 *   TG_TOKEN   Bắt buộc. Token từ @BotFather. Chỉ dán ở đây, không dán vào code, chat hay Sheet.
 *   TG_BOSS    Tên trưởng phòng (mặc định "Linh"): duyệt được mọi việc, nhận tổng kết tuần.
 *   TG_TOMTAT  "khong" để tắt tin tóm tắt cả team mỗi sáng gửi trưởng phòng (mặc định bật).
 *   TG_DAYS    Ngày gửi nhắc, 0 = CN … 6 = T7. Mặc định "1-6" (T2–T7); "1-5" = bỏ thứ Bảy.
 *   TG_HOURS   Khung giờ nhắc, ví dụ "7-16".
 *   TG_STALE   Số ngày không cập nhật thì hỏi lại (mặc định 2).
 *   TG_JOIN, TG_OFFSET, TG_SENT_*  Bot tự quản lý, không cần sửa.
 *
 * Cài đặt: chạy hàm caiDatBot() một lần (xem HUONG-DAN-CAI-DAT.md, mục Bot Telegram).
 */

var TASK_SHEET = 'Việc';
var TG_SHEET = 'CẤU HÌNH - Telegram';
var TZ_ = 'Asia/Ho_Chi_Minh';

/* ------------------------------------------------------------ Cài đặt */

/** Chạy tay một lần: kiểm tra token, tạo tab, bật lịch chạy, in link tham gia cho team. */
function caiDatBot() {
  var me = tg_('getMe', {});
  if (!me.ok) throw new Error('Token sai hoặc chưa dán TG_TOKEN vào Script Properties: ' + (me.description || ''));
  tg_('deleteWebhook', {});
  taskSheet_(); linkSheet_();
  if (!cfg_('TG_JOIN', '')) props_().setProperty('TG_JOIN', Utilities.getUuid().replace(/-/g, '').slice(0, 12));
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['botPoll', 'botNhac'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('botPoll').timeBased().everyMinutes(1).create();
  ScriptApp.newTrigger('botNhac').timeBased().everyHours(1).create();
  tg_('setMyCommands', { commands: [
    { command: 'giao', description: 'Giao việc: /giao Tên nội dung hạn 15/12' },
    { command: 'viec', description: 'Việc của tôi đang mở' },
    { command: 'dagiao', description: 'Việc tôi đã giao (duyệt, theo dõi)' },
    { command: 'help', description: 'Cách dùng bot' }
  ] });
  var link = 'https://t.me/' + me.result.username + '?start=' + cfg_('TG_JOIN', '');
  console.log('Bot @' + me.result.username + ' đã sẵn sàng.\nGửi link này vào nhóm team (chỉ trong nội bộ), mỗi người bấm một lần để kết nối:\n' + link);
  return link;
}

/** Tắt bot (xóa lịch chạy). Dữ liệu trên Sheet giữ nguyên. */
function tatBot() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['botPoll', 'botNhac'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  console.log('Đã tắt bot.');
}

/** Đổi link tham gia (khi lỡ gửi link ra ngoài). Người đã kết nối không bị ảnh hưởng. */
function doiLinkThamGia() {
  props_().deleteProperty('TG_JOIN');
  return caiDatBot();
}

/* ------------------------------------------------------ Telegram API */

function tg_(method, payload) {
  var token = cfg_('TG_TOKEN', '');
  if (!token) throw new Error('Chưa có TG_TOKEN trong Script Properties');
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(payload || {}), muteHttpExceptions: true
  });
  try { return JSON.parse(res.getContentText()); } catch (e) { return { ok: false, description: 'HTTP ' + res.getResponseCode() }; }
}
function kb_(rows) {
  return rows && rows.length ? { inline_keyboard: rows.map(function (r) { return r.map(function (b) { return { text: b.text, callback_data: b.data }; }); }) } : undefined;
}
function send_(chatId, text, rows) {
  var p = { chat_id: chatId, text: text, disable_web_page_preview: true };
  var m = kb_(rows); if (m) p.reply_markup = m;
  return tg_('sendMessage', p);
}
function sendTo_(name, text, rows) {
  var id = chatOf_(name);
  if (!id) return false;
  send_(id, text, rows);
  return true;
}

/* ------------------------------------------------------- Đọc / ghi tab */

function taskSheet_() {
  var ss = ss_(), sh = ss.getSheetByName(TASK_SHEET);
  if (!sh) {
    sh = ss.insertSheet(TASK_SHEET);
    sh.getRange(1, 1, 1, MktBot.COLS.length).setValues([MktBot.COLS]).setFontWeight('bold').setBackground('#0b5394').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange('F2:F').setNumberFormat('dd/MM/yyyy');
    sh.getRange('K2:L').setNumberFormat('@');
    var st = SpreadsheetApp.newDataValidation().requireValueInList(['Chưa làm', 'Đang làm', 'Chờ duyệt', 'Delay', 'Xong', 'Hủy'], true).setAllowInvalid(true).build();
    sh.getRange('G2:G').setDataValidation(st);
    sh.setColumnWidth(2, 320);
    sh.getRange('A1').setNote('Việc giao miệng: thêm một dòng, để trống ID. Bot sẽ tự điền ID và nhắc người làm.\nCột Hạn: ngày (vd 15/12/2026). Cột Trạng thái: chọn trong danh sách.');
  }
  return sh;
}
function linkSheet_() {
  var ss = ss_(), sh = ss.getSheetByName(TG_SHEET);
  if (!sh) {
    sh = ss.insertSheet(TG_SHEET);
    sh.getRange(1, 1, 1, 4).setValues([['Tên', 'Telegram ID', 'Username', 'Kết nối lúc']]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('B2:B').setNumberFormat('@');
    sh.getRange('A1').setNote('Bot tự ghi khi mọi người bấm link tham gia. Xóa một dòng = người đó phải kết nối lại.');
  }
  return sh;
}

function nowIso_() { return Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd HH:mm'); }
function today_() { return Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd'); }

/** Mọi việc trên tab "Việc" → [{row, id, title, doer, by, due, s, ...}] */
function items_() {
  var sh = taskSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  var w = MktBot.COLS.length, vals = sh.getRange(2, 1, last - 1, w).getValues();
  var out = [];
  vals.forEach(function (row, i) {
    row = row.map(function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ_, 'yyyy-MM-dd') : v; });
    var it = MktBot.rowToItem(row, i + 2);
    if (it) out.push(it);
  });
  return out;
}
function item_(id) { return items_().filter(function (it) { return it.id === String(id); })[0] || null; }

function setCells_(row, map) {
  var sh = taskSheet_();
  Object.keys(map).forEach(function (col) { sh.getRange(row, MktBot.C[col] + 1).setValue(map[col]); });
  sh.getRange(row, MktBot.C['Cập nhật lúc'] + 1).setValue(nowIso_());
}

function dueCell_(iso) { if (!iso) return ''; var p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }

function nextId_() {
  var sh = taskSheet_(), last = sh.getLastRow(), max = 0;
  if (last >= 2) sh.getRange(2, 1, last - 1, 1).getValues().forEach(function (r) { var n = parseInt(r[0], 10); if (n > max) max = n; });
  return String(max + 1);
}

/** Thêm việc mới, trả về item. */
function addTask_(title, doer, by, due, src) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = taskSheet_(), id = nextId_(), khoa = '';
    try { var b = MktOps.detectBrand(title); var br = MktOps.BRANDS.filter(function (x) { return x.id === b; })[0]; if (br && b !== 'chung') khoa = br.name; } catch (e) { /* bỏ qua */ }
    var row = [id, title, doer, by, khoa, dueCell_(due), MktBot.ST.todo, '', '', src || 'Tele', nowIso_(), nowIso_()];
    sh.appendRow(row);
    var it = item_(id);
    pushDashboard_([it], by);
    return it;
  } finally { lock.releaseLock(); }
}

/* --------------------------------------------- Người ↔ Telegram ID */

function people_() {
  try { return (extras_().config.people || []).filter(function (p) { return p.active; }); } catch (e) { return []; }
}
function links_() {
  var sh = linkSheet_(), last = sh.getLastRow(), out = {};
  if (last < 2) return out;
  sh.getRange(2, 1, last - 1, 2).getDisplayValues().forEach(function (r, i) { if (r[0] && r[1]) out[String(r[1]).trim()] = { name: String(r[0]).trim(), row: i + 2 }; });
  return out;
}
function nameOf_(tgId) { var l = links_()[String(tgId)]; return l ? l.name : null; }
function chatOf_(name) {
  var l = links_();
  for (var k in l) if (l[k].name === name) return k;
  return null;
}
function boss_() { return cfg_('TG_BOSS', 'Linh'); }

/* ------------------------------------------------------- Nhận tin nhắn */

/** Trigger mỗi phút: lấy tin mới từ Telegram và xử lý. */
function botPoll() {
  var cache = CacheService.getScriptCache();
  if (cache.get('tg_polling')) return; // lần chạy trước chưa xong
  cache.put('tg_polling', '1', 55);
  try {
    var offset = +cfg_('TG_OFFSET', 0);
    var res = tg_('getUpdates', { offset: offset, timeout: 0, allowed_updates: ['message', 'callback_query'] });
    if (!res.ok) { console.warn('getUpdates: ' + res.description); return; }
    res.result.forEach(function (u) {
      props_().setProperty('TG_OFFSET', String(u.update_id + 1)); // ghi trước: lỗi cũng không xử lý lặp
      try {
        if (u.callback_query) onButton_(u.callback_query);
        else if (u.message) onMessage_(u.message);
      } catch (e) { console.error('update ' + u.update_id + ': ' + (e.stack || e)); }
    });
  } finally { cache.remove('tg_polling'); }
}

var HELP_ = [
  'Cách dùng bot nhắc việc:',
  '',
  '• Giao việc: /giao Tên nội dung hạn 15/12',
  '  vd: /giao Diệu thiết kế banner CLB tiền sản hạn mai',
  '  Giao nhiều người: /giao Tiên, Diệu …   Hạn: 15/12, hôm nay, mai, t6',
  '• /viec — việc của bạn, bấm nút để cập nhật trạng thái',
  '• /dagiao — việc bạn đã giao, để duyệt / theo dõi',
  '• Gửi link kết quả hoặc ghi chú: trả lời (reply) vào tin nhắn của việc đó.',
  '',
  'Việc giao miệng: thêm dòng vào tab "Việc" trên Google Sheet, bot sẽ nhắc như việc giao ở đây.'
].join('\n');

function onMessage_(msg) {
  if (!msg.chat || msg.chat.type !== 'private') return; // chỉ làm việc trong tin nhắn riêng
  var chat = msg.chat.id, text = String(msg.text || '').trim(), me = nameOf_(msg.from.id);
  var cmd = (/^\/(\w+)/.exec(text) || [])[1];
  cmd = cmd ? cmd.toLowerCase() : '';

  if (cmd === 'start') {
    if (me) return send_(chat, 'Bạn đã kết nối với tên ' + me + '.\n\n' + HELP_);
    var code = text.split(/\s+/)[1] || '';
    if (!code || code !== cfg_('TG_JOIN', '')) return send_(chat, 'Bot nội bộ Phòng Marketing. Hãy mở link tham gia được gửi trong nhóm team.');
    var taken = {}; var l = links_(); Object.keys(l).forEach(function (k) { taken[l[k].name] = 1; });
    var free = people_().filter(function (p) { return !taken[p.name]; });
    if (!free.length) return send_(chat, 'Mọi tên trong team đều đã có người kết nối. Nhờ Trí kiểm tra tab "' + TG_SHEET + '".');
    var rows = []; free.forEach(function (p, i) { if (i % 3 === 0) rows.push([]); rows[rows.length - 1].push({ text: p.name, data: 'reg:' + p.name }); });
    return send_(chat, 'Chào bạn! Bạn là ai trong team?', rows);
  }
  if (!me) return send_(chat, 'Bạn chưa kết nối bot. Hãy mở link tham gia được gửi trong nhóm team.');

  var reply = msg.reply_to_message && String(msg.reply_to_message.text || '');
  if (!cmd && reply && /#(\d+)/.test(reply)) return onReplyToTask_(chat, me, (/#(\d+)/.exec(reply))[1], text);

  if (cmd === 'giao') {
    var a = MktBot.parseAssign(text, people_(), today_());
    if (a.err) return send_(chat, a.err);
    a.who.forEach(function (doer) {
      var it = addTask_(a.title, doer, me, a.due, 'Tele');
      if (doer === me) return send_(chat, '✅ Đã ghi việc của bạn:\n' + MktBot.card(it), MktBot.buttons(it, 'doer'));
      var ok = sendTo_(doer, '🆕 ' + me + ' giao việc cho bạn:\n' + MktBot.card(it), MktBot.buttons(it, 'doer'));
      send_(chat, '✅ Đã giao:\n' + MktBot.card(it) + (ok ? '' : '\n\n⚠️ ' + doer + ' chưa kết nối bot nên chưa nhận được tin. Việc vẫn có trên Sheet và dashboard.'), MktBot.buttons(it, 'by'));
    });
    return;
  }
  if (cmd === 'viec') {
    var mine = items_().filter(function (it) { return it.doer === me && MktBot.OPEN[it.s]; }).sort(byDue_);
    if (!mine.length) return send_(chat, 'Bạn không có việc nào đang mở 🎉');
    if (mine.length > 15) send_(chat, 'Bạn có ' + mine.length + ' việc đang mở, hiện 15 việc gần hạn nhất.');
    mine.slice(0, 15).forEach(function (it) { send_(chat, MktBot.card(it), MktBot.buttons(it, 'doer')); });
    return;
  }
  if (cmd === 'dagiao') {
    var given = items_().filter(function (it) { return (it.by === me || (me === boss_() && it.s === 'review')) && it.doer !== me && MktBot.OPEN[it.s]; }).sort(byDue_);
    if (!given.length) return send_(chat, 'Không có việc bạn giao đang mở.');
    given.slice(0, 15).forEach(function (it) { send_(chat, MktBot.card(it), MktBot.buttons(it, 'by')); });
    return;
  }
  return send_(chat, HELP_);
}

function byDue_(a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0; }

/** Trả lời vào tin của một việc: có link → lưu link kết quả, không thì thêm ghi chú. */
function onReplyToTask_(chat, me, id, text) {
  var it = item_(id);
  if (!it) return send_(chat, 'Không tìm thấy việc #' + id + '.');
  if (me !== it.doer && me !== it.by && me !== boss_()) return send_(chat, 'Bạn không phụ trách việc #' + id + '.');
  var url = (/(https?:\/\/\S+)/.exec(text) || [])[1];
  if (url) setCells_(it.row, { 'Link kết quả': url });
  else setCells_(it.row, { 'Ghi chú': (it.note ? it.note + '\n' : '') + me + ': ' + text });
  it = item_(id);
  pushDashboard_([it], me);
  send_(chat, (url ? '🔗 Đã lưu link cho' : '📝 Đã thêm ghi chú cho') + ' #' + id + '.');
  var other = me === it.doer ? it.by : it.doer;
  if (other && other !== me) sendTo_(other, (url ? '🔗 ' + me + ' gửi link kết quả:\n' : '📝 ' + me + ' ghi chú:\n') + MktBot.card(it), MktBot.buttons(it, other === it.doer ? 'doer' : 'by'));
}

/* ------------------------------------------------------------ Bấm nút */

function onButton_(cq) {
  var data = String(cq.data || ''), me = nameOf_(cq.from.id), msg = cq.message;
  var answer = function (t) { tg_('answerCallbackQuery', { callback_query_id: cq.id, text: t || '' }); };

  if (data.indexOf('reg:') === 0) {
    if (me) { answer('Bạn đã kết nối là ' + me); return; }
    var name = data.slice(4);
    if (!people_().some(function (p) { return p.name === name; })) { answer('Tên không có trong team'); return; }
    if (chatOf_(name)) { answer(name + ' đã có người kết nối'); return; }
    linkSheet_().appendRow([name, String(cq.from.id), cq.from.username ? '@' + cq.from.username : '', nowIso_()]);
    answer('Đã kết nối');
    tg_('editMessageText', { chat_id: msg.chat.id, message_id: msg.message_id, text: '✅ Đã kết nối với tên ' + name + '.\n\n' + HELP_ });
    return;
  }
  if (!me) { answer('Bạn chưa kết nối bot'); return; }

  var m = /^s:(\d+):(\w+)$/.exec(data);
  if (!m) { answer(); return; }
  var it = item_(m[1]), st = m[2];
  if (!it) { answer('Không tìm thấy việc #' + m[1]); return; }
  if (!MktBot.canSet(it, me, st, boss_())) { answer(st === 'done' ? 'Việc này cần ' + it.by + ' duyệt: bấm "Gửi duyệt"' : 'Bạn không đổi được trạng thái việc này'); return; }
  var from = it.s;
  if (from !== st) {
    setCells_(it.row, { 'Trạng thái': MktBot.ST[st] });
    it = item_(it.id);
    pushDashboard_([it], me, from);
  }
  answer('Đã cập nhật: ' + MktBot.ST[st]);
  var role = me === it.doer ? 'doer' : 'by';
  tg_('editMessageText', { chat_id: msg.chat.id, message_id: msg.message_id, text: MktBot.card(it), reply_markup: kb_(MktBot.buttons(it, role)) });
  if (from === st) return;

  // Báo người liên quan
  if (me === it.doer && it.by && it.by !== me) {
    if (st === 'review') sendTo_(it.by, '📤 ' + me + ' gửi duyệt:\n' + MktBot.card(it) + '\n\nBấm Duyệt hoặc Trả lại (trả lời tin này để góp ý).', MktBot.buttons(it, 'by'));
    else if (st === 'wait') sendTo_(it.by, '⏸ ' + me + ' báo delay:\n' + MktBot.card(it));
  } else if (me !== it.doer) {
    var what = st === 'done' ? '✅ ' + me + ' đã duyệt, việc xong!' : from === 'review' && st === 'doing' ? '↩️ ' + me + ' trả lại, cần sửa thêm (xem ghi chú):' : '🔄 ' + me + ' đổi trạng thái:';
    sendTo_(it.doer, what + '\n' + MktBot.card(it), MktBot.buttons(it, 'doer'));
  }
}

/* --------------------------------------------------- Đẩy lên dashboard */

/** Ghi việc vào trạng thái dashboard (tab ẩn _dashboard_state), giữ bình luận / lịch sử đã có. */
function pushDashboard_(items, by, from) {
  if (!items || !items.length) return;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    applyConfig_();
    var state = loadState_(), today = today_();
    if (!Object.keys(state.months).length) state = initState_(); // dashboard chưa đọc Sheet lần nào: đọc trước rồi mới ghi việc từ bot
    items.forEach(function (it) {
      if (!it) return;
      var x = MktBot.itemToTask(it, today), t = MktOps.normTask(x.task);
      var tmp = 'viec-r' + it.row; // tên tạm khi dòng thêm tay chưa có ID (đồng bộ trước khi bot điền ID)
      var same = function (o) { return o.id === t.id || o.id === tmp; };
      // việc đổi hạn sang tháng khác: bỏ bản cũ
      Object.keys(state.months).forEach(function (k) { if (k !== x.m) state.months[k] = state.months[k].filter(function (o) { return !same(o); }); });
      var list = state.months[x.m] = state.months[x.m] || [];
      var cur = null; for (var i = 0; i < list.length; i++) if (same(list[i])) { cur = list[i]; break; }
      if (cur) list.splice(i + 1).forEach(function (o) { if (!same(o)) list.push(o); }); // bỏ bản trùng còn lại
      if (cur) {
        t.cm = cur.cm || []; t.hist = cur.hist || []; t.pr = cur.pr || t.pr; t.rev = (cur.rev || 0) + 1;
        if (cur.s !== t.s) { t.hist = t.hist.concat([{ at: new Date().toISOString(), f: from || cur.s, to: t.s, by: by || 'Tele' }]).slice(-30); }
        if (t.s === 'done') t.dn = cur.dn || today; else delete t.dn;
        list[i] = t;
      } else { t.rev = 1; if (t.s === 'done') t.dn = today; list.push(t); }
    });
    state.ver = (state.ver || 0) + 1;
    saveState_(state);
  } finally { lock.releaseLock(); }
}

/** Dashboard đổi trạng thái một việc của tab "Việc" → ghi lại vào tab (gọi từ apiApply_). */
function syncTaskTabFromDashboard_(ops, by) {
  var sh = null, items = null;
  ops.forEach(function (op) {
    if (op.op !== 'upsert' || !op.task || String(op.task.id).indexOf('viec-') !== 0) return;
    items = items || items_();
    var id = String(op.task.id).slice(5), it = items.filter(function (x) { return x.id === id || ('r' + x.row) === id; })[0];
    if (!it || it.s === op.task.s || !MktBot.ST[op.task.s]) return;
    sh = sh || taskSheet_();
    setCells_(it.row, { 'Trạng thái': MktBot.ST[op.task.s] });
    var who = by || 'Dashboard';
    it.s = op.task.s;
    try { sendTo_(it.doer, '🔄 ' + who + ' cập nhật trên dashboard:\n' + MktBot.card(it), MktBot.buttons(it, 'doer')); } catch (e) { console.warn('tele: ' + e); }
  });
}

/* ------------------------------------------------------------ Nhắc việc */

function inRange_(v, spec) {
  return String(spec).split(',').some(function (part) {
    var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);
    return m && v >= +m[1] && v <= +(m[2] || m[1]);
  });
}
function onceToday_(kind) {
  var k = 'TG_SENT_' + kind, t = today_();
  if (cfg_(k, '') === t) return false;
  props_().setProperty(k, t);
  return true;
}

/** Trigger mỗi giờ: nhận việc thêm tay, nhắc sáng / chiều, tổng kết tuần. */
function botNhac() {
  var now = new Date(), h = +Utilities.formatDate(now, TZ_, 'H'), dow = +Utilities.formatDate(now, TZ_, 'u') % 7; // u: 1=T2 … 7=CN
  if (!inRange_(dow, cfg_('TG_DAYS', '1-6'))) return;
  var hours = cfg_('TG_HOURS', '7-16').split('-').map(Number);
  if (h < hours[0] || h >= hours[1]) return;

  takeManualRows_();
  var items = items_(), today = today_();

  if (h >= hours[0] && onceToday_('sang')) {
    pushDashboard_(items, 'Tele'); // đồng bộ lại toàn bộ mỗi sáng
    var tomTat = String(cfg_('TG_TOMTAT', 'co')).toLowerCase() !== 'khong';
    MktBot.morning(items, today, { staleDays: +cfg_('TG_STALE', 2) }).forEach(function (r) {
      if (tomTat && r.kind === 'giao' && r.to === boss_()) return; // trưởng phòng đã có bản tóm tắt cả team
      sendTo_(r.to, r.text);
    });
    if (tomTat) sendTo_(boss_(), MktBot.team(items, today, people_().map(function (p) { return p.name; })));
  }
  if (h >= 14 && onceToday_('chieu')) {
    MktBot.afternoon(items, today).forEach(function (r) { sendTo_(r.to, r.text); });
  }
  if (dow === 5 && h >= 15 && onceToday_('tuan')) {
    sendTo_(boss_(), MktBot.weekly(items, today, people_().map(function (p) { return p.name; })));
  }
}

/** Dòng thêm tay trên tab "Việc" (ID trống): điền ID, nguồn, thời gian, báo người làm. */
function takeManualRows_() {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var fresh = [];
  try {
    var sh = taskSheet_();
    items_().forEach(function (it) {
      if (it.id) return;
      var id = nextId_();
      sh.getRange(it.row, MktBot.C['ID'] + 1).setValue(id);
      if (!it.created) sh.getRange(it.row, MktBot.C['Tạo lúc'] + 1).setValue(nowIso_());
      sh.getRange(it.row, MktBot.C['Nguồn'] + 1).setValue('Tay');
      sh.getRange(it.row, MktBot.C['Cập nhật lúc'] + 1).setValue(nowIso_());
      if (!sh.getRange(it.row, MktBot.C['Trạng thái'] + 1).getValue()) sh.getRange(it.row, MktBot.C['Trạng thái'] + 1).setValue(MktBot.ST.todo);
      fresh.push(id);
    });
  } finally { lock.releaseLock(); }
  if (!fresh.length) return;
  var items = items_().filter(function (it) { return fresh.indexOf(it.id) >= 0; });
  pushDashboard_(items, 'Sheet');
  items.forEach(function (it) {
    sendTo_(it.doer, '🆕 Việc mới' + (it.by ? ' từ ' + it.by : '') + ' (ghi trên Sheet):\n' + MktBot.card(it), MktBot.buttons(it, 'doer'));
  });
}
