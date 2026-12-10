// TỰ SINH từ src/ bởi scripts/build.mjs — đừng sửa trực tiếp file này.
/* Logic dữ liệu dùng chung giữa trình duyệt (app.js) và máy chủ Apps Script (Ops.gs).
 * © 2026 Phòng Marketing HMSG.
 */
(function (root) {
  'use strict';
  var STATUSES = ['todo', 'doing', 'review', 'wait', 'done', 'cancel'];
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---- Thương hiệu & loại công việc ---- */
  var BRANDS = [
    { id: 'tm', name: 'Tim mạch', short: 'TM', desc: 'Khoa Tim mạch · Trí', color: '#c0392b' },
    { id: 'ntk', name: 'Nội thần kinh', short: 'NTK', desc: 'Khoa Nội thần kinh – Đột quỵ · Trí', color: '#7b4fb8' },
    { id: 'ctch', name: 'Chấn thương chỉnh hình', short: 'CTCH', desc: 'Khoa CTCH · Tiên', color: '#1f8fb0' },
    { id: 'nth', name: 'Ngoại tổng hợp', short: 'NTH', desc: 'Khoa Ngoại tổng hợp · Tiên', color: '#2f9a6a' },
    { id: 'san', name: 'Sản', short: 'SẢN', desc: 'Khoa Sản · CLB tiền sản · Hương', color: '#d0679a' },
    { id: 'th', name: 'Tiêu hóa', short: 'TH', desc: 'Khoa Tiêu hóa · Lợi', color: '#d98e04' },
    { id: 'cc', name: 'Cấp cứu', short: 'CC', desc: 'Khoa Cấp cứu · Ngọc', color: '#e4572e' },
    { id: 'tmh', name: 'Tai mũi họng', short: 'TMH', desc: 'Khoa Tai mũi họng · Tiên', color: '#6b8e23' },
    { id: 'ntq', name: 'Nội tổng hợp', short: 'NỘI TH', desc: 'Khoa Nội tổng hợp · Tiên', color: '#8d6e63' },
    { id: 'ub', name: 'Ung bướu', short: 'UB', desc: 'Khoa Ung bướu · Tiên', color: '#ad1457' },
    { id: 'dd', name: 'Dinh dưỡng', short: 'DD', desc: 'Khoa Dinh dưỡng · Trí', color: '#7cb342' },
    { id: 'chung', name: 'Bệnh viện (chung)', short: 'HMSG', desc: 'Thương hiệu chung, PR, CSR, nội bộ', color: '#5b7393' }
  ];
  var BRAND_RULES = [
    ['ntk', /n[ộo]i\s*th[ầa]n\s*kinh|(^|[^\p{L}])ntk([^\p{L}]|$)|đ[ộo]t\s*qu[ỵy]|stroke|be-?fast|gi[ấa]c\s*ng[ủu]/iu],
    ['tm', /tim\s*m[ạa]ch|(^|[^\p{L}])tavi([^\p{L}]|$)|van\s*tim|t[ạa]o\s*nh[ịi]p|m[ạa]ch\s*v[àa]nh|huy[ếe]t\s*[áa]p|suy\s*tim/iu],
    ['ctch', /ch[ấa]n\s*th[ươu][ơo]ng|ch[ỉi]nh\s*h[ìi]nh|(^|[^\p{L}])ctch([^\p{L}]|$)|kh[ớo]p\s*(g[ốo]i|h[áa]ng)|tho[áa]i\s*h[óo]a|lo[ãa]ng\s*x[ươ][ơo]ng/iu],
    ['nth', /ngo[ạa]i\s*t[ổo]ng\s*h[ợo]p|b[ướư]u\s*gi[áa]p|ph[òo]ng\s*m[ổo]|(^|[^\p{L}])ot7([^\p{L}]|$)/iu],
    ['ub', /ung\s*b[ướư]u|ung\s*th[ưu]|h[óo]a\s*tr[ịi]|x[ạa]\s*tr[ịi]|đa\s*m[ôo]\s*th[ứu]c/iu],
    ['dd', /dinh\s*d[ưu][ỡo]ng/iu],
    ['tmh', /tai\s*m[ũu]i\s*h[ọo]ng|(^|[^\p{L}])tmh([^\p{L}]|$)|vi[êe]m\s*xoang|amidan/iu],
    ['ntq', /n[ộo]i\s*t[ổo]ng\s*h[ợo]p|ti[ểe]u\s*đ[ưu][ờo]ng|đ[ưu][ờo]ng\s*huy[ếe]t|l[ọo]c\s*th[ậa]n|th[ậa]n\s*nh[âa]n\s*t[ạa]o/iu],
    ['san', /(^|[^\p{L}])s[ảa]n([^\p{L}]|$)|ti[ềe]n\s*s[ảa]n|(^|[^\p{L}])lts([^\p{L}]|$)|g[óo]i\s*sinh|thai|m[ẹe]\s*b[ầa]u|nipt|h[ộo]\s*sinh/iu],
    ['th', /ti[êe]u\s*h[óo]a|n[ộo]i\s*soi|d[ạa]\s*d[àa]y|đ[ạa]i\s*tr[àa]ng|(^|[^\p{L}])gan([^\p{L}]|$)|(^|[^\p{L}])hp([^\p{L}]|$)/iu],
    ['cc', /c[ấa]p\s*c[ứu]u|(^|[^\p{L}])115([^\p{L}]|$)|code\s*(đ[ỏo]|xanh)/iu]
  ];
  var DEFAULT_RULES = BRAND_RULES.slice();
  function detectBrand(text) {
    for (var i = 0; i < BRAND_RULES.length; i++) if (BRAND_RULES[i][1].test(text || '')) return BRAND_RULES[i][0];
    return 'chung';
  }
  function kwRegex(list) {
    var parts = list.map(function (k) { return String(k).trim(); }).filter(String).map(function (k) {
      return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*');
    });
    return parts.length ? new RegExp('(^|[^\\p{L}\\d])(' + parts.join('|') + ')(?=[^\\p{L}\\d]|$)', 'iu') : null;
  }
  /** Ô cột "Khoa" trên sheet ("Tim mạch", "Khoa Sản", "CTCH"…) → mã khoa. */
  function brandFromName(v) {
    var x = String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!x) return null;
    for (var i = 0; i < BRANDS.length; i++) {
      var b = BRANDS[i];
      if (x === b.id || x === b.name.toLowerCase() || x === String(b.short).toLowerCase()) return b.id;
    }
    if (/^(chung|nội bộ|hmsg|bệnh viện|công ty)/.test(x)) return 'chung';
    return detectBrand(x);
  }
  /**
   * Cấu hình thương hiệu từ tab "CẤU HÌNH - Thương hiệu".
   * list: [{ id, name, short, desc, color, keywords: [] }]. Mã trùng mặc định mà để trống từ khóa thì giữ quy tắc có sẵn.
   */
  function setBrands(list) {
    if (!list || !list.length) return;
    var defs = {}; BRANDS.forEach(function (b) { defs[b.id] = b; });
    var rules = [], out = [];
    list.forEach(function (c) {
      var id = String(c.id || '').trim().toLowerCase(); if (!id) return;
      var d = defs[id] || {};
      out.push({ id: id, name: c.name || d.name || id, short: c.short || d.short || id.slice(0, 3).toUpperCase(), desc: c.desc || d.desc || '', color: /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : (d.color || '#8a93a6') });
      if (id === 'chung') return;
      /* Từ khóa trên Sheet bổ sung cho quy tắc sẵn có (không thay thế), để không mất nhận diện cũ. */
      var kw = kwRegex((c.keywords || []).concat([c.name || ''])), def = null;
      DEFAULT_RULES.forEach(function (r) { if (r[0] === id) def = r[1]; });
      var re = def && kw ? new RegExp(def.source + '|' + kw.source, 'iu') : (def || kw);
      if (re) rules.push([id, re]);
    });
    if (!out.some(function (b) { return b.id === 'chung'; })) out.push(defs.chung || { id: 'chung', name: 'Chung / nội bộ', short: 'HS', desc: 'Việc chung của công ty', color: '#8a93a6' });
    BRANDS.length = 0; out.forEach(function (b) { BRANDS.push(b); });
    /* Thứ tự ưu tiên nhận diện giữ theo quy tắc mặc định (vd "ung thư gan" → Ung bướu trước Tiêu hóa), khoa mới xếp sau. */
    var pos = function (id) { for (var i = 0; i < DEFAULT_RULES.length; i++) if (DEFAULT_RULES[i][0] === id) return i; return 999; };
    rules.sort(function (a, b) { return pos(a[0]) - pos(b[0]); });
    BRAND_RULES.length = 0; rules.forEach(function (r) { BRAND_RULES.push(r); });
  }
  /** Gán lại thương hiệu cho task chưa được người dùng chọn tay (bm). Trả về true nếu đổi. */
  function redetect(t) {
    if (t.bm) return false;
    var nb = (t.bs && brandFromName(t.bs)) || detectBrand(t.t + ' ' + t.c);
    if (nb === t.b) return false;
    t.b = nb; return true;
  }
  var TYPES = {
    seo: 'Bài viết & ca bệnh', social: 'Facebook & Zalo', video: 'Video', event: 'Sự kiện & Hội nghị', kol: 'Booking KOL',
    ads: 'Digital & Ads', pr: 'PR & Báo chí', design: 'Thiết kế', photo: 'Chụp hình', screen: 'Màn hình BV', other: 'Khác'
  };
  var TYPE_RULES = [
    ['screen', /m[àa]n\s*h[ìi]nh|(^|[^\p{L}])tv([^\p{L}]|$)|led/iu],
    ['event', /h[ộo]i\s*ngh[ịi]|h[ộo]i\s*th[ảa]o|s[ựu]\s*ki[ệe]n|event|workshop|l[ớo]p\s*ti[ềe]n\s*s[ảa]n|clb|(^|[^\p{L}])lts([^\p{L}]|$)|csr|health\s*talk|y[êe]p/iu],
    ['kol', /(^|[^\p{L}])k[oO][lLcC]([^\p{L}]|$)|booking\s*kol|ugc/iu],
    ['ads', /(^|[^\p{L}])ads([^\p{L}]|$)|qu[ảa]ng\s*c[áa]o|zns|broadcast|digital|s[ốo]\s*li[ệe]u|b[áa]o\s*c[áa]o|(^|[^\p{L}])plan([^\p{L}]|$)|google/iu],
    ['pr', /(^|[^\p{L}])pr([^\p{L}]|$)|b[áa]o\s*ch[íi]|htv|vtv|th[ôo]ng\s*c[áa]o|đ[ưu]a\s*tin|mou/iu],
    ['video', /video|quay|dựng|clip|reels?([^\p{L}]|$)|short|livestream|tiktok|youtube/iu],
    ['design', /thi[ếe]t\s*k[ếe]|design|banner|standee|brochure|leaflet|poster|in\s*[ấa]n|posm|backdrop|logo/iu],
    ['photo', /ch[ụu]p|h[ìi]nh\s*[ảa]nh/iu],
    ['seo', /b[àa]i|ca\s*b[ệe]nh|website|seo|g[ặa]p\s*b[áa]c\s*s[ĩi]/iu],
    ['social', /facebook|fanpage|(^|[^\p{L}])fb([^\p{L}]|$)|social|zalo|seeding|page/iu]
  ];
  /** Loại công việc suy từ hạng mục + tên task (ưu tiên hạng mục). */
  /** Định dạng (cột Format của DETAIL CALENDAR) và kênh đăng (dòng Platform): dùng khi hạng mục + tên chưa nói rõ loại việc. */
  var FMT_RULES = [
    ['pr', /^b[áa]o(\s|$)|b[áa]o\s*ch[íi]|(^|[^\p{L}])pr([^\p{L}]|$)/iu],
    ['video', /video|clip|reels?|ph[óo]ng\s*s[ựu]|short|livestream/iu],
    ['social', /photo|picture|[ảa]nh|h[ìi]nh|post|infographic|album/iu]
  ];
  var PLAT_RULES = [
    ['pr', /(^|[^\p{L}])pr([^\p{L}]|$)|b[áa]o\s*ch[íi]/iu],
    ['ads', /zns|ads/iu],
    ['video', /reels?|tiktok|titkok|youtube/iu],
    ['seo', /website|web([^\p{L}]|$)/iu],
    ['social', /face?bo+k|fb|zalo|fanpage/iu]
  ];
  function workType(t) {
    var parts = [t.c || '', t.t || ''];
    for (var p = 0; p < parts.length; p++) {
      for (var i = 0; i < TYPE_RULES.length; i++) if (TYPE_RULES[i][1].test(parts[p])) return TYPE_RULES[i][0];
    }
    var j;
    if (t.fmt) for (j = 0; j < FMT_RULES.length; j++) if (FMT_RULES[j][1].test(t.fmt)) return FMT_RULES[j][0];
    if (t.plat) for (j = 0; j < PLAT_RULES.length; j++) if (PLAT_RULES[j][1].test(t.plat)) return PLAT_RULES[j][0];
    return 'other';
  }
  var CAT_ALIASES = { lts: 'Lớp tiền sản', 'lớp tiền sản': 'Lớp tiền sản', zns: 'Zalo ZNS', ads: 'Ads', hnkh: 'Hội nghị khoa học', bsvv: 'Bác sĩ vui vẻ', tiktok: 'TikTok', social: 'Social', video: 'Video', 'thiết kế': 'Thiết kế', event: 'Sự kiện', 'khác': 'Khác', kol: 'KOL/KOC', koc: 'KOL/KOC', 'kol/koc': 'KOL/KOC', 'koc/kol': 'KOL/KOC', 'quà tặng': 'Quà tặng', 'sàn tmđt': 'Sàn TMĐT', 'hr': 'Nhân sự' };
  /** Chuẩn hóa hạng mục (VIDEO/Video, LIVETREAM, SHOPPE…). Hạng mục là tên thương hiệu thì chuyển thành thương hiệu. */
  function normCat(t) {
    var c = String(t.c || '').replace(/\s+/g, ' ').trim();
    var brandFromCat = /^(hmsg|b[ệe]nh vi[ệe]n)$/i.test(c);
    if (brandFromCat) {
      if (!t.bs) t.bs = c; /* nhớ nguồn thương hiệu để redetect không làm mất */
      if (!t.b) t.b = /hmsg|b[ệe]nh vi[ệe]n/i.test(c) ? 'chung' : detectBrand(c);
      c = TYPES[workType({ c: '', t: t.t })];
      if (c === 'Khác' && t.b !== 'chung') c = 'Khác';
    }
    var low = c.toLowerCase();
    if (CAT_ALIASES[low]) return CAT_ALIASES[low];
    if (c.length > 3 && c === c.toUpperCase() && c !== c.toLowerCase()) return c.charAt(0) + c.slice(1).toLowerCase();
    return c || 'Khác';
  }

  function normTask(t) {
    t = Object.assign({ p: 'Chưa ghi tên', c: 'Khác', t: '', q: null, d: [], s: 'todo', link: null, rec: false, src: '', inf: false }, t);
    if (STATUSES.indexOf(t.s) < 0) t.s = 'todo';
    t.c = normCat(t);
    if (!t.b) t.b = (t.bs && brandFromName(t.bs)) || detectBrand(t.t + ' ' + t.c);
    t.d = (t.d || []).map(Number).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; });
    if (!t.pr) t.pr = 'med';
    if (!t.cm) t.cm = [];
    if (!t.hist) t.hist = [];
    if (typeof t.rev !== 'number') t.rev = 0;
    return t;
  }
  /** Migrate từ v2 (bản artifact cũ) lên v3. v3 thêm: pr, due, rv, cm, hist, grp, step, rev; kpi theo tháng. */
  function migrateState(s) {
    s = s || {};
    var out = { v: 3, months: {}, kpi: s.kpi || {}, ver: s.ver || 0 };
    Object.keys(s.months || {}).forEach(function (k) { out.months[k] = (s.months[k] || []).map(normTask); });
    return out;
  }
  /** Mảng gọn của bản cũ: [id, month, person, category, task, qty, days[], sheetStatus, link, row, inferred] */
  function migrateRef(ref) {
    if (!ref) return { months: {} };
    if (ref.months) { var o = { months: {} }; Object.keys(ref.months).forEach(function (k) { o.months[k] = ref.months[k].map(normTask); }); return o; }
    var out = { months: {} };
    (Array.isArray(ref) ? ref : []).forEach(function (a) {
      var m = a[1];
      (out.months[m] = out.months[m] || []).push(normTask({ id: a[0], p: a[2], c: a[3], t: a[4], q: a[5], d: a[6], s: a[7], link: a[8], src: 'Sheet · dòng ' + a[9], inf: a[10] }));
    });
    return out;
  }

  /** Áp dụng thao tác lên state (dùng chung logic với server Apps Script). */
  function applyOpsLocal(state, ops) {
    var conflicts = [];
    ops.forEach(function (op) {
      var list = state.months[op.m];
      if (op.op === 'month') {
        if (list) { conflicts.push({ op: op, reason: 'Tháng đã tồn tại' }); return; }
        state.months[op.m] = (op.tasks || []).map(function (t) { t = normTask(t); t.rev = 1; return t; });
        return;
      }
      if (op.op === 'dropMonth') { delete state.months[op.m]; return; }
      if (op.op === 'kpi') { state.kpi[op.m] = state.kpi[op.m] || {}; if (op.target == null || op.target === '') delete state.kpi[op.m][op.person]; else state.kpi[op.m][op.person] = +op.target; return; }
      if (!list) { conflicts.push({ op: op, reason: 'Không có tháng ' + op.m }); return; }
      var idx = -1;
      for (var i = 0; i < list.length; i++) if (list[i].id === (op.task ? op.task.id : op.id)) { idx = i; break; }
      if (op.op === 'upsert') {
        var t = normTask(clone(op.task));
        if (idx >= 0) {
          if (op.base != null && list[idx].rev !== op.base) { conflicts.push({ op: op, reason: 'Người khác đã sửa task này', id: t.id }); return; }
          t.rev = (list[idx].rev || 0) + 1; list[idx] = t;
        } else {
          if (op.base != null && op.base > 0) { conflicts.push({ op: op, reason: 'Task đã bị xóa', id: t.id }); return; }
          t.rev = 1;
          if (op.at != null && op.at >= 0 && op.at <= list.length) list.splice(op.at, 0, t); else list.push(t);
        }
      } else if (op.op === 'delete') {
        if (idx < 0) return;
        if (op.base != null && list[idx].rev !== op.base) { conflicts.push({ op: op, reason: 'Người khác đã sửa task này', id: op.id }); return; }
        list.splice(idx, 1);
      }
    });
    state.ver = (state.ver || 0) + 1;
    return conflicts;
  }


  var STOP = ' va la lam cho cua cac len gui toan bo san pham mot nhung voi thang tuan the tu tren gi ', WEAK = ' video shopee tiktok seo facebook bai fanpage ';
  function words(x) {
    return String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
      .replace(/shoppe/g, 'shopee').replace(/hieu qua/g, 'hieuqua').replace(/tien do/g, 'tiendo').replace(/sua rua mat|cleanser|foam/g, 'srm').replace(/\b(up|post)\b/g, 'dang').replace(/catalog(ue)?\b/g, 'cat')
      .split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1 && !/^\d+$/.test(w) && STOP.indexOf(' ' + w + ' ') < 0; });
  }
  /** Chữ trong tên khoa (Tim mạch, Tiêu hóa…): cả tên chỉ tính 0,5 điểm (yếu), để tên khoa không lấn át nội dung việc. */
  function brandWords() {
    var o = {};
    BRANDS.forEach(function (b) { words(b.name + ' ' + b.short + ' ' + b.id).forEach(function (w) { o[w] = 1; }); });
    ['hmsg', 'khoa', 'hoàn', 'mỹ', 'bệnh', 'viện'].forEach(function (w) { o[w] = 1; });
    return o;
  }
  function overlap(a, b, weakOk) {
    var strong = 0, sc = 0, bw = brandWords(), bHit = 0;
    a.forEach(function (w) {
      if (bw[w]) { if (!bHit && b.indexOf(w) >= 0) { bHit = 1; sc += 0.5; } return; }
      var hit = b.some(function (v) { return v === w || (w.length >= 5 && v.length >= 5 && (w.indexOf(v) === 0 || v.indexOf(w) === 0)); });
      if (!hit) return;
      if (WEAK.indexOf(' ' + w + ' ') >= 0) sc += 0.5; else { sc += 1; strong++; }
    });
    return strong || (weakOk && sc >= 1) ? sc : 0;
  }
  /**
   * Gộp các dòng tab "ĐẦU RA" vào việc đã có trong tab tháng để không đếm trùng.
   * Việc có Số lượng (vd "Viết bài SEO" ×2): khớp cùng người + loại việc + thương hiệu (hoặc "chung"), tối đa theo Số lượng.
   * Việc không có Số lượng: cần thêm ít nhất một từ quan trọng trùng tên việc. Không khớp thì thành việc mới.
   */
  function attachOutputs(list, outs) {
    var used = {}, extra = [], cache = {};
    var norm = function (x) { return normTask(JSON.parse(JSON.stringify(x))); };
    (outs || []).forEach(function (o) {
      var on = norm(o), ty = workType(on), ow = words(o.t), best = null, score = 0;
      list.forEach(function (t) {
        if (t.p !== o.p || !/^(Sheet|Tab (Content|Design Order|Workplan))/.test(String(t.src || ''))) return;
        var tn = cache[t.id] || (cache[t.id] = norm(t));
        var br = tn.b === on.b ? 1 : (tn.b === 'chung' || on.b === 'chung') ? 0.5 : -1;
        if (br < 0) return;
        var sameType = workType(tn) === ty, sc;
        if (t.q) {
          if (!sameType || (used[t.id] || 0) >= t.q) return;
          sc = 3 + br + overlap(ow, words(t.t));
        } else {
          var ov = overlap(ow, words(t.t), sameType);
          if (!ov) return;
          sc = ov + br + (sameType ? 0.5 : 0);
        }
        if (sc > score) { score = sc; best = t; }
      });
      if (!best) { extra.push(o); return; }
      used[best.id] = (used[best.id] || 0) + 1;
      best.outs = (best.outs || []).concat([{ t: o.t, link: o.link || null, d: o.d || [], s: o.s, src: o.src, note: o.note || null }]);
      if (!best.link && o.link) best.link = o.link;
      if ((best.q || 1) === 1 && !best.bs && o.bs && cache[best.id].b === 'chung' && on.b !== 'chung') best.bs = o.bs;
    });
    list.forEach(function (t) {
      if (!t.outs) return;
      var cut = t.outs.filter(function (x) { return x.s === 'cancel'; }).length;
      if (cut && t.q) { t.qSheet = t.q; t.q = Math.max(1, t.q - cut); t.outs = t.outs.filter(function (x) { return x.s !== 'cancel'; }); }
      if (!t.outs.length || t.s !== 'todo') return;
      var n = function (st) { return t.outs.filter(function (x) { return x.s === st; }).length; }, done = n('done');
      t.s = done >= (t.q || 1) ? 'done' : (done || n('doing')) ? 'doing' : n('wait') ? 'wait' : n('review') ? 'review' : t.s;
    });
    var post = function (x) { var w = workType(norm(x)); return w === 'seo' || w === 'social'; };
    extra.forEach(function (o) { o.chk = 'missing'; if (o.s === 'done' && !o.link && post(o)) o.noLink = 1; });
    list.forEach(function (t) {
      if (!t.outs) return;
      var n = t.outs.filter(function (x) { return x.s === 'done' && !x.link && post({ c: t.c, t: x.t, p: t.p }); }).length;
      if (n) t.noLink = n;
    });
    list.forEach(function (t) {
      if (!t.outs || !t.q) return;
      if (t.qSheet || t.outs.length < t.q) t.chk = 'diff';
    });
    return list.concat(extra);
  }
  /** Việc trực hằng ngày (trực page, trực sàn…): không tính là bài/đầu ra, không rải lên lịch. */
  function isDaily(t) { return /^\s*(trực|trưc)\s|hằng ngày|hàng ngày|daily/i.test(String((t && t.t) || '')); }
  var api = { isDaily: isDaily, attachOutputs: attachOutputs, setBrands: setBrands, brandFromName: brandFromName, redetect: redetect, BRANDS: BRANDS, TYPES: TYPES, detectBrand: detectBrand, workType: workType, normCat: normCat, normTask: normTask, migrateState: migrateState, migrateRef: migrateRef, applyOps: applyOpsLocal, STATUSES: STATUSES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MktOps = api;
})(this);
