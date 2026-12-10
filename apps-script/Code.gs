/**
 * HMSG · Dashboard tiến độ Phòng Marketing — máy chủ Google Apps Script.
 * © 2026 Phòng Marketing HMSG. Xem LICENSE.
 *
 * Gắn script này vào Google Sheet "HMSG MKT Dashboard - Dữ liệu 2026" (Tiện ích mở rộng → Apps Script),
 * rồi Triển khai → Ứng dụng web. Xem HUONG-DAN-CAI-DAT.md để biết từng bước.
 *
 * - CHỈ ĐỌC các tab team điền: "Content MMYY" (lịch tổng + DETAIL CALENDAR), "Design Order", "Workplan".
 *   Phân tích bằng SheetParser (Parser.gs, sinh tự động từ src/parser.js). Không ghi vào các tab này.
 * - Tab "Việc" (bot Telegram ghi + team thêm tay việc giao miệng, xem Bot.gs): đọc như Design Order; trạng thái theo tab này.
 * - Trạng thái làm việc (tháng làm việc, trạng thái task, KPI, ghi chú…) lưu trong tab ẩn "_dashboard_state".
 * - Mọi lần ghi đi qua LockService và áp dụng theo từng thao tác (MktOps.applyOps) nên hai người sửa
 *   cùng lúc không ghi đè nhau; nếu cùng sửa một task thì người sau được báo xung đột.
 *
 * Script Properties (Cài đặt dự án → Thuộc tính tập lệnh), đều tùy chọn:
 *   YEAR            Năm mặc định khi ô ngày không ghi năm (mặc định 2026)
 *   WORKING_MONTHS  Chỉ dùng khi muốn giới hạn: tháng làm việc khởi tạo lần đầu, ví dụ "2026-11,2026-12".
 *                   Để trống (mặc định) = đọc TẤT CẢ tab "Content MMYY", tab mới tự được thêm khi đồng bộ.
 *   API_TOKEN       Bắt buộc khi gọi API từ bản GitHub Pages (doGet/doPost với ?action=…)
 *   SPREADSHEET_ID  Chỉ cần nếu script KHÔNG gắn vào sheet (script độc lập)
 *   NGUON           "tele" (mặc định): dashboard chỉ tính việc ở tab "Việc" (giao qua bot Telegram + thêm tay).
 *                   "tat-ca": đọc thêm Content MMYY / Design Order / Workplan như bản đầu.
 */

var STATE_SHEET = '_dashboard_state';
var CHUNK = 45000; // giới hạn 50.000 ký tự / ô
var CACHE_KEY = 'hmsg_ref_v1';
var EXTRA_KEY = 'hmsg_extra_v1';

function props_() { return PropertiesService.getScriptProperties(); }
function cfg_(k, d) { var v = props_().getProperty(k); return v == null || v === '' ? d : v; }
function ss_() {
  var id = cfg_('SPREADSHEET_ID', '');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}
/** true = chỉ tính việc ở tab "Việc" (mặc định, chủ dự án chốt 10/12/2026). */
function onlyTele_() { return String(cfg_('NGUON', 'tele')).toLowerCase() !== 'tat-ca'; }
function year_() { return +cfg_('YEAR', 2026); }
function nowText_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'); }
function user_() { try { return Session.getActiveUser().getEmail() || ''; } catch (e) { return ''; } }

/* ------------------------------------------------------------------ Web App */

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action) return json_(handleApi_(action, e.parameter.token, null));
  var t = HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('HMSG · Tiến độ Phòng Marketing')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  return t;
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: 'Body không phải JSON' }); }
  return json_(handleApi_(body.action, body.token, body.body));
}

