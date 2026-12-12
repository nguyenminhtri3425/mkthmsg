// TỰ SINH từ src/ bởi scripts/build.mjs — đừng sửa trực tiếp file này.
/* Logic bot Telegram nhắc việc (không gọi mạng, không đụng Sheet) — dùng chung cho Apps Script (Bot.gs) và test.
 * © 2026 Phòng Marketing HMSG.
 *
 * Tab "Việc" (bot ghi + team thêm tay việc giao miệng), cột theo thứ tự COLS.
 */
(function (root) {
  'use strict';

  var COLS = ['ID', 'Việc', 'Người làm', 'Người giao', 'Khoa', 'Hạn', 'Trạng thái', 'Link kết quả', 'Ghi chú', 'Nguồn', 'Tạo lúc', 'Cập nhật lúc'];
  var C = {}; COLS.forEach(function (n, i) { C[n] = i; });

  /** Chữ trạng thái trên tab "Việc" ↔ mã trạng thái dashboard. */
  var ST = { todo: 'Chưa làm', doing: 'Đang làm', review: 'Chờ duyệt', wait: 'Delay', done: 'Xong', cancel: 'Hủy' };
  var OPEN = { todo: 1, doing: 1, review: 1, wait: 1 };

  function noAccent(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  }
  function low(s) { return noAccent(s).toLowerCase().replace(/\s+/g, ' ').trim(); }

  function statusOf(text) {
    var x = low(text);
    if (!x) return 'todo';
    if (/^huy|cancel/.test(x)) return 'cancel';
    if (/^(xong|done|hoan thanh|da xong)/.test(x)) return 'done';
    if (/cho duyet|review|gui duyet/.test(x)) return 'review';
    if (/delay|hoan|tam dung|cho\b/.test(x)) return 'wait';
    if (/dang/.test(x)) return 'doing';
    return 'todo';
  }

  /** Tìm người trong team theo tên hoặc bí danh, không phân biệt dấu. people: [{name, alias:[]}] */
  function findPerson(word, people) {
    var w = low(word).replace(/^@/, '');
    if (!w) return null;
    for (var i = 0; i < people.length; i++) {
      var p = people[i], names = [p.name].concat(p.alias || []);
      for (var j = 0; j < names.length; j++) if (low(names[j]) === w) return p.name;
    }
    return null;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  /** today: "yyyy-mm-dd" → Date UTC để cộng ngày không lệch múi giờ. */
  function addDays(today, n) {
    var p = today.split('-').map(Number), dt = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  function dayDiff(a, b) { // b - a, theo ngày
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 864e5);
  }
  function weekday(dateIso) { var p = dateIso.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); } // 0 = CN

  /** "15/12", "15/12/2026", "15-12", "2026-12-15", "hôm nay", "mai", "mốt", "t6"/"thứ 6" → yyyy-mm-dd (ngày tới gần nhất). */
  function parseDue(text, today) {
    var x = low(text);
    if (!x) return null;
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(x);
    if (m) return iso(+m[1], +m[2], +m[3]);
    m = /^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?$/.exec(x);
    if (m) {
      var d = +m[1], mo = +m[2], ty = +today.slice(0, 4), y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : ty;
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
      var out = iso(y, mo, d);
      if (!m[3] && dayDiff(today, out) < -60) out = iso(y + 1, mo, d); // "5/1" gõ vào tháng 12 → năm sau
      return out;
    }
    if (/^(hom nay|hnay|today)$/.test(x)) return today;
    if (/^(mai|ngay mai|tomorrow)$/.test(x)) return addDays(today, 1);
    if (/^(mot|ngay mot)$/.test(x)) return addDays(today, 2);
    m = /^(?:t|thu)\s*([2-7])$/.exec(x) || (/^(cn|chu nhat)$/.test(x) ? [0, '8'] : null);
    if (m) {
      var want = +m[1] === 8 ? 0 : +m[1] - 1, cur = weekday(today), add = (want - cur + 7) % 7 || 7;
      return addDays(today, add);
    }
    return null;
  }

  /**
   * Lệnh giao việc. Hai kiểu viết:
   *   /giao Tiên viết bài TMH hạn 15/12
   *   /giao Tiên | viết bài TMH | 15/12
   * Có thể giao nhiều người: /giao Tiên, Diệu thiết kế banner hạn mai
   * → { who:[tên], title, due|null } hoặc { err }
   */
  function parseAssign(text, people, today) {
    var body = String(text || '').replace(/^\/giao(@\w+)?\s*/i, '').trim();
    if (!body) return { err: 'Cách giao việc: /giao Tên nội dung việc hạn 15/12' };
    var who = [], title, due = null, dueText = '';
    if (body.indexOf('|') >= 0) {
      var parts = body.split('|').map(function (s) { return s.trim(); });
      parts[0].split(/[,;&]+|\s+và\s+/).forEach(function (w) { var p = findPerson(w, people); if (p) who.push(p); else if (w.trim()) who.push('?' + w.trim()); });
      title = parts[1] || ''; dueText = parts[2] || '';
    } else {
      var rest = body;
      for (;;) {
        var mm = /^@?([^\s,;&]+)\s*(?:[,;&]|\s+và\s+)?\s*/.exec(rest);
        if (!mm) break;
        var p1 = findPerson(mm[1], people);
        if (!p1) break;
        who.push(p1); rest = rest.slice(mm[0].length);
      }
      var hm = /\s*(?:[-,]\s*)?\b(?:hạn|han|deadline|dl|trước|truoc)\s*:?\s*(.+)$/i.exec(rest);
      if (hm) { dueText = hm[1].trim(); title = rest.slice(0, hm.index).trim(); } else title = rest.trim();
    }
    var bad = who.filter(function (w) { return w.charAt(0) === '?'; });
    if (bad.length) return { err: 'Không thấy "' + bad[0].slice(1) + '" trong team. Kiểm tra lại tên (xem tab CẤU HÌNH - Thành viên).' };
    if (!who.length) return { err: 'Chưa có tên người làm. Ví dụ: /giao Tiên viết bài TMH hạn 15/12' };
    if (!title) return { err: 'Chưa có nội dung việc. Ví dụ: /giao ' + who[0] + ' viết bài TMH hạn 15/12' };
    if (dueText) { due = parseDue(dueText, today); if (!due) return { err: 'Không hiểu hạn "' + dueText + '". Viết kiểu 15/12, mai, t6.' }; }
    return { who: who, title: title, due: due };
  }

  /** Dòng tab "Việc" (mảng giá trị đã chuyển ngày → yyyy-mm-dd) → object. */
  function rowToItem(row, r) {
    var g = function (n) { return String(row[C[n]] == null ? '' : row[C[n]]).trim(); };
    var title = g('Việc'), doer = g('Người làm');
    if (!title || !doer) return null;
    var dueRaw = g('Hạn');
    return {
      row: r, id: g('ID'), title: title, doer: doer, by: g('Người giao'), khoa: g('Khoa'),
      due: dueRaw ? (parseDue(dueRaw, g('Tạo lúc').slice(0, 10) || '2026-01-01') || null) : null,
      s: statusOf(g('Trạng thái')), link: g('Link kết quả'), note: g('Ghi chú'), src: g('Nguồn') || 'Tay',
      created: g('Tạo lúc'), updated: g('Cập nhật lúc')
    };
  }

  /** Việc trên tab → task dashboard ({m, task}). Tháng theo hạn, không có hạn thì theo ngày tạo. */
  function itemToTask(it, today) {
    var base = it.due || (it.created && /^\d{4}-\d{2}-\d{2}/.test(it.created) ? it.created.slice(0, 10) : today);
    var p = base.split('-').map(Number);
    var t = {
      id: 'viec-' + (it.id || ('r' + it.row)), p: it.doer, c: 'Giao việc', t: it.title, q: null, d: [p[2]],
      s: it.s, link: it.link || null, rec: false, src: 'Tab Việc · dòng ' + it.row, row: it.row, inf: false
    };
    if (it.due) t.due = p[2];
    if (it.by) t.by = it.by;
    if (it.khoa) t.bs = it.khoa;
    if (it.note) t.note = it.note;
    return { m: p[0] + '-' + pad(p[1]), task: t };
  }

  function label(it) {
    return '#' + it.id + ' ' + it.title + (it.due ? ' (hạn ' + it.due.slice(8, 10) + '/' + it.due.slice(5, 7) + ')' : '');
  }

  /**
   * Tin nhắc buổi sáng cho từng người: việc trễ, hạn hôm nay, hạn mai, việc lâu không cập nhật.
   * → [{ to: tên, kind:'sang', text, ids:[...] }]  (người giao nhận thêm tin "việc bạn giao đang trễ").
   * opts.staleDays (mặc định 2)
   */
  function morning(items, today, opts) {
    opts = opts || {};
    var stale = opts.staleDays || 2, by = {}, boss = {};
    function add(map, name, key, it) { var o = map[name] = map[name] || { late: [], today: [], tmr: [], stale: [], review: [] }; o[key].push(it); }
    var rest = {};
    items.forEach(function (it) {
      if (!OPEN[it.s]) return;
      if (it.s === 'review') { if (it.by && it.by !== it.doer) add(boss, it.by, 'review', it); return; }
      (rest[it.doer] = rest[it.doer] || []).push(it);
      if (it.due && it.due < today) { add(by, it.doer, 'late', it); if (it.by && it.by !== it.doer) add(boss, it.by, 'late', it); return; }
      if (it.due === today) { add(by, it.doer, 'today', it); return; }
      if (it.due === addDays(today, 1)) { add(by, it.doer, 'tmr', it); return; }
      var upd = (it.updated || it.created || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(upd) && dayDiff(upd, today) >= stale) add(by, it.doer, 'stale', it);
    });
    var out = [];
    Object.keys(rest).forEach(function (name) { if (!by[name]) by[name] = { late: [], today: [], tmr: [], stale: [], review: [] }; });
    Object.keys(by).forEach(function (name) {
      var o = by[name], lines = ['☀️ Chào buổi sáng ' + name + '!'];
      var shown = o.late.concat(o.today, o.tmr, o.stale);
      var others = (rest[name] || []).filter(function (it) { return shown.indexOf(it) < 0; })
        .sort(function (a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0; });
      if (!shown.length) lines.push('', '✅ Hôm nay không có việc trễ hay tới hạn.');
      if (o.late.length) lines.push('', '🔴 Trễ hạn:'); o.late.forEach(function (it) { lines.push('• ' + label(it)); });
      if (o.today.length) lines.push('', '🟠 Hạn hôm nay:'); o.today.forEach(function (it) { lines.push('• ' + label(it)); });
      if (o.tmr.length) lines.push('', '🟡 Hạn ngày mai:'); o.tmr.forEach(function (it) { lines.push('• ' + label(it)); });
      if (o.stale.length) lines.push('', '⏳ ' + stale + ' ngày chưa cập nhật, việc tới đâu rồi?'); o.stale.forEach(function (it) { lines.push('• ' + label(it)); });
      if (others.length) lines.push('', shown.length ? '📋 Việc khác đang mở:' : '📋 Việc đang mở:'); others.forEach(function (it) { lines.push('• ' + label(it)); });
      lines.push('', 'Gõ /viec để cập nhật trạng thái.');
      out.push({ to: name, kind: 'sang', text: lines.join('\n'), ids: shown.concat(others).map(function (it) { return it.id; }) });
    });
    Object.keys(boss).forEach(function (name) {
      var o = boss[name], lines = ['📋 Việc ' + name + ' đã giao:'];
      if (o.review.length) lines.push('', '🔵 Đang chờ bạn duyệt:'); o.review.forEach(function (it) { lines.push('• ' + label(it) + ' — ' + it.doer); });
      if (o.late.length) lines.push('', '🔴 Đang trễ:'); o.late.forEach(function (it) { lines.push('• ' + label(it) + ' — ' + it.doer); });
      if (o.review.length) lines.push('', 'Gõ /dagiao để duyệt.');
      out.push({ to: name, kind: 'giao', text: lines.join('\n'), ids: o.review.concat(o.late).map(function (it) { return it.id; }) });
    });
    return out;
  }

  /**
   * Tóm tắt cả team mỗi sáng cho trưởng phòng: trễ hạn, hạn hôm nay, hạn mai, chờ duyệt, delay, số việc đang mở của từng người.
   * people: danh sách tên (để hiện cả người chưa có việc). → text
   */
  function team(items, today, people) {
    var g = { late: [], today: [], tmr: [], review: [], wait: [] }, per = {};
    (people || []).forEach(function (p) { per[p] = 0; });
    items.forEach(function (it) {
      if (!OPEN[it.s]) return;
      per[it.doer] = (per[it.doer] || 0) + 1;
      if (it.s === 'review') g.review.push(it);
      else if (it.s === 'wait') g.wait.push(it);
      if (it.s === 'review') return;
      if (it.due && it.due < today) g.late.push(it);
      else if (it.due === today) g.today.push(it);
      else if (it.due === addDays(today, 1)) g.tmr.push(it);
    });
    var lines = ['📊 Tình hình team sáng ' + today.slice(8) + '/' + today.slice(5, 7)];
    function sec(icon, title, arr) {
      if (!arr.length) return;
      lines.push('', icon + ' ' + title + ' (' + arr.length + '):');
      arr.forEach(function (it) { lines.push('• ' + label(it) + ' — ' + it.doer); });
    }
    sec('🔴', 'Trễ hạn', g.late);
    sec('🟠', 'Hạn hôm nay', g.today);
    sec('🟡', 'Hạn ngày mai', g.tmr);
    sec('🔵', 'Chờ duyệt', g.review);
    sec('⏸', 'Delay', g.wait);
    var open = Object.keys(per).reduce(function (n, k) { return n + per[k]; }, 0);
    if (!g.late.length && !g.today.length && !g.tmr.length && !g.review.length && !g.wait.length) lines.push('', open ? '✅ Không có việc trễ hay tới hạn hôm nay, ngày mai.' : '✅ Team chưa có việc nào đang mở.');
    if (open) lines.push('', 'Đang mở ' + open + ' việc: ' + Object.keys(per).filter(function (k) { return per[k]; }).map(function (k) { return k + ' ' + per[k]; }).join(' · '));
    if (g.review.length) lines.push('', 'Gõ /dagiao để duyệt.');
    return lines.join('\n');
  }

  /** Nhắc chiều: việc hạn hôm nay chưa xong / chưa gửi duyệt. */
  function afternoon(items, today) {
    var by = {};
    items.forEach(function (it) { if ((it.s === 'todo' || it.s === 'doing') && it.due === today) (by[it.doer] = by[it.doer] || []).push(it); });
    return Object.keys(by).map(function (name) {
      return { to: name, kind: 'chieu', text: '⏰ ' + name + ' ơi, còn việc hạn hôm nay chưa xong:\n' + by[name].map(function (it) { return '• ' + label(it); }).join('\n') + '\n\nXong thì bấm "Gửi duyệt" hoặc "Xong" nhé. Cần lùi hạn thì bấm "Delay".', ids: by[name].map(function (it) { return it.id; }) };
    });
  }

  /** Tổng kết tuần cho trưởng phòng. */
  function weekly(items, today, people) {
    var from = addDays(today, -6), per = {};
    (people || []).forEach(function (p) { per[p] = { done: 0, open: 0, late: 0 }; });
    items.forEach(function (it) {
      var o = per[it.doer] = per[it.doer] || { done: 0, open: 0, late: 0 };
      if (it.s === 'done' && (it.updated || '').slice(0, 10) >= from) o.done++;
      if (OPEN[it.s]) { o.open++; if (it.due && it.due < today) o.late++; }
    });
    var lines = ['📊 Tổng kết tuần (' + from.slice(8) + '/' + from.slice(5, 7) + ' – ' + today.slice(8) + '/' + today.slice(5, 7) + ')', ''];
    Object.keys(per).forEach(function (n) { var o = per[n]; lines.push(n + ': xong ' + o.done + ' · đang mở ' + o.open + (o.late ? ' · 🔴 trễ ' + o.late : '')); });
    return lines.join('\n');
  }

  /**
   * Nút cho một việc, tùy người xem. Trả về mảng hàng nút [{text, data}] (data ≤ 64 byte).
   * role: 'doer' | 'by' (người giao / trưởng phòng)
   */
  function buttons(it, role) {
    var b = function (text, st) { return { text: text, data: 's:' + it.id + ':' + st }; };
    if (!OPEN[it.s]) return [];
    if (role === 'by' && it.s === 'review') return [[b('✅ Duyệt', 'done'), b('↩️ Trả lại', 'doing')]];
    var self = !it.by || it.by === it.doer;
    var row1 = [b('▶️ Đang làm', 'doing'), self ? b('✅ Xong', 'done') : b('📤 Gửi duyệt', 'review')];
    var row2 = [b('⏸ Delay', 'wait')];
    if (role === 'by') row2.push(b('🗑 Hủy', 'cancel'));
    return [row1, row2];
  }

  /** Ai được đổi trạng thái gì. boss: tên trưởng phòng. */
  function canSet(it, who, st, boss) {
    if (who === boss) return true;
    if (who === it.by) return true;                         // người giao: mọi trạng thái
    if (who !== it.doer) return false;
    if (st === 'cancel') return false;
    if (st === 'done' && it.by && it.by !== it.doer) return false; // phải qua người giao duyệt
    return true;
  }

  function card(it) {
    return '📌 ' + label(it) + '\n👤 ' + it.doer + (it.by && it.by !== it.doer ? ' · giao bởi ' + it.by : '') + (it.khoa ? ' · ' + it.khoa : '') +
      '\nTrạng thái: ' + ST[it.s] + (it.link ? '\n🔗 ' + it.link : '') + (it.note ? '\n📝 ' + it.note : '');
  }

  var api = {
    COLS: COLS, C: C, ST: ST, OPEN: OPEN, noAccent: noAccent, statusOf: statusOf, findPerson: findPerson, parseDue: parseDue, parseAssign: parseAssign,
    addDays: addDays, dayDiff: dayDiff, weekday: weekday, rowToItem: rowToItem, itemToTask: itemToTask, morning: morning, afternoon: afternoon,
    weekly: weekly, team: team, buttons: buttons, canSet: canSet, card: card, label: label
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MktBot = api;
})(this);
