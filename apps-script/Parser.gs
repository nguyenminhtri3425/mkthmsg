// TỰ SINH từ src/ bởi scripts/build.mjs — đừng sửa trực tiếp file này.
/**
 * Parser cho Google Sheet "BÁO CÁO TEAM MARKETING".
 *
 * Dùng chung cho: Node (test, script tạo snapshot) và Google Apps Script (đồng bộ trực tiếp).
 * Không phụ thuộc thư viện nào. Viết theo cú pháp ES2017 để chạy được trên runtime V8 của Apps Script.
 *
 * Đầu vào là một "grid" đã chuẩn hóa:
 *   {
 *     title:  "Tháng 11",
 *     rows:   [[ [giá trị hiển thị, màu nền "FFRRGGBB", hyperlink|null], ... ], ...],
 *     merges: [[startRow, endRow, startCol, endCol], ...]   // 0-based, end không tính (như Sheets API)
 *   }
 *
 * Đầu ra: mảng task theo mô hình dữ liệu v2 (xem README).
 */
(function (root) {
  'use strict';

  var BASE_BG = ['FFFFFFFF', 'FFEFEFEF', 'FFF3F3F3', 'FFC6BBE3', 'FFD9EAD3'];
  var STATUS_COLORS = {
    done: ['FFB6D7A8', 'FF93C47D', 'FF6AA84F'],
    doing: ['FFFFFF00', 'FFFFD966', 'FFFFF2CC'],
    wait: ['FFF4CCCC', 'FFEA9999', 'FFE06666']
  };
  /** Màu dùng khi GHI trạng thái ngược lại vào sheet (màu chính của NOTE). */
  var WRITE_COLORS = { done: 'FFB6D7A8', doing: 'FFFFFF00', wait: 'FFF4CCCC', todo: 'FFFFFFFF', review: 'FFFFF2CC', cancel: 'FFEA9999' };
  /** Thứ tự gán cho các khối cột "Nhân viên" không ghi tên. */
  var UNNAMED_BLOCKS = ['Sỹ Hoàng', 'Minh Thư', 'Chưa ghi tên'];

  function norm(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }
  function lower(s) {
    return norm(s).toLowerCase();
  }
  function cell(grid, r, c) {
    var row = grid.rows[r];
    return (row && row[c]) || ['', 'FFFFFFFF', null];
  }
  function statusOfColor(bg) {
    bg = String(bg || '').toUpperCase();
    for (var k in STATUS_COLORS) if (STATUS_COLORS[k].indexOf(bg) >= 0) return k;
    return null;
  }
  function isBase(bg) {
    return BASE_BG.indexOf(String(bg || '').toUpperCase()) >= 0;
  }

  /** "Tháng 11" -> 11 */
  function monthOfTitle(title) {
    var m = /th[áa]ng\s*(\d{1,2})/i.exec(norm(title));
    return m ? +m[1] : null;
  }

  /** Đọc ngày từ ô dòng ngày: "01/11", "1/11/2026", "2026-11-01" hoặc số serial. Trả về {d, m} hoặc null. */
  function parseDayCell(v) {
    v = norm(v);
    if (!v) return null;
    var m = /^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?$/.exec(v);
    if (m) return { d: +m[1], m: +m[2] };
    m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v);
    if (m) return { d: +m[3], m: +m[2] };
    if (/^\d{5}(\.\d+)?$/.test(v)) {
      var dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 86400000);
      return { d: dt.getUTCDate(), m: dt.getUTCMonth() + 1 };
    }
    return null;
  }

  function daysInMonth(year, month) {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  /**
   * @param {object} grid
   * @param {object} [opts] { year: 2026 }
   * @returns {{month:string, tasks:Array, warnings:Array}}
   */
  function parseMonthSheet(grid, opts) {
    opts = opts || {};
    var year = opts.year || 2026;
    var month = monthOfTitle(grid.title);
    var warnings = [];
    if (!month) throw new Error('Không nhận ra tháng từ tên tab: ' + grid.title);
    var key = year + '-' + (month < 10 ? '0' : '') + month;
    var dim = daysInMonth(year, month);

    // 1) Dòng header: dòng đầu tiên có "Nhân viên" ở cột A.
    var hdr = -1;
    for (var r = 0; r < Math.min(grid.rows.length, 10); r++) {
      if (lower(cell(grid, r, 0)[0]) === 'nhân viên') { hdr = r; break; }
    }
    if (hdr < 0) throw new Error('Không thấy dòng header "Nhân viên" trong ' + grid.title);

    // 2) Cột theo tên header (Tháng 9, 10 có thêm cột LƯU Ý nên lệch 1 cột).
    var col = { person: 0, cat: 1, task: 2, qty: 3, note: -1, brand: -1 };
    var hrow = grid.rows[hdr] || [];
    for (var c = 0; c < Math.min(hrow.length, 10); c++) {
      var h = lower(hrow[c][0]);
      if (h.indexOf('danh mục') === 0) col.cat = c;
      else if (h === 'chi tiết') col.task = c;
      else if (h === 'số lượng') col.qty = c;
      else if (h === 'lưu ý') col.note = c;
      else if (/^(thương hiệu|brand)/.test(h)) col.brand = c;
    }

    // 3) Cột ngày: dòng ngay dưới header. Ưu tiên các ô có tháng = tháng của tab
    //    (Tháng 10 có vài ô ghi nhầm tháng 9). Nếu không ô nào khớp, lấy số ngày và sửa tháng theo tab.
    var dayCols = [];
    var dayRow = hdr + 1;
    var drow = grid.rows[dayRow] || [];
    var parsed = [];
    for (c = Math.max(col.task, col.brand, col.qty, col.note) + 1; c < drow.length; c++) {
      var pd = parseDayCell(drow[c][0]);
      if (pd && pd.d >= 1 && pd.d <= 31) parsed.push({ c: c, d: pd.d, m: pd.m });
    }
    var matching = parsed.filter(function (p) { return p.m === month; });
    if (matching.length) {
      if (matching.length < parsed.length) warnings.push('Bỏ qua ' + (parsed.length - matching.length) + ' cột ngày ghi nhầm tháng');
      dayCols = matching;
    } else if (parsed.length) {
      warnings.push('Dòng ngày ghi sai tháng, đã sửa theo tên tab');
      dayCols = parsed;
    }
    dayCols = dayCols.filter(function (p) { return p.d <= dim; });
    var firstDataRow = dayCols.length ? dayRow + 1 : hdr + 1;

    // 4) Ô gộp ở cột A: map dòng -> [startRow, value].
    var mergeA = {};
    (grid.merges || []).forEach(function (m) {
      if (m[2] <= col.person && m[3] > col.person) {
        for (var rr = m[0]; rr < m[1]; rr++) mergeA[rr] = m[0];
      }
    });

    var tasks = [];
    var curPerson = null;
    var curInferred = false;
    var curBlockStart = null;
    var unnamedIdx = 0;
    var curCat = '';

    for (r = firstDataRow; r < grid.rows.length; r++) {
      var a = norm(cell(grid, r, col.person)[0]);
      var b = norm(cell(grid, r, col.cat)[0]);
      var t = norm(cell(grid, r, col.task)[0]);
      var rowText = lower(a + ' ' + b + ' ' + t);

      if (/^note\s*:?/.test(lower(a)) || /^note\s*:/.test(lower(b)) || /^note\s*:/.test(lower(t))) break;
      if (lower(a) === 'nhân viên' || lower(t) === 'chi tiết') { curCat = ''; continue; } // header lặp

      // Xác định khối người.
      var blockStart = mergeA.hasOwnProperty(r) ? mergeA[r] : (a ? r : null);
      if (a) {
        curPerson = a; curInferred = false; curBlockStart = blockStart; curCat = '';
      } else if (blockStart !== null && blockStart !== curBlockStart) {
        var topVal = norm(cell(grid, blockStart, col.person)[0]);
        if (topVal) { curPerson = topVal; curInferred = false; curCat = ''; }
        else if (curInferred && curBlockStart === -1 && blockStart === r) {
          // Khối không tên bắt đầu bằng vài dòng lẻ (không gộp) rồi mới tới ô gộp trống: vẫn là cùng một khối.
        } else { curPerson = UNNAMED_BLOCKS[Math.min(unnamedIdx++, UNNAMED_BLOCKS.length - 1)]; curInferred = true; curCat = ''; }
        curBlockStart = blockStart;
      } else if (curPerson === null) {
        curPerson = UNNAMED_BLOCKS[Math.min(unnamedIdx++, UNNAMED_BLOCKS.length - 1)];
        curInferred = true; curBlockStart = -1;
      }

      if (b) curCat = b;
      if (!t) continue;

      var taskCell = cell(grid, r, col.task);
      var days = [];
      var dayStatus = null;
      dayCols.forEach(function (p) {
        var cc = cell(grid, r, p.c);
        var has = norm(cc[0]) !== '' || !isBase(cc[1]);
        if (has && days.indexOf(p.d) < 0) days.push(p.d);
        var st = statusOfColor(cc[1]);
        if (st) dayStatus = st; // giữ màu trạng thái của ngày muộn nhất
      });
      days.sort(function (x, y) { return x - y; });
      var sheetStatus = statusOfColor(taskCell[1]) || dayStatus || 'todo';

      var qtyRaw = norm(cell(grid, r, col.qty)[0]).replace(',', '.');
      var qty = qtyRaw !== '' && !isNaN(+qtyRaw) ? +qtyRaw : null;
      var link = taskCell[2] || null;
      if (!link) {
        var lm = /(https?:\/\/\S+)/.exec(t);
        if (lm) link = lm[1];
      }
      var note = col.note >= 0 ? norm(cell(grid, r, col.note)[0]) : '';
      var bs = col.brand >= 0 ? norm(cell(grid, r, col.brand)[0]) : '';

      var task = {
        id: key + '-r' + (r + 1),
        p: curPerson,
        c: curCat || 'Khác',
        t: t,
        q: qty,
        d: days,
        s: sheetStatus,
        link: link,
        rec: false,
        src: 'Sheet ' + norm(grid.title) + ' · dòng ' + (r + 1),
        row: r + 1,
        inf: curInferred
      };
      if (note) task.note = note;
      if (bs) task.bs = bs;
      tasks.push(task);
      void rowText;
    }
    return { month: key, tasks: tasks, warnings: warnings, dayCols: dayCols.length };
  }

  /** Chuyển response của spreadsheets.get (includeGridData) thành grid chuẩn hóa. */
  function gridFromApiSheet(sheet) {
    function hx(c) {
      if (!c) return 'FFFFFFFF';
      function f(k) { var v = Math.round((c[k] || 0) * 255).toString(16).toUpperCase(); return v.length < 2 ? '0' + v : v; }
      return 'FF' + f('red') + f('green') + f('blue');
    }
    var data = (sheet.data && sheet.data[0]) || {};
    var rows = (data.rowData || []).map(function (r) {
      return (r.values || []).map(function (v) {
        var bg = v.effectiveFormat && (v.effectiveFormat.backgroundColor || (v.effectiveFormat.backgroundColorStyle || {}).rgbColor);
        return [v.formattedValue || '', hx(bg), v.hyperlink || null];
      });
    });
    var merges = (sheet.merges || []).map(function (m) {
      return [m.startRowIndex || 0, m.endRowIndex || 0, m.startColumnIndex || 0, m.endColumnIndex || 0];
    });
    return { title: sheet.properties && sheet.properties.title, rows: rows, merges: merges };
  }

  /* ---- Tab phụ: KPI Năm & Hoa hồng doanh số ---- */
  function sv(grid, r, c) {
    var row = grid[r]; if (!row) return '';
    var x = row[c]; if (x == null) return '';
    if (Array.isArray(x)) x = x[0];
    return String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
  }
  function rowLen(grid, r) { return grid[r] ? grid[r].length : 0; }
  /** "22.240.000 đ" → 22240000; "12" → 12; "" → null */
  function num(v) {
    v = String(v == null ? '' : v).replace(/[^0-9,.\-]/g, '');
    if (!v) return null;
    if (/^\d{1,3}([.,]\d{3})+$/.test(v)) v = v.replace(/[.,]/g, '');
    else v = v.replace(',', '.');
    var n = parseFloat(v); return isNaN(n) ? null : n;
  }
  /** Tab "KPI Năm": các bảng phụ bắt đầu bằng ô "Phân loại", mỗi bảng thuộc một nhân viên. */
  function parseKpiYear(grid) {
    var names = {}, out = [], r, c;
    for (r = 0; r < grid.length; r++) { var n0 = sv(grid, r, 0); if (n0 && n0.split(' ').length <= 3 && !/nhân viên|báo cáo/i.test(n0)) names[n0] = 1; }
    var heads = [];
    for (r = 0; r < grid.length; r++) for (c = 0; c < rowLen(grid, r); c++) if (/^phân loại$/i.test(sv(grid, r, c))) { heads.push({ r: r, c: c }); break; }
    heads.forEach(function (h, hi) {
      var end = hi + 1 < heads.length ? heads[hi + 1].r : grid.length;
      var col = { label: h.c }, cc;
      for (cc = h.c + 1; cc < rowLen(grid, h.r); cc++) {
        var t = sv(grid, h.r, cc).toLowerCase();
        if (col.prev == null && /2025/.test(t)) col.prev = cc;
        else if (col.cur == null && /hiện tại/.test(t)) col.cur = cc;
        else if (col.kpi == null && /^kpi/.test(t)) col.kpi = cc;
        else if (col.cost == null && /chi phí/.test(t)) col.cost = cc;
        else if (col.eff == null && /hiệu quả/.test(t)) col.eff = cc;
      }
      for (cc = 0; cc < h.c; cc++) if (/^hạng mục$/i.test(sv(grid, h.r, cc))) col.grp = cc;
      var person = '';
      for (var rr = h.r; rr <= Math.min(h.r + 2, end - 1) && !person; rr++)
        for (cc = 0; cc < rowLen(grid, rr); cc++) if (names[sv(grid, rr, cc)]) { person = sv(grid, rr, cc); break; }
      var block = { person: person || 'Chưa ghi tên', rows: [], total: null }, idx = 0, grp = '';
      for (rr = h.r + 1; rr < end; rr++) {
        var prev = num(sv(grid, rr, col.prev)), cur = num(sv(grid, rr, col.cur)), kpi = num(sv(grid, rr, col.kpi));
        if (col.grp != null && sv(grid, rr, col.grp)) grp = sv(grid, rr, col.grp);
        if (prev == null && cur == null && kpi == null) continue;
        var label = sv(grid, rr, col.label);
        var item = { label: label, grp: grp, prev: prev, cur: cur, kpi: kpi, cost: col.cost != null ? num(sv(grid, rr, col.cost)) : null, eff: col.eff != null ? sv(grid, rr, col.eff) : '' };
        if (/^total$|^tổng/i.test(label)) { block.total = item; break; }
        idx++; if (!label) { item.label = 'Mục ' + idx; item.unnamed = true; block.unnamed = (block.unnamed || 0) + 1; }
        block.rows.push(item);
      }
      if (!block.total) block.total = block.rows.reduce(function (a, x) { a.prev += x.prev || 0; a.cur += x.cur || 0; a.kpi += x.kpi || 0; return a; }, { label: 'Tổng', prev: 0, cur: 0, kpi: 0 });
      block.total.cost = block.rows.reduce(function (a, x) { return a + (x.cost || 0); }, 0);
      if (block.rows.length) out.push(block);
    });
    return out;
  }
  /** Tab "Hoa hồng DS": tháng/ngày/khách là ô gộp → mang giá trị xuống. */
  function parseCommission(grid) {
    var h = -1, col = {}, r, c;
    for (r = 0; r < grid.length && h < 0; r++) for (c = 0; c < rowLen(grid, r); c++) if (/tên sản phẩm/i.test(sv(grid, r, c))) { h = r; break; }
    if (h < 0) return [];
    for (c = 0; c < rowLen(grid, h); c++) {
      var t = sv(grid, h, c).toLowerCase();
      if (/hạng mục|tháng/.test(t)) col.month = c; else if (/^ngày/.test(t)) col.date = c; else if (/tên sản phẩm/.test(t)) col.product = c;
      else if (/số lượng/.test(t)) col.qty = c; else if (/giá|thành tiền/.test(t)) col.price = c; else if (/khách/.test(t)) col.customer = c;
      else if (/^(người|nhân viên)/.test(t)) col.person = c; else if (/^kênh/.test(t)) col.channel = c;
    }
    var out = [], month = '', date = '', cust = '';
    for (r = h + 1; r < grid.length; r++) {
      if (col.month != null && sv(grid, r, col.month)) month = sv(grid, r, col.month);
      if (col.date != null && sv(grid, r, col.date)) { date = sv(grid, r, col.date); cust = ''; }
      if (col.customer != null && sv(grid, r, col.customer)) cust = sv(grid, r, col.customer);
      var prod = sv(grid, r, col.product);
      if (!prod) continue;
      var qty = num(sv(grid, r, col.qty)); if (qty == null) qty = 1;
      var price = num(sv(grid, r, col.price)) || 0;
      var row = { month: month, date: date, product: prod, qty: qty, price: price, amount: qty * price, customer: cust };
      if (col.person != null && sv(grid, r, col.person)) row.person = sv(grid, r, col.person);
      if (col.channel != null && sv(grid, r, col.channel)) row.channel = sv(grid, r, col.channel);
      out.push(row);
    }
    return out;
  }

  /* ---- Tab cấu hình "CẤU HÌNH - …" (người dùng tự điền) ---- */
  function lowerNoSpace(v) { return String(v || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  /** Đọc bảng theo tiêu đề. spec: { key: /regex tiêu đề/ }. Header = dòng đầu tiên khớp từ 2 cột trở lên. */
  function readTable(grid, spec) {
    var keys = Object.keys(spec), h = -1, col = {}, r, c;
    for (r = 0; r < Math.min(grid.length, 15) && h < 0; r++) {
      var found = {};
      for (c = 0; c < rowLen(grid, r); c++) { var t = lowerNoSpace(sv(grid, r, c)); keys.forEach(function (k) { if (found[k] == null && t && spec[k].test(t)) found[k] = c; }); }
      if (Object.keys(found).length >= 2) { h = r; col = found; }
    }
    if (h < 0) return [];
    var out = [];
    for (r = h + 1; r < grid.length; r++) {
      var o = {}, any = false;
      keys.forEach(function (k) { o[k] = col[k] == null ? '' : sv(grid, r, col[k]); if (o[k]) any = true; });
      if (any && !/^(vd|ví dụ)\b/i.test(o[keys[0]])) { o._r = r + 1; out.push(o); }
    }
    return out;
  }
  /** Link ảnh Drive (…/file/d/ID/…, ?id=ID) → { id }; link ảnh khác → { url }; trống → null. */
  function imageRef(v) {
    v = String(v || '').trim(); if (!v) return null;
    var m = /\/d\/([\w-]{20,})/.exec(v) || /[?&]id=([\w-]{20,})/.exec(v) || /^([\w-]{25,})$/.exec(v);
    if (m) return { id: m[1] };
    return /^https:\/\//i.test(v) ? { url: v } : null;
  }
  function splitList(v, re) { return String(v || '').split(re || /[,;\n]+/).map(function (x) { return x.trim(); }).filter(String); }
  /** "12/2026", "Tháng 12/2026", "T12/2026", "2026-12" → "2026-12" */
  function monthKey(v, year) {
    v = String(v || '').trim(); var m;
    if ((m = /^(\d{4})-(\d{1,2})$/.exec(v))) return m[1] + '-' + ('0' + m[2]).slice(-2);
    if ((m = /(\d{1,2})\s*[\/.\-]\s*(\d{4})/.exec(v))) return m[2] + '-' + ('0' + m[1]).slice(-2);
    if ((m = /^(?:th[áa]ng|t)?\s*(\d{1,2})$/i.exec(v))) return (year || 2026) + '-' + ('0' + m[1]).slice(-2);
    return null;
  }
  function yes(v) { return !/^(không|khong|no|0|nghỉ|nghi|false)$/i.test(String(v || '').trim()); }
  function parseConfig(kind, grid, opts) {
    opts = opts || {};
    if (kind === 'people') return readTable(grid, {
      name: /^(tên|họ tên|nhân viên)/, title: /^vị trí|^chức danh/, desc: /^mô tả/, active: /^(còn làm|hoạt động)/,
      todo: /^nhãn.*chưa/, doing: /^nhãn.*đang/, review: /^nhãn.*duyệt/, wait: /^nhãn.*delay/, done: /^nhãn.*xong/,
      outputs: /^đầu ra/, wf: /^mẫu quy trình|^quy trình/, photo: /^(ảnh|hình)/, alias: /^bí danh|^tên gọi khác/, email: /^email/, tg: /^telegram/, khoa: /^khoa/
    }).filter(function (o) { return o.name; }).map(function (o) {
      return { name: o.name, title: o.title, desc: o.desc, active: yes(o.active), labels: { todo: o.todo, doing: o.doing, review: o.review, wait: o.wait, done: o.done },
        outputs: splitList(o.outputs), wf: splitList(o.wf), photo: imageRef(o.photo), alias: splitList(o.alias), khoa: splitList(o.khoa) };
    });
    if (kind === 'brands') return readTable(grid, { id: /^mã/, name: /^tên/, short: /^viết tắt|^ký hiệu/, desc: /^mô tả|^ngành/, color: /^màu/, keywords: /^từ khóa/ })
      .filter(function (o) { return o.id || o.name; }).map(function (o) {
        return { id: (o.id || o.name).toLowerCase().replace(/[^a-z0-9]+/g, '') || o.name, name: o.name || o.id, short: o.short, desc: o.desc, color: o.color, keywords: splitList(o.keywords) };
      });
    if (kind === 'workflows') return readTable(grid, { id: /^mã/, name: /^tên/, cat: /^hạng mục|^danh mục/, steps: /^các bước|^bước/ })
      .filter(function (o) { return o.name && o.steps; }).map(function (o) {
        return { id: (o.id || o.name).toLowerCase().replace(/\s+/g, '-'), name: o.name, cat: o.cat || 'Khác', steps: splitList(o.steps, /\s*(?:→|->|>|;|\n)\s*/) };
      });
    if (kind === 'kpi') return readTable(grid, { month: /^tháng/, person: /^(nhân viên|tên|người)/, type: /^loại/, brand: /^(thương hiệu|khoa)/, target: /^mục tiêu|^kpi|^chỉ tiêu/ })
      .map(function (o) { return { m: monthKey(o.month, opts.year), p: o.person, type: o.type, brand: o.brand, target: num(o.target) }; })
      .filter(function (o) { return o.m && o.p && o.target != null; });
    if (kind === 'orders') return readTable(grid, {
      date: /^ngày/, person: /^(người|nhân viên)/, channel: /^kênh/, brand: /^thương hiệu/, product: /^(sản phẩm|tên sản phẩm)/,
      qty: /^số lượng/, amount: /^(doanh số|thành tiền|giá trị)/, customer: /^khách/, note: /^ghi chú/
    }).map(function (o) {
      var day = parseDayCell(o.date);
      if (!day || !o.person) return null;
      var y = (String(o.date).match(/(\d{4})/) || [])[1] || opts.year || 2026;
      return { m: y + '-' + ('0' + day.m).slice(-2), d: day.d, p: o.person, ch: o.channel || 'Khác', b: o.brand || '', product: o.product || '', qty: num(o.qty), amount: num(o.amount) || 0, customer: o.customer || '', note: o.note || '', r: o._r };
    }).filter(Boolean);
    if (kind === 'orderTotals') return readTable(grid, {
      month: /^tháng/, person: /^(người|nhân viên)/, channel: /^kênh/, n: /^số đơn/, amount: /^(doanh số|thành tiền)/, note: /^ghi chú/
    }).map(function (o) {
      var m = monthKey(o.month, opts.year), n = num(o.n), a = num(o.amount);
      if (!m || !o.person || (n == null && a == null)) return null;
      return { m: m, p: o.person, ch: o.channel || 'Khác', n: n, amount: a, note: o.note || '', r: o._r };
    }).filter(Boolean);
    if (kind === 'prices') return readTable(grid, {
      brand: /^thương hiệu/, line: /^dòng|^nhóm/, name: /^(tên sản phẩm|sản phẩm|tên)/, size: /^dung tích|^quy cách|^size/,
      price: /^giá/, img: /^(hình|ảnh|link hình|link ảnh)/, note: /^ghi chú/, upd: /^(ngày )?cập nhật/
    }).filter(function (o) { return o.name; }).map(function (o) {
      return { b: o.brand || '', line: o.line || '', name: o.name, size: o.size || '', price: num(o.price), img: imageRef(o.img), note: o.note || '', upd: o.upd || '', r: o._r };
    });
    if (kind === 'outputs') return readTable(grid, {
      month: /^tháng/, date: /^ngày/, person: /^(người|nhân viên)/, brand: /^(thương hiệu|khoa)/, type: /^loại/,
      title: /^(nội dung|tên|tiêu đề)/, link: /^link/, status: /^trạng thái/, note: /^ghi chú/
    }).map(function (o) {
      var day = parseDayCell(o.date), m = monthKey(o.month, opts.year) || (day ? (opts.year || 2026) + '-' + ('0' + day.m).slice(-2) : null);
      if (!m || !o.person) return null;
      var st = String(o.status || '').toLowerCase();
      var s = /hủy|huỷ/.test(st) ? 'cancel' : /^(đang )?chờ|pending|tạm dừng|hoãn/.test(st) ? 'wait' : /^chưa/.test(st) ? 'todo' : /đã|xong|done|đăng|^up/.test(st) ? 'done' : /chờ|delay|hoãn|pending|tạm dừng/.test(st) ? 'wait' : /duyệt/.test(st) ? 'review' : /đang/.test(st) ? 'doing' : st ? 'todo' : (o.link ? 'done' : 'todo');
      var t = { id: m + '-o' + o._r, p: o.person, c: o.type || 'Khác', t: o.title || ((o.type || 'Việc') + (o.brand ? ' ' + o.brand : '') + (o.date ? ' ' + o.date : '')),
        q: null, d: day && +m.slice(5) === day.m ? [day.d] : [], s: s, link: /^https?:\/\//i.test(o.link || '') ? o.link : null, rec: false,
        src: 'Tab ĐẦU RA · dòng ' + o._r, inf: false, row: null };
      if (o.brand) t.bs = o.brand;
      if (o.note) t.note = o.note;
      if (/quan trọng|gấp|ưu tiên/i.test((o.note || '') + ' ' + (o.status || ''))) t.pr = 'high';
      return { m: m, task: t };
    }).filter(Boolean);
    return [];
  }

  /* ================================================================
   * HMSG: tab "Content MMYY", "Design Order", "Workplan" (chỉ đọc).
   * Tất cả nhận lưới giá trị hiển thị (mảng 2 chiều chuỗi), giống getDisplayValues().
   * ================================================================ */
  function vs(g, r, c) { var row = g[r]; var v = row ? row[c] : ''; if (v && typeof v === 'object') v = v[0]; return String(v == null ? '' : v).replace(/ /g, ' ').trim(); }
  function noAccent(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); }
  var TEAM = ['Linh', 'Trí', 'Tiên', 'Hương', 'Lợi', 'Ngọc', 'Diệu', 'Bảo'];
  var PERSON_ALIASES = { 'nhat tien': 'Tiên', 'trii': 'Trí' };
  /** "chị Lợi", "Chj Lợi", "Tri", "Nhật Tiên" → tên chuẩn trong team; người ngoài team giữ nguyên (viết hoa chữ đầu). */
  function personName(raw, opts) {
    var x = String(raw || '').replace(/[\s.:]+$/g, '').replace(/\s+/g, ' ').trim();
    if (!x) return '';
    var key = noAccent(x).toLowerCase().replace(/^(anh|chi|chj|ch|c|a|em|bs|bac si)\.?\s+/, '').trim();
    var al = (opts && opts.aliases) || {};
    for (var k in al) if (noAccent(k).toLowerCase() === key) return al[k];
    if (PERSON_ALIASES[key]) return PERSON_ALIASES[key];
    var team = (opts && opts.people) || TEAM;
    for (var i = 0; i < team.length; i++) if (noAccent(team[i]).toLowerCase() === key) return team[i];
    var bare = x.replace(/^(anh|chị|chi|chj|c|a|em)\.?\s+/i, '');
    return bare.charAt(0).toUpperCase() + bare.slice(1);
  }
  function isTeam(name, opts) { return ((opts && opts.people) || TEAM).indexOf(name) >= 0; }
  /** Tag đầu ô "[Tiên/Hương] …", "[Lợi - Trí] …" → { p, with[], labels[], rest }. */
  function splitTags(text, opts) {
    var rest = String(text || '').trim(), tags = [];
    var m;
    while ((m = /^\[([^\]]{1,40})\]\s*/.exec(rest))) { tags.push(m[1].trim()); rest = rest.slice(m[0].length); }
    var names = [], labels = [];
    tags.forEach(function (tg) {
      var parts = tg.split(/\s*(?:\/|,|&|\s-\s|\s–\s|-(?=\s*[A-ZĐÀ-Ỹ]))\s*/);
      var ppl = parts.map(function (x) { return personName(x, opts); });
      var anyTeam = ppl.some(function (x) { return isTeam(x, opts); });
      var looksName = parts.every(function (x) { return /^\s*(anh|chị|chi|chj|c)?\s*[A-ZĐÀ-Ỹa-zđà-ỹ]+( [A-ZĐÀ-Ỹa-zđà-ỹ]+)?\s*$/.test(x) && x.length <= 14; });
      if (anyTeam || (looksName && !names.length && parts.length <= 3 && !/\d/.test(tg) && tg === tg.replace(/[A-Z]{3,}/, ''))) names = names.concat(ppl); else labels.push(tg);
    });
    var team = names.filter(function (x) { return isTeam(x, opts); });
    var p = team[0] || names[0] || '';
    return { p: p, with: names.filter(function (x) { return x !== p; }), labels: labels, rest: rest };
  }
  /** Trạng thái từ chữ (Done, Delayed, Pendding, Trình ký, Đã đăng…). */
  function statusOfText(v, link) {
    var x = noAccent(v).toLowerCase().trim();
    if (!x) return link ? 'done' : null;
    if (/huy|cancel/.test(x)) return 'cancel';
    if (/^(1|done|xong|da dang|dang roi|hoan (tat|thanh)|da (xong|in|giao|tra)|ok)\b/.test(x) || /\bdone\b|da dang/.test(x)) return 'done';
    if (/trinh k|cho duyet|chua duyet|gui (bs|bac si|chuyen mon)|review/.test(x)) return 'review';
    if (/delay|pend|cho\b|^cho|hoan|de sau|de nam sau|doi lich|tam dung/.test(x)) return 'wait';
    if (/on ?going|on ?track|doing|dang/.test(x)) return 'doing';
    if (/^(0|chua|todo|ke hoach|plan|binh thuong|gap)/.test(x)) return 'todo';
    return null;
  }
  /** Đọc ngày lỏng: "12/1/2026", "2026-12-01", "1/12", số serial. hintM để phân biệt d/m với m/d. */
  function looseDate(v, hintY, hintM) {
    v = String(v || '').trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v);
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    m = /^(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?/.exec(v);
    if (m) {
      var a = +m[1], b = +m[2], y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : hintY;
      var dm = { y: y, m: b, d: a }, md = { y: y, m: a, d: b };
      if (b > 12) return md;
      if (a > 12) return dm;
      if (hintM) {
        var near = function (o) { var dd = Math.abs(o.m - hintM); return Math.min(dd, 12 - dd); };
        if (near(md) < near(dm)) return md;
      }
      return dm;
    }
    if (/^\d{5}(\.\d+)?$/.test(v)) { var dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 86400000); return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() }; }
    return null;
  }
  function mk(y, m) { return y + '-' + ('0' + m).slice(-2); }
  /** "Content 1226", "Content Calendar - 0126" → "2026-12". "PT Content…" không phải lịch. */
  function contentMonthOfTitle(title) {
    var t = String(title || '').trim();
    if (!/^content\b/i.test(t)) return null;
    var m = /(\d{2})(\d{2})\s*$/.exec(t);
    if (!m || +m[1] < 1 || +m[1] > 12) return null;
    return mk(2000 + +m[2], +m[1]);
  }
  var WEEKDAY = /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|thứ\s*\d|t[2-7]|cn|chủ nhật)$/i;
  function words(s) { return noAccent(s).toLowerCase().replace(/\[[^\]]*\]/g, ' ').split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1 && !STOP[w]; }); }
  var STOP = { va: 1, cua: 1, cho: 1, voi: 1, tai: 1, la: 1, the: 1, nhung: 1, cac: 1, mot: 1, trong: 1, khi: 1, bv: 1, hmsg: 1, hoan: 1, my: 1, sai: 1, gon: 1, benh: 1, vien: 1, bai: 1, post: 1, video: 1 };
  function sim(a, b) {
    var A = words(a), B = words(b); if (!A.length || !B.length) return 0;
    var set = {}; B.forEach(function (w) { set[w] = 1; });
    var n = A.filter(function (w) { return set[w]; }).length;
    return n / Math.min(A.length, B.length);
  }

  /**
   * Tab "Content MMYY": OVERALL CALENDAR (kế hoạch theo tuần) + DETAIL CALENDAR (bài đã đăng, link, số liệu).
   * @returns {{month, tasks, events, warnings}}
   */
  function parseContentSheet(g, opts) {
    opts = opts || {};
    var key = opts.month || contentMonthOfTitle(opts.title || '');
    var warnings = [], tasks = [], events = [];
    if (!key) return { month: null, tasks: tasks, events: events, warnings: ['Không đọc được tháng từ tên tab'] };
    var Y = +key.slice(0, 4), M = +key.slice(5);
    var r, c, cal = -1, det = -1;
    for (r = 0; r < g.length; r++) {
      var a = vs(g, r, 0).toUpperCase();
      if (cal < 0 && a === 'OVERALL CALENDAR') cal = r;
      if (det < 0 && a === 'DETAIL CALENDAR') det = r;
    }
    // ---- Lịch tổng
    if (cal >= 0) {
      var cols = [];
      for (c = 1; c < (g[cal] || []).length; c++) if (WEEKDAY.test(vs(g, cal, c))) cols.push(c);
      var colDate = {}, prev = null, cm = null, cy = Y, end = det >= 0 ? det : g.length;
      for (r = cal + 1; r < end; r++) {
        var lab = vs(g, r, 0).toLowerCase();
        if (!lab) {
          // dòng ngày: các ô có số ngày đầu
          var any = false;
          cols.forEach(function (cc) {
            var v = vs(g, r, cc); if (!v) { colDate[cc] = null; return; }
            var lead = /^(\d{1,2}(?:[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?)?|\d{4}-\d{1,2}-\d{1,2})\s*(?:[-–:]\s*|\n|$)([\s\S]*)$/.exec(v);
            if (!lead) { colDate[cc] = null; return; }
            any = true;
            var dt = /[\/.\-]/.test(lead[1]) ? looseDate(lead[1], cy, cm || M) : null;
            var d = dt ? dt.d : +lead[1];
            if (dt) { cm = dt.m; cy = dt.y; }
            else {
              if (cm == null) cm = d > 20 ? (M === 1 ? 12 : M - 1) : M, cy = d > 20 && M === 1 ? Y - 1 : Y;
              else if (prev != null && d < prev) { cm = cm === 12 ? 1 : cm + 1; if (cm === 1) cy++; }
            }
            prev = d;
            colDate[cc] = { y: cy, m: cm, d: d };
            var ev = String(lead[2] || '').split(/\n|\|/).map(function (x) { return x.replace(/^\s*-\s*/, '').trim(); }).filter(Boolean);
            if (mk(cy, cm) === key) ev.forEach(function (e) { events.push({ d: d, t: e }); });
          });
          if (!any) colDate = {};
          continue;
        }
        if (!/^content/.test(lab)) continue;
        var plat = /^platform/.test(vs(g, r + 1, 0).toLowerCase()) ? r + 1 : -1;
        cols.forEach(function (cc) {
          var v = vs(g, r, cc), dt = colDate[cc];
          if (!v || !dt || mk(dt.y, dt.m) !== key) return;
          v.split(/\n(?=\s*\[)/).forEach(function (one, k) {
            one = one.trim(); if (!one) return;
            var tg = splitTags(one, opts);
            var title = tg.rest.replace(/\s*>>.*$/s, '').trim() || one;
            var note = (/>>\s*(.*)$/s.exec(tg.rest) || [])[1] || '';
            var s = statusOfText(note) === 'wait' || /để sau|để năm sau|hoãn|dời/i.test(note) ? 'wait' : /hủy|cancel/i.test(note) ? 'cancel' : 'todo';
            var t = { id: key + '-c' + (r + 1) + '-' + cc + (k ? '-' + k : ''), p: tg.p || 'Chưa ghi tên', c: 'Nội dung', t: (tg.labels.length ? '[' + tg.labels.join('] [') + '] ' : '') + title,
              q: null, d: [dt.d], s: s, link: null, rec: false, src: 'Tab ' + (opts.title || 'Content') + ' · lịch tổng · dòng ' + (r + 1), row: r + 1, inf: !tg.p };
            if (tg.with.length) t.with = tg.with;
            if (note) t.note = note.trim();
            if (plat >= 0 && vs(g, plat, cc)) t.plat = vs(g, plat, cc);
            tasks.push(t);
          });
        });
      }
    } else warnings.push('Không thấy OVERALL CALENDAR');
    // ---- Lịch chi tiết (đầu ra thật)
    var outs = [];
    if (det >= 0) {
      var h = -1, col = {};
      for (r = det; r < Math.min(g.length, det + 8) && h < 0; r++) {
        for (c = 0; c < (g[r] || []).length; c++) { var tx = noAccent(vs(g, r, c)).toLowerCase(); if (tx === 'air date') { h = r; break; } }
      }
      if (h >= 0) {
        var find = function (re, from) { for (var cc = from || 0; cc < g[h].length; cc++) if (re.test(noAccent(vs(g, h, cc)).toLowerCase())) return cc; return -1; };
        col = { date: find(/^air date/), cat: find(/^category/), title: find(/^content/), cta: find(/^cta/), fmt: find(/^format/), pic: find(/^pic/), st: find(/^status/), ch: find(/^channel/), link: find(/^link/), eff: find(/^hieu qua/) };
        var chCols = [], effCols = {};
        for (c = Math.max(0, col.ch); col.ch >= 0 && c < (g[h + 1] || []).length && (col.link < 0 || c < col.link); c++) if (vs(g, h + 1, c)) chCols.push({ c: c, n: vs(g, h + 1, c) });
        for (c = Math.max(0, col.eff); col.eff >= 0 && c < (g[h + 1] || []).length; c++) { var en = noAccent(vs(g, h + 1, c)).toLowerCase(); if (/reach|engage|view|click/.test(en)) effCols[en.split(' ')[0]] = c; }
        var lastPic = '';
        for (r = h + 2; r < g.length; r++) {
          var title = vs(g, r, col.title), pic = vs(g, r, col.pic);
          if (pic) lastPic = pic;
          if (!title) continue;
          var dt = looseDate(vs(g, r, col.date), Y, M);
          var tg = splitTags(title, opts);
          var who = tg.p && isTeam(tg.p, opts) ? tg.p : personName(pic || lastPic, opts);
          var link = (/(https?:\/\/\S+)/.exec(vs(g, r, col.link)) || [])[1] || null;
          var s = statusOfText(vs(g, r, col.st), link) || (link ? 'done' : 'todo');
          var o = { r: r + 1, p: who || 'Chưa ghi tên', t: tg.rest || title, d: dt && mk(dt.y, dt.m) === key ? dt.d : null, m: dt ? mk(dt.y, dt.m) : key, cat: vs(g, r, col.cat), fmt: vs(g, r, col.fmt), s: s, link: link,
            ch: chCols.filter(function (x) { return vs(g, r, x.c) && vs(g, r, x.c) !== '0'; }).map(function (x) { return x.n; }) };
          var eff = {}; Object.keys(effCols).forEach(function (k) { var n = vs(g, r, effCols[k]); if (n) eff[k] = n; });
          if (Object.keys(eff).length) o.eff = eff;
          if (tg.with.length) o.with = tg.with;
          outs.push(o);
        }
      }
    }
    // ---- Ghép đầu ra vào kế hoạch: cùng người, lệch ≤ 4 ngày, chữ giống nhau
    var used = {};
    outs.forEach(function (o) {
      var best = null, bs = 0;
      tasks.forEach(function (t) {
        var anon = t.p === 'Chưa ghi tên';
        if (used[t.id] || (t.p !== o.p && !anon)) return;
        var dd = o.d == null ? 0 : Math.abs((t.d[0] || 0) - o.d);
        if (dd > 4) return;
        var sc = sim(o.t, t.t) - dd * 0.04 + (dd === 0 ? 0.12 : 0) - (anon ? 0.1 : 0);
        if (sc > bs) { bs = sc; best = t; }
      });
      if (best && bs >= 0.3) {
        used[best.id] = 1;
        if (best.p !== o.p) { best.p = o.p; best.inf = false; }
        best.s = o.s; if (o.link) best.link = o.link; if (o.eff) best.eff = o.eff; if (o.ch.length) best.plat = o.ch.join(', ');
        if (o.cat) best.c = o.cat; if (o.fmt) best.fmt = o.fmt; best.det = o.r;
        if (o.d && best.d[0] !== o.d) best.d = [o.d];
      } else if (o.m === key) {
        var t = { id: key + '-dt' + o.r, p: o.p, c: o.cat || 'Nội dung', t: o.t, q: null, d: o.d ? [o.d] : [], s: o.s, link: o.link, rec: false,
          src: 'Tab ' + (opts.title || 'Content') + ' · DETAIL CALENDAR · dòng ' + o.r, row: o.r, inf: false, chk: 'offplan' };
        if (o.fmt) t.fmt = o.fmt; if (o.eff) t.eff = o.eff; if (o.ch.length) t.plat = o.ch.join(', '); if (o.with) t.with = o.with;
        tasks.push(t);
      }
    });
    return { month: key, tasks: tasks, events: events, outputs: outs.length, warnings: warnings };
  }

  function headerRow(g, tests, maxRow) {
    for (var r = 0; r < Math.min(g.length, maxRow || 20); r++) {
      var col = {}, n = 0;
      for (var c = 0; c < (g[r] || []).length; c++) {
        var t = noAccent(vs(g, r, c)).toLowerCase().replace(/\s+/g, ' ');
        for (var k in tests) if (col[k] == null && t && tests[k].test(t)) { col[k] = c; n++; break; }
      }
      if (n >= 3) return { r: r, col: col };
    }
    return null;
  }
  function khoaOf(v) { return String(v || '').replace(/^khoa\s+/i, '').trim(); }

  /** Tab "Design Order": việc thiết kế / video. Người làm = Người thiết kế; Người đặt = người giao. → [{m, task}] */
  function parseDesignOrder(g, opts) {
    opts = opts || {};
    var hd = headerRow(g, { stt: /^stt$/, cat: /^hang muc$/, by: /^nguoi dat/, khoa: /^khoa/, who: /^nguoi thiet ke/, ordered: /^ngay dat/, want: /^ngay mong muon/, title: /^noi dung dat/, appr: /^duyet noi dung/, st: /^trang thai/, due: /^ngay tra/, link: /^link/, done: /^muc do/ });
    if (!hd) return [];
    var C = hd.col, out = [], Y = opts.year || 2026;
    for (var r = hd.r + 1; r < g.length; r++) {
      var title = vs(g, r, C.title), who = vs(g, r, C.who);
      if (!title || !who) continue;
      var dt = looseDate(vs(g, r, C.due), Y) || looseDate(vs(g, r, C.want), Y) || looseDate(vs(g, r, C.ordered), Y);
      if (!dt) continue;
      var link = (/(https?:\/\/\S+)/.exec(vs(g, r, C.link)) || [])[1] || null;
      var s = statusOfText(vs(g, r, C.done), link) || statusOfText(vs(g, r, C.st)) || (/chưa duyệt/i.test(vs(g, r, C.appr)) ? 'review' : 'todo');
      var cat = vs(g, r, C.cat), isVid = /video|clip|quay|dựng|reels?\b/i.test(cat + ' ' + title);
      var t = { id: mk(dt.y, dt.m) + '-do' + (r + 1), p: personName(who, opts), c: isVid ? 'Video' : 'Thiết kế', t: title, q: null, d: [dt.d], s: s, link: link, rec: false,
        src: 'Tab Design Order · dòng ' + (r + 1), row: r + 1, inf: false, by: personName(vs(g, r, C.by), opts) };
      var k = khoaOf(vs(g, r, C.khoa)); if (k && !/^b[ệe]nh vi[ệe]n$/i.test(k)) t.bs = k;
      if (cat && !/^(thi[ếe]t k[ếe]|video)$/i.test(cat)) t.note = 'Hạng mục: ' + cat;
      if (/gấp/i.test(vs(g, r, C.st))) t.pr = 'high';
      out.push({ m: mk(dt.y, dt.m), task: t });
    }
    return out;
  }

  /** Tab "Workplan": việc theo kế hoạch (Phụ trách, Phối hợp, START, END). → [{m, task}] */
  function parseWorkplan(g, opts) {
    opts = opts || {};
    var hd = headerRow(g, { goal: /^muc tieu$/, task: /^task$/, owner: /^phu trach/, with: /^phoi hop/, st: /^status/, start: /^start/, end: /^end$/ });
    if (!hd) return [];
    var C = hd.col, out = [], Y = opts.year || 2026, goal = '';
    for (var r = hd.r + 1; r < g.length; r++) {
      if (vs(g, r, C.goal)) goal = vs(g, r, C.goal);
      var title = vs(g, r, C.task), owner = vs(g, r, C.owner);
      if (!title || !owner) continue;
      var a = looseDate(vs(g, r, C.start), Y), endRaw = vs(g, r, C.end), b = looseDate(endRaw, Y);
      var dt = b || a; if (!dt) continue;
      var link = (/(https?:\/\/\S+)/.exec(endRaw) || [])[1] || null;
      var days = [];
      if (a && b && mk(a.y, a.m) === mk(b.y, b.m)) for (var d = a.d; d <= b.d && days.length < 31; d++) days.push(d); else days = [dt.d];
      var t = { id: mk(dt.y, dt.m) + '-wp' + (r + 1), p: personName(owner, opts), c: goal || 'Kế hoạch', t: title, q: null, d: days, s: statusOfText(vs(g, r, C.st), link) || 'todo', link: link, rec: false,
        src: 'Tab Workplan · dòng ' + (r + 1), row: r + 1, inf: false };
      var w = vs(g, r, C['with']); if (w) t.with = w.split(/[,\n]+/).map(function (x) { return personName(x.replace(/\s*-\s*.*$/, ''), opts); }).filter(Boolean);
      out.push({ m: mk(dt.y, dt.m), task: t });
    }
    return out;
  }

  /**
   * Bỏ người đã nghỉ (CẤU HÌNH - Thành viên, cột "Còn làm việc" = Không):
   * việc của họ chuyển cho người phối hợp còn trong team; không có ai thì bỏ việc. Tên họ bị xóa khỏi danh sách phối hợp.
   */
  function dropPeople(tasks, gone, opts) {
    if (!gone || !gone.length) return tasks;
    var g = {}; gone.forEach(function (n) { g[noAccent(n).toLowerCase()] = 1; });
    var isGone = function (n) { return !!g[noAccent(n).toLowerCase()]; };
    return tasks.filter(function (t) {
      if (t.with) { t.with = t.with.filter(function (x) { return !isGone(x); }); if (!t.with.length) delete t.with; }
      if (!isGone(t.p)) return true;
      var heir = (t.with || []).filter(function (x) { return isTeam(x, opts); })[0];
      if (!heir) return false;
      t.p = heir; t.with = t.with.filter(function (x) { return x !== heir; }); if (!t.with.length) delete t.with;
      return true;
    });
  }

  var api = {
    parseContentSheet: parseContentSheet, parseDesignOrder: parseDesignOrder, parseWorkplan: parseWorkplan, contentMonthOfTitle: contentMonthOfTitle,
    dropPeople: dropPeople, personName: personName, splitTags: splitTags, statusOfText: statusOfText, looseDate: looseDate,
    parseConfig: parseConfig,
    monthKey: monthKey,
    parseKpiYear: parseKpiYear,
    parseCommission: parseCommission,
    parseMonthSheet: parseMonthSheet,
    gridFromApiSheet: gridFromApiSheet,
    monthOfTitle: monthOfTitle,
    parseDayCell: parseDayCell,
    statusOfColor: statusOfColor,
    daysInMonth: daysInMonth,
    WRITE_COLORS: WRITE_COLORS,
    UNNAMED_BLOCKS: UNNAMED_BLOCKS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SheetParser = api;
})(this);