function handleApi_(action, token, body) {
  var need = cfg_('API_TOKEN', '');
  if (!need) return { error: 'API HTTP đang tắt. Đặt Script Property API_TOKEN để bật, hoặc mở dashboard qua URL Web App.' };
  if (token !== need) return { error: 'Sai mã truy cập API' };
  try {
    if (action === 'all') return apiGetAll_();
    if (action === 'version') return { ver: loadState_().ver };
    if (action === 'apply') return apiApply_(body || {});
    if (action === 'sync') return apiSync_();
    return { error: 'Không rõ action: ' + action };
  } catch (err) {
    return { error: String(err && err.message || err) };
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------- Hàm gọi qua google.script.run */

function apiGetAll() { return JSON.stringify(apiGetAll_()); }
function apiVersion() { return JSON.stringify({ ver: loadState_().ver }); }
function apiApply(payload) { return JSON.stringify(apiApply_(JSON.parse(payload || '{}'))); }
function apiSyncFromSheet() { return JSON.stringify(apiSync_()); }

function apiGetAll_() {
  applyConfig_();
  var state = loadState_();
  if (!Object.keys(state.months).length) state = initState_();
  return { state: state, ref: { months: refMonths_(state) }, extra: extras_(), meta: meta_(state) };
}

function apiApply_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    applyConfig_();
    var state = loadState_();
    var before = JSON.parse(JSON.stringify(state));
    var ops = payload.ops || [];
    var conflicts = MktOps.applyOps(state, ops);
    saveState_(state);
    try { if (typeof syncTaskTabFromDashboard_ === 'function') syncTaskTabFromDashboard_(ops); } catch (e) { console.warn('tab Việc: ' + e); }
    if (false) { // HMSG: không bao giờ ghi vào tab team điền
      try { writeBack_(before, state, ops); } catch (e) { console.warn('writeBack lỗi: ' + e); }
    }
    return { state: state, conflicts: conflicts, meta: meta_(state) };
  } finally {
    lock.releaseLock();
  }
}

function apiSync_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    CacheService.getScriptCache().removeAll([CACHE_KEY + '_n', EXTRA_KEY]);
    SIDE_ = null; // đọc lại Design Order / Workplan / Việc
    applyConfig_();
    var state = loadState_();
    if (!Object.keys(state.months).length) state = initState_();
    var report = { added: 0, updated: 0 };
    if (onlyTele_()) { // bỏ việc đã lấy từ Content / Design Order / Workplan / ĐẦU RA (giữ việc thêm trên dashboard)
      Object.keys(state.months).forEach(function (k) {
        var n = state.months[k].length;
        state.months[k] = state.months[k].filter(function (t) { return !(/^(Sheet|Tab (Content|Design Order|Workplan))/.test(t.src || '') || /^(tab\s*)?đ[ầa]u\s*ra/i.test(t.src || '')); });
        report.removed = (report.removed || 0) + n - state.months[k].length;
      });
    }
    var tabs = monthTabs_();
    report.months = [];
    if (!cfg_('WORKING_MONTHS', '')) {
      // Đọc hết: tab "Tháng N" mới xuất hiện trên sheet tự thành tháng làm việc
      Object.keys(tabs).forEach(function (k) {
        if (state.months[k]) return;
        state.months[k] = sheetTasks_(k, tabs[k]).map(MktOps.normTask);
        report.months.push(k); report.added += state.months[k].length;
      });
    }
    Object.keys(state.months).forEach(function (k) {
      if (report.months.indexOf(k) >= 0) return;
      var parsed = sheetTasks_(k, tabs[k]);
      if (!tabs[k] && !parsed.length) return;
      var r = mergeFromSheet_(state.months[k], parsed);
      report.added += r.added; report.updated += r.updated;
    });
    state.syncedAt = nowText_();
    state.ver = (state.ver || 0) + 1;
    saveState_(state);
    return { state: state, ref: { months: refMonths_(state) }, extra: extras_(), meta: meta_(state), report: report };
  } finally {
    lock.releaseLock();
  }
}

function meta_(state) {
  return {
    source: 'Google Sheet',
    syncedAt: state.syncedAt || '',
    writeBack: false,
    user: user_(),
    sheetUrl: ss_().getUrl()
  };
}

/* ------------------------------------------------------ Đọc Google Sheet */

/** { "2026-11": Sheet, ... } cho các tab "Content MMYY" / "Content Calendar - MMYY". */
function monthTabs_() {
  var out = {};
  if (onlyTele_()) return out;
  ss_().getSheets().forEach(function (sh) {
    var k = SheetParser.contentMonthOfTitle(sh.getName());
    if (k && !out[k]) out[k] = sh;
  });
  return out;
}

/** Lưới giá trị của tab: ô ngày → "yyyy-MM-dd" (không phụ thuộc định dạng hiển thị), ô khác → chữ hiển thị. */
function valueGrid_(sh) {
  var range = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), Math.max(1, sh.getLastColumn()));
  var raw = range.getValues(), disp = range.getDisplayValues(), tz = Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh';
  return raw.map(function (row, r) {
    return row.map(function (v, c) { return v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : disp[r][c]; });
  });
}

/** Tên team + bí danh từ tab "CẤU HÌNH - Thành viên" (cột Bí danh), để "chị Lợi", "Tri"… ra đúng người. Người có "Còn làm việc" = Không → opts.gone. */
function personOpts_() {
  var o = { year: year_() };
  try {
    var ppl = extras_().config.people || [];
    if (ppl.length) {
      o.people = ppl.filter(function (p) { return p.active; }).map(function (p) { return p.name; });
      o.gone = ppl.filter(function (p) { return !p.active; }).map(function (p) { return p.name; });
      o.aliases = {};
      ppl.forEach(function (p) { (p.alias || []).forEach(function (a) { o.aliases[a] = p.name; }); });
    }
  } catch (e) { /* dùng mặc định */ }
  return o;
}

/** Việc từ "Design Order" và "Workplan", theo tháng. */
function sideTasks_() {
  var out = [], opts = personOpts_(), tele = onlyTele_();
  ss_().getSheets().forEach(function (sh) {
    var n = sh.getName().trim();
    if (tele && n !== 'Việc') return;
    try {
      if (/^design\s*order/i.test(n)) out = out.concat(SheetParser.parseDesignOrder(valueGrid_(sh), opts));
      else if (/^work\s*plan/i.test(n)) out = out.concat(SheetParser.parseWorkplan(valueGrid_(sh), opts));
      else if (typeof MktBot !== 'undefined' && n === 'Việc') out = out.concat(taskTabTasks_(sh));
    } catch (e) { console.warn(n + ': ' + e); }
  });
  return out;
}

/** Việc trên tab "Việc" (bot Telegram + thêm tay) → [{m, task}]. */
function taskTabTasks_(sh) {
  var g = valueGrid_(sh), today = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'), out = [];
  for (var r = 1; r < g.length; r++) { var it = MktBot.rowToItem(g[r], r + 1); if (it) out.push(MktBot.itemToTask(it, today)); }
  return out;
}

/** Chuyển một tab thành grid chuẩn hóa cho SheetParser. */
function gridFromSheet_(sh) {
  var lastRow = Math.max(1, sh.getLastRow()), lastCol = Math.max(1, sh.getLastColumn());
  var range = sh.getRange(1, 1, lastRow, lastCol);
  var vals = range.getDisplayValues();
  var bgs = range.getBackgrounds();
  var rich = range.getRichTextValues();
  var rows = vals.map(function (row, r) {
    return row.map(function (v, c) {
      var bg = String(bgs[r][c] || '#ffffff').replace('#', '').toUpperCase();
      if (bg.length === 6) bg = 'FF' + bg;
      var link = null;
      var rt = rich[r][c];
      if (rt && v) { try { link = rt.getLinkUrl(); } catch (e) { link = null; } }
      return [v, bg, link];
    });
  });
  var merges = range.getMergedRanges().map(function (m) {
    return [m.getRow() - 1, m.getRow() - 1 + m.getNumRows(), m.getColumn() - 1, m.getColumn() - 1 + m.getNumColumns()];
  });
  return { title: sh.getName(), rows: rows, merges: merges };
}

/** Các tháng tham khảo (tab có trên sheet nhưng chưa là tháng làm việc). Có cache 10 phút. */
function refMonths_(state) {
  var cache = CacheService.getScriptCache();
  var all = null;
  var n = cache.get(CACHE_KEY + '_n');
  if (n) {
    var parts = cache.getAll(Array.apply(null, Array(+n)).map(function (_, i) { return CACHE_KEY + '_' + i; }));
    var s = '';
    for (var i = 0; i < +n; i++) { if (parts[CACHE_KEY + '_' + i] == null) { s = null; break; } s += parts[CACHE_KEY + '_' + i]; }
    if (s) all = JSON.parse(s);
  }
  if (!all) {
    all = {};
    var tabs = monthTabs_();
    Object.keys(tabs).forEach(function (k) {
      try { all[k] = sheetTasks_(k, tabs[k]); }
      catch (e) { console.warn(k + ': ' + e); }
    });
    var str = JSON.stringify(all), put = {}, cnt = Math.ceil(str.length / 90000);
    for (var j = 0; j < cnt; j++) put[CACHE_KEY + '_' + j] = str.substr(j * 90000, 90000);
    put[CACHE_KEY + '_n'] = String(cnt);
    try { cache.putAll(put, 600); } catch (e) { /* quá lớn: bỏ qua cache */ }
  }
  Object.keys(state.months).forEach(function (k) { delete all[k]; });
  return all;
}

/** Tab phụ: "KPI Năm" (KPI cả năm theo người) và "Hoa hồng DS…" (doanh số hoa hồng). Cache 10 phút. */
function extras_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get(EXTRA_KEY);
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* đọc lại */ } }
  var out = { kpiYear: [], commission: [], outputs: [], orders: [], orderTotals: [], prices: [], events: {}, config: { people: [], brands: [], workflows: [], kpi: [] } };
  ss_().getSheets().forEach(function (sh) {
    var name = sh.getName();
    var ck = SheetParser.contentMonthOfTitle(name);
    if (ck && onlyTele_()) return;
    if (ck) { try { out.events[ck] = SheetParser.parseContentSheet(valueGrid_(sh), { title: name.trim(), month: ck }).events; } catch (e) { console.warn(name + ': ' + e); } return; }
    var isCfg = /^c[ấa]u\s*h[ìi]nh/i.test(name), isOut = /^đ[ầa]u\s*ra/i.test(name), isOrd = /^đ[ơo]n\s*h[àa]ng/i.test(name);
    var isPrice = /^b[ảa]ng\s*gi[áa]/i.test(name);
    if (isPrice) isCfg = isOut = isOrd = false;
    if (isOut && onlyTele_()) isOut = false; // chỉ tính việc từ tab Việc
    var isKpi = !isPrice && !isCfg && !isOut && !isOrd && /kpi/i.test(name), isCom = !isPrice && !isCfg && !isOut && !isOrd && /hoa\s*h[ồo]ng/i.test(name);
    if (!isKpi && !isCom && !isCfg && !isOut && !isOrd && !isPrice) return;
    try {
      var vals = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), Math.max(1, sh.getLastColumn())).getDisplayValues();
      if (isCfg) {
        var kind = /th[àa]nh\s*vi[êe]n|nh[âa]n\s*s[ựu]/i.test(name) ? 'people' : /th[ươ]+ng\s*hi[ệe]u|khoa/i.test(name) ? 'brands' : /quy\s*tr[ìi]nh/i.test(name) ? 'workflows' : /kpi/i.test(name) ? 'kpi' : null;
        if (kind) out.config[kind] = out.config[kind].concat(SheetParser.parseConfig(kind, vals, { year: year_() }));
        return;
      }
      if (isPrice) { out.prices = out.prices.concat(SheetParser.parseConfig('prices', vals).map(function (o) { o.sheet = name; o.gid = sh.getSheetId(); return o; })); return; }
      if (isOrd) {
        var tot = /t[ổo]ng/i.test(name);
        out[tot ? 'orderTotals' : 'orders'] = out[tot ? 'orderTotals' : 'orders'].concat(SheetParser.parseConfig(tot ? 'orderTotals' : 'orders', vals, { year: year_() }).map(function (o) { o.src = name + ' · dòng ' + o.r; return o; }));
        return;
      }
      if (isOut) { out.outputs = out.outputs.concat(SheetParser.parseConfig('outputs', vals, { year: year_() }).map(function (o) { o.task.src = name + ' · dòng ' + o.task.id.split('-o').pop(); return o; })); return; }
      if (isKpi) { var blocks = SheetParser.parseKpiYear(vals); if (blocks.length) out.kpiYear.push({ sheet: name, blocks: blocks }); }
      if (isCom) out.commission = out.commission.concat(SheetParser.parseCommission(vals).map(function (r) { r.sheet = name; return r; }));
    } catch (e) { console.warn(name + ': ' + e); }
  });
  try { cache.put(EXTRA_KEY, JSON.stringify(out), 600); } catch (e) { /* quá lớn */ }
  return out;
}

/** Áp cấu hình thương hiệu (từ khóa nhận diện) trước khi chuẩn hóa task. */
function applyConfig_() {
  try { var b = extras_().config.brands; if (b && b.length) MktOps.setBrands(b); } catch (e) { console.warn('config: ' + e); }
}

/** Task của một tháng = tab "Tháng N" + các dòng của tab "ĐẦU RA - …" thuộc tháng đó (team không phải sửa tab tháng). */
function sheetTasks_(k, tab) {
  var opts = personOpts_();
  opts.title = tab ? tab.getName().trim() : ''; opts.month = k;
  var list = tab ? SheetParser.parseContentSheet(valueGrid_(tab), opts).tasks : [];
  list = SheetParser.dropPeople(list.concat(sideTasksOf_(k)), opts.gone, opts); // người đã nghỉ
  try {
    var outs = extras_().outputs.filter(function (o) { return o.m === k; }).map(function (o) { return JSON.parse(JSON.stringify(o.task)); });
    list = MktOps.attachOutputs(list, outs);
  } catch (e) { console.warn('đầu ra: ' + e); }
  return list;
}

var SIDE_ = null;
function sideTasksOf_(k) {
  if (!SIDE_) SIDE_ = sideTasks_();
  return SIDE_.filter(function (o) { return o.m === k; }).map(function (o) { return JSON.parse(JSON.stringify(o.task)); });
}
/** Tháng có việc ở Design Order / Workplan nhưng không có tab Content. */
function sideMonths_() {
  if (!SIDE_) SIDE_ = sideTasks_();
  var o = {}; SIDE_.forEach(function (x) { o[x.m] = 1; }); return Object.keys(o);
}

/** Lần chạy đầu: lấy các tháng làm việc từ sheet. */
function initState_() {
  var tabs = monthTabs_();
  var keys = cfg_('WORKING_MONTHS', '').split(',').map(function (s) { return s.trim(); }).filter(String);
  if (!keys.length) keys = Object.keys(tabs).concat(sideMonths_().filter(function (k) { return !tabs[k] && k >= year_() + '-01'; })).sort(); // đọc hết mọi tháng
  var state = { v: 3, months: {}, kpi: {}, ver: 1, syncedAt: nowText_() };
  keys.forEach(function (k) {
    state.months[k] = sheetTasks_(k, tabs[k]).map(MktOps.normTask);
  });
  saveState_(state);
  return state;
}

/** Gộp dữ liệu sheet vào tháng làm việc mà không mất trạng thái/ghi chú đã cập nhật trên dashboard. */
function mergeFromSheet_(list, parsed) {
  var added = 0, updated = 0;
  function key(t) { return (t.p + '|' + t.t).toLowerCase().replace(/\s+/g, ' ').trim(); }
  var byId = {}, byKey = {};
  list.forEach(function (t) { byId[t.id] = t; byKey[key(t)] = t; });
  parsed.forEach(function (p) {
    p = MktOps.normTask(JSON.parse(JSON.stringify(p))); // cùng chuẩn hạng mục/thương hiệu với dữ liệu đã lưu
    var cur = byId[p.id];
    if (cur && cur.t.toLowerCase().trim() !== p.t.toLowerCase().trim()) cur = null; // dòng đã đổi nội dung
    if (!cur) cur = byKey[key(p)];
    if (!cur) { list.push(MktOps.normTask(p)); added++; return; }
    var changed = false;
    ['c', 'q', 'link', 'note', 'outs', 'plat', 'eff', 'with', 'by', 'fmt'].forEach(function (f) { if (p[f] != null && p[f] !== '' && JSON.stringify(cur[f]) !== JSON.stringify(p[f])) { cur[f] = p[f]; changed = true; } });
    if (p.d.length && JSON.stringify(cur.d) !== JSON.stringify(p.d) && cur.src && (/^(Sheet|Tab (Content|Design Order|Workplan))/.test(cur.src) || /^(tab\s*)?đ[ầa]u\s*ra/i.test(cur.src))) { cur.d = p.d; changed = true; }
    if (/^Tab Việc/.test(p.src || '')) { // tab "Việc" là nguồn chính của trạng thái, hạn, người giao
      if (cur.id !== p.id && /^viec-r/.test(cur.id) && !/^viec-r/.test(p.id)) { cur.id = p.id; changed = true; } // bot vừa điền ID
      if (cur.s !== p.s) { cur.s = p.s; changed = true; }
      ['by', 'due', 'p'].forEach(function (f) { if (p[f] != null && cur[f] !== p[f]) { cur[f] = p[f]; changed = true; } });
      if (JSON.stringify(cur.d) !== JSON.stringify(p.d)) { cur.d = p.d; changed = true; }
    } else if (cur.s === 'todo' && p.s !== 'todo') { cur.s = p.s; changed = true; }
    ['chk', 'qSheet', 'noLink'].forEach(function (f) { if ((p[f] || '') !== (cur[f] || '')) { if (p[f]) cur[f] = p[f]; else delete cur[f]; changed = true; } });
    if ((p.bs || '') !== (cur.bs || '')) { if (p.bs) cur.bs = p.bs; else delete cur.bs; changed = true; }
    if (MktOps.redetect(cur)) changed = true; // cột "Thương hiệu" hoặc từ khóa mới; bỏ qua task đã chọn tay
    if (cur.row !== p.row) { cur.row = p.row; cur.src = p.src; changed = true; }
    if (changed) { cur.rev = (cur.rev || 0) + 1; updated++; }
  });
  return { added: added, updated: updated };
}

/* --------------------------------------------- Ghi màu ngược vào tab tháng */

function writeBack_(before, after, ops) {
  var tabs = monthTabs_();
  ops.forEach(function (op) {
    if (op.op !== 'upsert' || !op.task) return;
    var sh = tabs[op.m]; if (!sh) return;
    var prev = (before.months[op.m] || []).filter(function (t) { return t.id === op.task.id; })[0];
    var cur = (after.months[op.m] || []).filter(function (t) { return t.id === op.task.id; })[0];
    if (!cur || !cur.row || !prev || prev.s === cur.s) return;
    var col = taskColumn_(sh);
    var cell = sh.getRange(cur.row, col);
    if (String(cell.getDisplayValue()).replace(/\s+/g, ' ').trim() !== cur.t) return; // dòng đã dịch chuyển: không tô nhầm
    cell.setBackground('#' + SheetParser.WRITE_COLORS[cur.s].slice(2).toLowerCase());
  });
}

function taskColumn_(sh) {
  var head = sh.getRange(1, 1, 6, Math.min(10, sh.getLastColumn())).getDisplayValues();
  for (var r = 0; r < head.length; r++) for (var c = 0; c < head[r].length; c++) if (String(head[r][c]).trim().toLowerCase() === 'chi tiết') return c + 1;
  return 3;
}

/* ------------------------------------------------ Lưu trạng thái (tab ẩn) */

function stateSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName(STATE_SHEET);
  if (!sh) {
    sh = ss.insertSheet(STATE_SHEET);
    sh.hideSheet();
    try { sh.protect().setDescription('Dữ liệu dashboard — không sửa tay').setWarningOnly(true); } catch (e) { /* bỏ qua */ }
  }
  return sh;
}

function loadState_() {
  var sh = stateSheet_();
  var last = sh.getLastRow();
  if (!last) return { v: 3, months: {}, kpi: {}, ver: 0 };
  var vals = sh.getRange(1, 1, last, Math.max(2, sh.getLastColumn())).getValues();
  var state = { v: 3, months: {}, kpi: {}, ver: 0 };
  vals.forEach(function (row) {
    var k = String(row[0]);
    var s = row.slice(1).join('');
    if (!k || !s) return;
    var obj = JSON.parse(s);
    if (k === 'meta') { state.ver = obj.ver || 0; state.syncedAt = obj.syncedAt || ''; }
    else if (k === 'kpi') state.kpi = obj;
    else if (/^\d{4}-\d{2}$/.test(k)) state.months[k] = obj;
  });
  var out = MktOps.migrateState(state);
  out.syncedAt = state.syncedAt;
  return out;
}

function saveState_(state) {
  var rows = [['meta', JSON.stringify({ ver: state.ver || 0, syncedAt: state.syncedAt || '', savedAt: nowText_(), by: user_() })], ['kpi', JSON.stringify(state.kpi || {})]];
  Object.keys(state.months).sort().forEach(function (k) {
    var s = JSON.stringify(state.months[k]);
    var row = [k];
    for (var i = 0; i < s.length; i += CHUNK) row.push(s.substr(i, CHUNK));
    rows.push(row);
  });
  var width = rows.reduce(function (a, r) { return Math.max(a, r.length); }, 2);
  rows = rows.map(function (r) { while (r.length < width) r.push(''); return r; });
  var sh = stateSheet_();
  sh.clearContents();
  sh.getRange(1, 1, rows.length, width).setNumberFormat('@').setValues(rows);
}

/* ------------------------------------------------------------ Tiện ích */

/** Chạy tay trong trình soạn thảo để kiểm tra parser: xem nhật ký thực thi. */
function debugParseAll() {
  var tabs = monthTabs_();
  Object.keys(tabs).sort().forEach(function (k) {
    var o = personOpts_(); o.title = tabs[k].getName().trim(); o.month = k;
    var r = SheetParser.parseContentSheet(valueGrid_(tabs[k]), o);
    console.log(k + ': ' + r.tasks.length + ' việc, ' + r.outputs + ' dòng DETAIL, ' + r.events.length + ' sự kiện' + (r.warnings.length ? ' · ' + r.warnings.join('; ') : ''));
  });
  var side = sideTasks_();
  console.log('Design Order + Workplan: ' + side.length + ' việc');
}

/**
 * Chạy tay một lần: bật tự đồng bộ dashboard từ Sheet mỗi giờ (trong giờ làm),
 * để việc team ghi ở Content / Design Order / Workplan tự hiện, không cần bấm "Đồng bộ từ Sheet".
 * Giờ / ngày dùng chung TG_HOURS (mặc định 7-16) và TG_DAYS (mặc định 1-6 = T2–T7).
 */
function batDongBoTuDong() {
  tatDongBoTuDong();
  ScriptApp.newTrigger('dongBoTuDong').timeBased().everyHours(1).create();
  console.log('Đã bật tự đồng bộ mỗi giờ.');
}
function tatDongBoTuDong() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dongBoTuDong') ScriptApp.deleteTrigger(t); });
}
/** Trigger mỗi giờ (do batDongBoTuDong tạo). */
function dongBoTuDong() {
  var now = new Date(), tz = 'Asia/Ho_Chi_Minh';
  var h = +Utilities.formatDate(now, tz, 'H'), dow = +Utilities.formatDate(now, tz, 'u') % 7;
  var days = cfg_('TG_DAYS', '1-6'), hours = cfg_('TG_HOURS', '7-16').split('-').map(Number);
  var okDay = String(days).split(',').some(function (part) { var m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part); return m && dow >= +m[1] && dow <= +(m[2] || m[1]); });
  if (!okDay || h < hours[0] || h >= hours[1]) return;
  var r = apiSync_().report;
  console.log('Tự đồng bộ: thêm ' + r.added + ', cập nhật ' + r.updated);
}

/** Xóa toàn bộ trạng thái dashboard và đọc lại từ sheet (cẩn thận: mất trạng thái đã tick). */
function resetDashboardState() {
  stateSheet_().clearContents();
  CacheService.getScriptCache().remove(CACHE_KEY + '_n');
  initState_();
}
