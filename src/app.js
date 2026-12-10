/* HMSG · Dashboard tiến độ Phòng Marketing
 * © 2026 Phòng Marketing HMSG. Phát hành theo giấy phép trong file LICENSE.
 * JavaScript thuần, không framework. Chạy được trong Google Apps Script (HtmlService) và trên web tĩnh.
 */
(function () {
  'use strict';

  /* ======================================================================
   * 1. Hằng số & tiện ích
   * ==================================================================== */
  var CFG = window.MKT_CONFIG || {};
  var STATUSES = ['todo', 'doing', 'review', 'wait', 'done', 'cancel'];
  var ST = {
    todo: { label: 'Chưa cập nhật', color: '#c9c9c9' },
    doing: { label: 'Đang làm', color: '#f2c200' },
    review: { label: 'Chờ duyệt', color: '#3b82f6' },
    wait: { label: 'Delay/chờ', color: '#f08c00' },
    done: { label: 'Xong', color: '#1f9d55' },
    cancel: { label: 'Hủy', color: '#e4002b' }
  };
  var PRIORITY = { high: 'Cao', med: 'Trung bình', low: 'Thấp' };
  var KNOWN_PEOPLE = ['Linh', 'Trí', 'Tiên', 'Hương', 'Lợi', 'Ngọc', 'Diệu', 'Bảo'];
  var AVATAR_COLORS = ['#3d63c9', '#1f9d55', '#c2541a', '#7a5cff', '#0f9fb0', '#c2417a', '#6b7a1f', '#8a5a2b', '#4b5563'];
  var WORKFLOWS = {
    bai: { name: 'Bài ca bệnh / bài khoa', cat: 'Bài viết', steps: ['Lấy thông tin BS', 'Viết bài', 'Gửi BS duyệt', 'Đặt thiết kế', 'Đăng FB/Web/Zalo'] },
    vid: { name: 'Video khoa (Bác sĩ ơi, Gặp BS)', cat: 'Video', steps: ['Kịch bản', 'BS duyệt', 'Quay', 'Dựng (Bảo)', 'Duyệt', 'Đăng'] },
    kol: { name: 'Booking KOL quay', cat: 'Booking KOL', steps: ['Chọn KOL', 'Báo giá & duyệt', 'Chốt lịch quay', 'Quay tại BV', 'KOL đăng', 'Lấy link & số liệu'] },
    lts: { name: 'Lớp / CLB tiền sản (tháng)', cat: 'Sự kiện', steps: ['Chốt ngày & BS', 'Thông báo', 'Đặt thiết kế', 'Tổ chức lớp', 'Livestream', 'Tổng kết'] },
    hn: { name: 'Hội nghị khoa học / Đột quỵ', cat: 'Sự kiện', steps: ['Kế hoạch', 'Duyệt ngân sách', 'Thuê hội trường / nhà hàng', 'Mời khách & báo chí', 'Ấn phẩm', 'Tổ chức', 'Đưa tin', 'Tổng kết'] },
    ads: { name: 'Chiến dịch Ads', cat: 'Digital', steps: ['Plan', 'Duyệt ngân sách', 'Content & thiết kế', 'Chạy', 'Theo dõi', 'Báo cáo'] },
    zns: { name: 'Zalo ZNS / broadcast', cat: 'Digital', steps: ['Lọc tệp KH', 'Soạn template', 'Duyệt', 'Gửi', 'Báo cáo'] },
    bc: { name: 'Báo cáo số liệu Digital tháng', cat: 'Digital', steps: ['Kéo số liệu FB/Zalo/YT/TikTok', 'Tổng hợp', 'Nhận xét', 'Gửi chị Linh'] },
    tk: { name: 'Thiết kế / POSM', cat: 'Thiết kế', steps: ['Nhận order', 'Thiết kế', 'Duyệt', 'In / giao file'] },
    ch: { name: 'Chụp hình', cat: 'Chụp hình', steps: ['Lên lịch chụp', 'Chụp', 'Chọn & chỉnh ảnh', 'Gửi'] },
    mh: { name: 'Gắn / cập nhật màn hình BV', cat: 'Màn hình BV', steps: ['Nhận nội dung', 'Xuất file đúng kích thước', 'Gắn tại vị trí', 'Chụp xác nhận'] },
    ag: { name: 'Dự án thuê agency', cat: 'Video', steps: ['Brief', 'Chọn agency', 'Duyệt kịch bản', 'Quay & dựng', 'Nghiệm thu'] },
    pr: { name: 'PR / báo chí', cat: 'PR', steps: ['Thông cáo', 'Gửi báo', 'Báo đưa tin', 'Gom link'] }
  };
  /* Vai trò: nhãn trạng thái, đầu ra và mẫu quy trình riêng cho từng vị trí. Màu trạng thái giữ nguyên. */
  var KHOA_LABELS = { todo: 'Chưa làm', doing: 'Đang làm', review: 'Chờ BS / sếp duyệt', wait: 'Hoãn / chờ', done: 'Đã đăng', cancel: 'Hủy' };
  var KHOA_OUT = [{ label: 'Bài viết & ca bệnh', types: ['seo', 'social'], icon: 'pen' }, { label: 'Video', types: ['video'], icon: 'film' }];
  var ROLES = {
    'Linh': {
      title: 'Trưởng phòng Marketing', icon: 'target',
      desc: 'Giao việc, duyệt nội dung; KPI, ngân sách, IMC plan, Content Calendar; sự kiện nội bộ.',
      labels: { todo: 'Chưa làm', doing: 'Đang làm', review: 'Chờ HBOD duyệt', wait: 'Hoãn', done: 'Xong', cancel: 'Hủy' },
      outputs: [{ label: 'Kế hoạch & ngân sách', types: ['ads', 'other'], icon: 'chart' }, { label: 'Sự kiện nội bộ', types: ['event'], icon: 'mic' }],
      wf: ['hn', 'pr']
    },
    'Trí': {
      title: 'MKT Tim mạch · Nội thần kinh · Digital', icon: 'chart',
      desc: 'Phụ trách khoa Tim mạch, Nội thần kinh, Dinh dưỡng. Digital: số liệu & báo cáo, Digital plan, Facebook Ads, Zalo ZNS, YouTube, TikTok.',
      labels: KHOA_LABELS,
      outputs: [{ label: 'Bài viết & ca bệnh', types: ['seo', 'social'], icon: 'pen' }, { label: 'Video', types: ['video'], icon: 'film' }, { label: 'Digital · Ads · ZNS', types: ['ads'], icon: 'chart' }],
      wf: ['bai', 'vid', 'ads', 'zns', 'bc']
    },
    'Tiên': {
      title: 'MKT CTCH · Ngoại TH · Nội TH · TMH · Ung bướu · KOL', icon: 'mic',
      desc: 'Phụ trách khoa Chấn thương chỉnh hình, Ngoại tổng hợp, Nội tổng hợp, Tai mũi họng, Ung bướu; booking KOL tới bệnh viện quay.',
      labels: KHOA_LABELS,
      outputs: KHOA_OUT.concat([{ label: 'Booking KOL', types: ['kol'], icon: 'mic' }]),
      wf: ['bai', 'vid', 'kol']
    },
    'Hương': {
      title: 'MKT Sản · CLB tiền sản', icon: 'award',
      desc: 'Phụ trách khoa Sản; tổ chức CLB / Lớp tiền sản mỗi tháng; gần đây booking KOL quay.',
      labels: KHOA_LABELS,
      outputs: KHOA_OUT.concat([{ label: 'Lớp tiền sản & sự kiện', types: ['event'], icon: 'award' }, { label: 'Booking KOL', types: ['kol'], icon: 'mic' }]),
      wf: ['lts', 'bai', 'vid', 'kol']
    },
    'Lợi': {
      title: 'MKT Tiêu hóa · Sự kiện lớn', icon: 'flow',
      desc: 'Phụ trách khoa Tiêu hóa; Hội nghị khoa học toàn viện (1 lần/năm), Hội nghị Nội thần kinh – Đột quỵ (hội trường / nhà hàng).',
      labels: KHOA_LABELS,
      outputs: KHOA_OUT.concat([{ label: 'Hội nghị & sự kiện', types: ['event'], icon: 'flow' }]),
      wf: ['hn', 'bai', 'vid']
    },
    'Ngọc': {
      title: 'MKT Cấp cứu · PR', icon: 'bolt',
      desc: 'Phụ trách khoa Cấp cứu; làm PR, báo chí, truyền hình.',
      labels: KHOA_LABELS,
      outputs: KHOA_OUT.concat([{ label: 'PR & báo chí', types: ['pr'], icon: 'globe' }]),
      wf: ['bai', 'vid', 'pr']
    },
    'Diệu': {
      title: 'Thiết kế · Chụp hình · Màn hình BV', icon: 'image',
      desc: 'Chụp hình, thiết kế post/POSM/ấn phẩm, đi gắn và cập nhật màn hình trong bệnh viện.',
      labels: { todo: 'Chưa nhận order', doing: 'Đang thiết kế', review: 'Chờ duyệt mẫu', wait: 'Chờ nội dung', done: 'Đã giao', cancel: 'Hủy' },
      outputs: [{ label: 'Thiết kế', types: ['design'], icon: 'image' }, { label: 'Chụp hình', types: ['photo'], icon: 'image' }, { label: 'Màn hình BV', types: ['screen'], icon: 'grid' }],
      wf: ['tk', 'ch', 'mh']
    },
    'Bảo': {
      title: 'Video Editor · Agency', icon: 'clap',
      desc: 'Dựng video short/reel, video khoa, Bác sĩ ơi; dự án lớn thuê agency và quản lý agency.',
      labels: { todo: 'Chờ footage', doing: 'Đang dựng', review: 'Chờ duyệt bản dựng', wait: 'Chờ sửa / feedback', done: 'Đã xuất file', cancel: 'Hủy' },
      outputs: [{ label: 'Video tự dựng', types: ['video'], icon: 'film' }, { label: 'Dự án agency', types: ['other'], icon: 'flow' }],
      wf: ['vid', 'ag']
    }
  };
  var ROLE_PEOPLE = Object.keys(ROLES);
  var DEFAULT_ROLES = ROLES, DEFAULT_WF = JSON.parse(JSON.stringify(WORKFLOWS)), DEFAULT_PEOPLE = KNOWN_PEOPLE.slice();
  var VIEWS = [
    { id: 'tong-quan', label: 'Tổng quan', icon: 'grid' },
    { id: 'checklist', label: 'Checklist', icon: 'check' },
    { id: 'kanban', label: 'Kanban', icon: 'columns' },
    { id: 'lich', label: 'Lịch nội dung', icon: 'calendar' },
    { id: 'thuong-hieu', label: 'Khoa', icon: 'tag' },
    { id: 'thanh-vien', label: 'Thành viên', icon: 'users' },
    { id: 'bao-cao', label: 'Báo cáo', icon: 'chart' }
  ];
  var DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    check: '<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
    tick: '<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="3"/>',
    columns: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    msg: '<path d="M4 5h16v11H8l-4 4z"/>',
    sheet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    clap: '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9M12.4 3.4l3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 9h18M3 15h18M8 5v4M16 5v4M8 15v4M16 15v4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 9"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    cart: '<path d="M3 4h2l2.4 11h10.2L20 8H7"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    pen: '<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M13.5 6.5l3 3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
    flow: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 6h9M6 8.3l4.8 7.4M18 8.3l-4.8 7.4"/>'
  };
  function icon(name, cls) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' + (ICONS[name] || '') + '</svg>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function now() { return new Date(); }
  function todayParts() { var d = now(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; }
  function currentMonthKey() { var t = todayParts(); return t.y + '-' + pad(t.m); }
  function todayISO() { var t = todayParts(); return t.y + '-' + pad(t.m) + '-' + pad(t.d); }
  function parseKey(k) { var p = k.split('-'); return { y: +p[0], m: +p[1] }; }
  function daysIn(k) { var p = parseKey(k); return new Date(p.y, p.m, 0).getDate(); }
  function monthLabel(k, short) { var p = parseKey(k); return short ? 'T' + p.m + '/' + p.y : 'Tháng ' + p.m + '/' + p.y; }
  function prevKey(k) { var p = parseKey(k); var m = p.m - 1, y = p.y; if (m < 1) { m = 12; y--; } return y + '-' + pad(m); }
  function nextKey(k) { var p = parseKey(k); var m = p.m + 1, y = p.y; if (m > 12) { m = 1; y++; } return y + '-' + pad(m); }
  function dow(k, d) { var p = parseKey(k); return new Date(p.y, p.m - 1, d).getDay(); }
  function stamp() { var d = now(); return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function uid(m) { return m + '-n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function initials(name) {
    var w = String(name || '?').trim().split(/\s+/);
    return (w.length > 1 ? w[w.length - 2][0] + w[w.length - 1][0] : w[0].slice(0, 2)).toUpperCase();
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function shortName(name) { var w = String(name).trim().split(/\s+/); return w[w.length - 1]; }
  function personColor(name) {
    var i = KNOWN_PEOPLE.indexOf(name);
    if (i < 0) { var h = 0; for (var k = 0; k < name.length; k++) h = (h * 31 + name.charCodeAt(k)) >>> 0; i = KNOWN_PEOPLE.length + (h % (AVATAR_COLORS.length - KNOWN_PEOPLE.length)); }
    if (name === 'Chưa ghi tên') return '#8a93a6';
    return AVATAR_COLORS[i % AVATAR_COLORS.length];
  }
  function avatar(name, size) {
    var r = ROLES[name], ic = r && r.icon && ICONS[r.icon] ? icon(r.icon) : esc(initials(name));
    return '<span class="avatar ' + (size || '') + (r && r.icon ? ' ic' : '') + '" style="background:' + personColor(name) + '" title="' + esc(name) + (r ? ' · ' + esc(r.title) : '') + '">' + ic + '</span>';
  }
  function fmtDays(days) {
    if (!days || !days.length) return '';
    var out = [], s = days[0], prev = days[0];
    for (var i = 1; i <= days.length; i++) {
      var d = days[i];
      if (d === prev + 1) { prev = d; continue; }
      out.push(s === prev ? String(s) : s + '–' + prev);
      s = prev = d;
    }
    return out.join(', ');
  }
  function parseDays(str, dim) {
    var res = [], err = null;
    String(str || '').split(/[,;\s]+/).filter(Boolean).forEach(function (part) {
      var m = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(part.replace('–', '-'));
      if (!m) { err = 'Không hiểu "' + part + '". Nhập dạng 3, 5, 10-12'; return; }
      var a = +m[1], b = m[2] ? +m[2] : a;
      if (a > b) { var t = a; a = b; b = t; }
      if (a < 1 || b > dim) { err = 'Ngày phải từ 1 đến ' + dim; return; }
      for (var d = a; d <= b; d++) if (res.indexOf(d) < 0) res.push(d);
    });
    res.sort(function (x, y) { return x - y; });
    return { days: res, err: err };
  }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }

  /* ======================================================================
   * 2. Mô hình dữ liệu & migrate
   * ==================================================================== */
  var OPS = window.MktOps;
  var normTask = OPS.normTask, migrateState = OPS.migrateState, migrateRef = OPS.migrateRef, applyOpsLocal = OPS.applyOps;
  var BRANDS = OPS.BRANDS, TYPES = OPS.TYPES, workType = OPS.workType, detectBrand = OPS.detectBrand;
  var BRAND = {}; BRANDS.forEach(function (b) { BRAND[b.id] = b; });
  function brandOf(t) { return BRAND[t.b] || BRAND.chung; }
  function brandPill(t) { var b = brandOf(t); return '<span class="pill brand" style="--bc:' + b.color + '" title="' + esc(b.name) + '"><i></i>' + esc(b.id === 'chung' ? 'Chung' : b.name) + '</span>'; }
  /** Nhãn trạng thái theo vai trò (người của task, hoặc không gian đang mở). Màu không đổi. */
  function stL(s, p) { var r = ROLES[p || S.f.person]; return (r && r.labels[s]) || ST[s].label; }
  function persona() { return ROLES[S.f.person] ? S.f.person : null; }
  /* ---------- Cấu hình từ các tab "CẤU HÌNH - …" trên Google Sheet ---------- */
  var TYPE_ALIASES = { video: 'video', quay: 'video', 'dựng': 'video', reels: 'video', clip: 'video', 'sự kiện': 'event', event: 'event', 'hội nghị': 'event', workshop: 'event', 'lớp tiền sản': 'event', lts: 'event',
    kol: 'kol', 'booking kol': 'kol', ads: 'ads', digital: 'ads', zns: 'ads', 'báo cáo': 'ads', pr: 'pr', 'báo chí': 'pr', 'bài': 'seo', 'bài viết': 'seo', 'ca bệnh': 'seo', website: 'seo', facebook: 'social', fb: 'social', zalo: 'social',
    'thiết kế': 'design', design: 'design', posm: 'design', 'chụp hình': 'photo', 'chụp ảnh': 'photo', 'màn hình': 'screen', 'khác': 'other' };
  var TYPE_ICON = { video: 'film', event: 'mic', kol: 'mic', ads: 'chart', pr: 'globe', seo: 'pen', social: 'msg', design: 'image', photo: 'image', screen: 'grid', other: 'list' };
  function typeOfLabel(x) {
    x = String(x || '').trim().toLowerCase(); if (!x) return null;
    if (TYPE_ALIASES[x]) return TYPE_ALIASES[x];
    for (var k in TYPES) if (TYPES[k].toLowerCase() === x) return k;
    var w = workType({ c: x, t: '' }); return w === 'other' ? null : w;
  }
  function wfKeyOf(x) {
    x = String(x || '').trim().toLowerCase();
    for (var k in WORKFLOWS) if (k === x || WORKFLOWS[k].name.toLowerCase() === x) return k;
    return null;
  }
  function applyConfig(cfg) {
    cfg = cfg || {};
    ROLES = DEFAULT_ROLES; ROLE_PEOPLE = Object.keys(ROLES); KNOWN_PEOPLE = DEFAULT_PEOPLE.slice(); WORKFLOWS = JSON.parse(JSON.stringify(DEFAULT_WF));
    if (cfg.brands && cfg.brands.length) {
      OPS.setBrands(cfg.brands);
      BRAND = {}; BRANDS.forEach(function (b) { BRAND[b.id] = b; });
      Object.keys(S.state.months).forEach(function (k) { S.state.months[k].forEach(OPS.redetect); });
      Object.keys(S.ref.months).forEach(function (k) { S.ref.months[k].forEach(OPS.redetect); });
    }
    if (cfg.workflows && cfg.workflows.length) {
      WORKFLOWS = {};
      cfg.workflows.forEach(function (w) { WORKFLOWS[w.id] = { name: w.name, cat: w.cat, steps: w.steps }; });
    }
    if (cfg.people && cfg.people.length) {
      var roles = {};
      cfg.people.forEach(function (c) {
        if (!c.active) return;
        var d = DEFAULT_ROLES[c.name] || {};
        var outs = (c.outputs || []).map(function (o) {
          var types = o.split(/\s*\+\s*/).map(typeOfLabel).filter(Boolean);
          return types.length ? { label: o, types: types, icon: TYPE_ICON[types[0]] } : null;
        }).filter(Boolean);
        if (outs.length) outs.push({ label: 'Việc khác', types: null, icon: 'list' });
        var labels = {}; STATUSES.forEach(function (s2) { labels[s2] = (c.labels && c.labels[s2]) || (d.labels && d.labels[s2]) || ST[s2].label; });
        var wf = (c.wf || []).map(wfKeyOf).filter(Boolean);
        roles[c.name] = {
          title: c.title || d.title || 'Thành viên', desc: c.desc || d.desc || '', labels: labels,
          outputs: outs.length ? outs : (d.outputs || [{ label: 'Việc đã xong', types: null, icon: 'list' }]),
          icon: d.icon || (outs.length ? outs[0].icon : 'users'), photo: c.photo || null,
          wf: wf.length ? wf : (d.wf || []).filter(function (k) { return WORKFLOWS[k]; })
        };
      });
      ROLES = roles; ROLE_PEOPLE = Object.keys(roles);
      KNOWN_PEOPLE = cfg.people.map(function (c) { return c.name; }).concat(DEFAULT_PEOPLE.filter(function (p) { return !cfg.people.some(function (c) { return c.name === p; }); }));
    }
    S.kpiCfg = cfg.kpi || [];
  }
  /** Mục tiêu từ tab "CẤU HÌNH - KPI tháng". types = null → dòng tổng (Loại việc để trống). */
  function kpiTarget(p, k, types) {
    var sum = 0, hit = false;
    (S.kpiCfg || []).forEach(function (r) {
      if (r.m !== k || r.p !== p) return;
      var ty = typeOfLabel(r.type), isTotal = !r.type || /tổng|tất cả/i.test(r.type);
      if (types ? !(ty && types.indexOf(ty) >= 0) : !isTotal) return;
      if (S.f.brand && OPS.brandFromName(r.brand) !== S.f.brand) return;
      sum += r.target; hit = true;
    });
    return hit ? sum : null;
  }
  /** Mục tiêu tự tính khi tab KPI tháng không có dòng: trung bình số việc (trừ hủy) của 3 tháng gần nhất có dữ liệu. */
  function kpiAuto(p, k, types) {
    var prev = allKeys().filter(function (x) { return x < k && tasksOf(x).some(function (t) { return t.p === p; }); }).slice(-3);
    if (!prev.length) return null;
    var sum = 0;
    prev.forEach(function (x) { sum += tasksOf(x).filter(function (t) { return t.p === p && t.s !== 'cancel' && (!S.f.brand || t.b === S.f.brand) && (!types || types.indexOf(workType(t)) >= 0); }).length; });
    var v = Math.round(sum / prev.length);
    return v > 0 ? v : null;
  }
  function outputTypes(r, o) {
    if (o.types) return o.types;
    var used = {}; r.outputs.forEach(function (x) { (x.types || []).forEach(function (t) { used[t] = 1; }); });
    return Object.keys(TYPES).filter(function (t) { return !used[t]; });
  }

  /* ======================================================================
   * 3. Kho dữ liệu (Store): Apps Script / HTTP / Local demo
   * ==================================================================== */
  function GasStore() {
    function call(fn, arg) {
      return new Promise(function (res, rej) {
        var r = google.script.run.withSuccessHandler(function (x) { res(typeof x === 'string' ? JSON.parse(x) : x); }).withFailureHandler(rej);
        arg === undefined ? r[fn]() : r[fn](JSON.stringify(arg));
      });
    }
    return {
      mode: 'gas',
      label: 'Google Sheet (Apps Script)',
      load: function () { return call('apiGetAll'); },
      apply: function (ops, ver) { return call('apiApply', { ops: ops, ver: ver }); },
      sync: function () { return call('apiSyncFromSheet'); },
      version: function () { return call('apiVersion'); }
    };
  }
  function HttpStore(url) {
    function token() { return lsGet('mkt.token', ''); }
    function get(action) {
      return fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 'action=' + action + '&token=' + encodeURIComponent(token()), { redirect: 'follow' })
        .then(function (r) { return r.json(); }).then(check);
    }
    function post(action, body) {
      return fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, token: token(), body: body }) })
        .then(function (r) { return r.json(); }).then(check);
    }
    function check(x) { if (x && x.error) throw new Error(x.error); return x; }
    return {
      mode: 'http', label: 'Google Sheet (Web App API)',
      load: function () { return get('all'); },
      apply: function (ops, ver) { return post('apply', { ops: ops, ver: ver }); },
      sync: function () { return post('sync', {}); },
      version: function () { return get('version'); }
    };
  }
  function LocalStore() {
    var KEY = 'mkt.demo.state.v4';
    var cache = null;
    function boot() {
      if (cache) return Promise.resolve(cache);
      return fetch(CFG.DEMO_DATA_URL || 'data/demo.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .catch(function () { return { state: { v: 3, months: {} }, ref: { months: {} }, meta: { source: 'Trống' } }; })
        .then(function (seed) {
          var saved = lsGet(KEY, null);
          cache = { state: migrateState(saved || seed.state), ref: migrateRef(seed.ref), extra: seed.extra || {}, meta: Object.assign({}, seed.meta, { source: 'Demo (lưu trong trình duyệt)' }) };
          return cache;
        });
    }
    return {
      mode: 'local', label: 'Demo · localStorage',
      load: function () { return boot().then(clone); },
      apply: function (ops) {
        return boot().then(function (c) {
          var conflicts = applyOpsLocal(c.state, clone(ops));
          lsSet(KEY, c.state);
          return { state: clone(c.state), conflicts: conflicts };
        });
      },
      sync: function () { localStorage.removeItem(KEY); cache = null; return boot().then(clone); },
      version: function () { return boot().then(function (c) { return { ver: c.state.ver }; }); },
      reset: function () { localStorage.removeItem(KEY); cache = null; }
    };
  }
  function pickStore() {
    if (window.google && google.script && google.script.run) return GasStore();
    var url = lsGet('mkt.apiUrl', '') || CFG.API_URL;
    if (url) return HttpStore(url);
    return LocalStore();
  }

  /* ======================================================================
   * 4. Trạng thái ứng dụng
   * ==================================================================== */
  var store = pickStore();
  var S = {
    state: { v: 3, months: {}, kpi: {}, ver: 0 },
    ref: { months: {} },
    meta: {},
    view: 'tong-quan',
    month: null,
    f: { person: lsGet('mkt.persona', null), day: null, status: null, q: '', brand: null, type: null },
    extra: {},
    group: 'person',
    dailyMode: 'day',
    hiddenSt: {},
    undo: [],
    busy: false,
    online: true,
    me: lsGet('mkt.me', ''),
    theme: lsGet('mkt.theme', 'auto')
  };

  function isWorking(k) { return !!S.state.months[k]; }
  function tasksOf(k) { return S.state.months[k] || S.ref.months[k] || []; }
  function workingKeys() { return Object.keys(S.state.months).sort(); }
  function refKeys() { return Object.keys(S.ref.months).filter(function (k) { return !S.state.months[k]; }).sort(); }
  function allKeys() { return workingKeys().concat(refKeys()).sort(); }
  function findTask(id) {
    var list = S.state.months[S.month] || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function defaultMonth() {
    var cur = currentMonthKey(), w = workingKeys();
    if (w.indexOf(cur) >= 0) return cur;
    if (w.length) return w[w.length - 1];
    var a = allKeys(); return a[a.length - 1] || cur;
  }

  /** Trễ hạn: chưa xong/hủy, thuộc tháng làm việc, và (tháng đã qua | ngày cuối < hôm nay | hạn chót < hôm nay). */
  function isLate(t, k) {
    k = k || S.month;
    if (!isWorking(k) || t.s === 'done' || t.s === 'cancel') return false;
    var cur = currentMonthKey(), td = todayParts().d;
    if (k < prevKey(cur)) return false; // đọc hết mọi tháng: chỉ báo trễ cho tháng này và tháng trước
    if (k < cur) return true;
    if (k > cur) return false;
    if (t.due && t.due < td) return true;
    var last = t.d.length ? t.d[t.d.length - 1] : null;
    return last != null && last < td;
  }
  function passText(t) {
    var q = S.f.q.trim().toLowerCase();
    if (!q) return true;
    return (t.t + ' ' + t.c + ' ' + t.p + ' ' + brandOf(t).name + ' ' + (t.link || '') + ' ' + (t.rv || '') + ' ' + (t.outs ? t.outs.map(function (x) { return x.t + ' ' + (x.link || ''); }).join(' ') : '') + ' ' + (t.prj || '') + ' ' + (t.wn || '') + ' ' + (t.wo || '')).toLowerCase().indexOf(q) >= 0;
  }
  function passStatus(t, k) {
    var s = S.f.status;
    if (!s) return true;
    if (s === 'late') return isLate(t, k);
    if (s === 'open') return t.s !== 'done' && t.s !== 'cancel';
    return t.s === s;
  }
  /** Lọc theo các tiêu chí; omit = danh sách tiêu chí bỏ qua. */
  function filtered(k, omit) {
    omit = omit || [];
    return tasksOf(k).filter(function (t) {
      if (omit.indexOf('person') < 0 && S.f.person && t.p !== S.f.person) return false;
      if (omit.indexOf('day') < 0 && S.f.day && t.d.indexOf(S.f.day) < 0) return false;
      if (omit.indexOf('brand') < 0 && S.f.brand && t.b !== S.f.brand) return false;
      if (omit.indexOf('type') < 0 && S.f.type && workType(t) !== S.f.type) return false;
      if (omit.indexOf('status') < 0 && !passStatus(t, k)) return false;
      if (omit.indexOf('q') < 0 && !passText(t)) return false;
      return true;
    });
  }
  function stats(list, k) {
    var c = { total: list.length, late: 0 };
    STATUSES.forEach(function (s) { c[s] = 0; });
    list.forEach(function (t) { c[t.s]++; if (isLate(t, k)) c.late++; });
    c.active = c.total - c.cancel;
    c.pct = pct(c.done, c.active);
    return c;
  }
  function peopleOf(k) {
    var seen = {}, out = [];
    tasksOf(k).forEach(function (t) { if (!seen[t.p]) { seen[t.p] = 1; out.push(t.p); } });
    out.sort(function (a, b) {
      var ia = KNOWN_PEOPLE.indexOf(a), ib = KNOWN_PEOPLE.indexOf(b);
      if (a === 'Chưa ghi tên') return 1; if (b === 'Chưa ghi tên') return -1;
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, 'vi');
    });
    return out;
  }
  function allPeople() {
    var seen = {}; KNOWN_PEOPLE.forEach(function (p) { seen[p] = 1; });
    allKeys().forEach(function (k) { tasksOf(k).forEach(function (t) { seen[t.p] = 1; }); });
    delete seen['Chưa ghi tên'];
    return Object.keys(seen).sort(function (a, b) { var ia = KNOWN_PEOPLE.indexOf(a), ib = KNOWN_PEOPLE.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, 'vi'); });
  }
  function allCategories() {
    var seen = {};
    allKeys().forEach(function (k) { tasksOf(k).forEach(function (t) { seen[t.c] = 1; }); });
    Object.keys(WORKFLOWS).forEach(function (w) { seen[WORKFLOWS[w].cat] = 1; });
    return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
  }

  /* ======================================================================
   * 5. Ghi dữ liệu (lạc quan) + hoàn tác nhiều bước
   * ==================================================================== */
  var queue = Promise.resolve();
  function commit(ops, undoOps, label, opts) {
    opts = opts || {};
    if (!isWorking(S.month) && !opts.anyMonth) { toast('Tháng tham khảo chỉ xem, không sửa được', 'err'); return; }
    applyOpsLocal(S.state, clone(ops));
    if (undoOps && !opts.noUndo) { S.undo.push({ label: label, ops: undoOps }); if (S.undo.length > 50) S.undo.shift(); }
    render();
    setBusy(true);
    queue = queue.then(function () {
      return store.apply(ops, S.state.ver).then(function (res) {
        if (res && res.state) S.state = migrateState(res.state);
        if (res && res.meta) S.meta = Object.assign(S.meta, res.meta);
        if (res && res.conflicts && res.conflicts.length) {
          toast(res.conflicts.length + ' thao tác không lưu được: ' + res.conflicts[0].reason + '. Đã tải dữ liệu mới nhất.', 'err');
        }
        S.online = true;
      }).catch(function (e) {
        S.online = false;
        toast('Lỗi lưu: ' + (e && e.message || e) + '. Thử lại sau.', 'err');
        return reload();
      }).then(function () { setBusy(false); render(); });
    });
    if (label && !opts.silent) toast(label, null, undoOps && !opts.noUndo ? doUndo : null);
  }
  function doUndo() {
    var u = S.undo.pop();
    if (!u) { toast('Không còn gì để hoàn tác'); return; }
    // Lấy rev mới nhất để không bị báo xung đột khi hoàn tác chính thao tác của mình.
    var ops = u.ops.map(function (op) {
      op = clone(op);
      var list = S.state.months[op.m] || [];
      var id = op.task ? op.task.id : op.id;
      var cur = list.filter(function (t) { return t.id === id; })[0];
      if (op.op === 'upsert' || op.op === 'delete') op.base = cur ? cur.rev : 0;
      return op;
    });
    commit(ops, null, 'Đã hoàn tác: ' + u.label.replace(/^Đã /, ''), { noUndo: true, anyMonth: true });
  }
  function upsert(task, label, extra) {
    var prev = findTask(task.id);
    var t = normTask(clone(task));
    t.upd = stamp();
    var ops = [{ op: 'upsert', m: S.month, task: t, base: prev ? prev.rev : 0 }];
    var undo = prev ? [{ op: 'upsert', m: S.month, task: clone(prev) }] : [{ op: 'delete', m: S.month, id: t.id }];
    if (extra) { ops = ops.concat(extra.ops); undo = undo.concat(extra.undo); }
    commit(ops, undo, label);
  }
  function setStatus(id, s) {
    var t = findTask(id);
    if (!t || t.s === s) return;
    var n = clone(t);
    n.hist = (n.hist || []).concat([{ at: new Date().toISOString(), f: t.s, to: s, by: S.me || undefined }]).slice(-30);
    n.s = s;
    if (s === 'done') n.dn = todayISO(); else delete n.dn;
    upsert(n, s === 'done' ? 'Đã đánh dấu xong “' + trunc(t.t, 40) + '”' : 'Đã chuyển sang ' + stL(s));
  }
  function trunc(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function removeTask(id) {
    var t = findTask(id); if (!t) return;
    var list = S.state.months[S.month];
    var at = list.indexOf(t);
    commit([{ op: 'delete', m: S.month, id: id, base: t.rev }], [{ op: 'upsert', m: S.month, task: clone(t), at: at }], 'Đã xóa “' + trunc(t.t, 40) + '”');
  }
  function duplicateTask(id) {
    var t = findTask(id); if (!t) return;
    var n = clone(t); n.id = uid(S.month); n.t = t.t + ' (bản sao)'; n.s = 'todo'; delete n.dn; n.hist = []; n.cm = []; n.src = 'Nhân bản'; n.rev = 0;
    upsert(n, 'Đã nhân bản task');
  }

  /* ======================================================================
   * 6. Biểu đồ (SVG thuần)
   * ==================================================================== */
  /** Trục số task: luôn là số nguyên, 4 khoảng đều nhau (bước 1, 2, 5, 10, 20, 25, 50…). */
  function niceMax(v) {
    var raw = Math.max(1, Math.ceil(v / 4)), steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
    for (var i = 0; i < steps.length; i++) if (steps[i] >= raw) return steps[i] * 4;
    return raw * 4;
  }
  function ticks(max) { var step = max / 4; return [0, 1, 2, 3, 4].map(function (i) { return step * i; }); }

  function dailyChart(k) {
    var list = filtered(k, ['day', 'status']);
    var dim = daysIn(k);
    var W = 760, H = 260, L = 34, R = 12, T = 18, B = 28;
    var pw = W - L - R, ph = H - T - B, slot = pw / dim, bw = Math.min(18, slot * 0.62);
    var cur = currentMonthKey(), td = k === cur ? todayParts().d : null;
    var shown = STATUSES.filter(function (s) { return !S.hiddenSt[s]; });
    var days = [];
    for (var d = 1; d <= dim; d++) {
      var c = {}; STATUSES.forEach(function (s) { c[s] = 0; });
      list.forEach(function (t) { if (t.d.indexOf(d) >= 0) c[t.s]++; });
      c.sum = shown.reduce(function (a, s) { return a + c[s]; }, 0);
      days.push(c);
    }
    var svg = '';
    if (S.dailyMode === 'cum') {
      // Burn-up: tổng task kế hoạch tích lũy (theo ngày cuối) và đã xong tích lũy (theo ngày xong).
      var plan = [], done = [], pc = 0, dc = 0;
      var noDay = list.filter(function (t) { return !t.d.length && t.s !== 'cancel'; }).length;
      for (d = 1; d <= dim; d++) {
        list.forEach(function (t) {
          if (t.s === 'cancel') return;
          var last = t.d.length ? t.d[t.d.length - 1] : null;
          if (last === d) pc++;
          if (t.s === 'done') {
            var dd = t.dn && t.dn.slice(0, 7) === k ? +t.dn.slice(8, 10) : (last || dim);
            if (t.dn && t.dn.slice(0, 7) > k) dd = dim;
            if (dd === d) dc++;
          }
        });
        plan.push(pc + (d === dim ? noDay : 0)); done.push(dc);
      }
      var mx = niceMax(Math.max(4, plan[dim - 1], done[dim - 1]));
      var y = function (v) { return T + ph - v / mx * ph; };
      var x = function (i) { return L + slot * i + slot / 2; };
      ticks(mx).forEach(function (tv) { svg += '<line class="gridline" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(tv) + '" y2="' + y(tv) + '"/><text x="' + (L - 8) + '" y="' + (y(tv) + 4) + '" text-anchor="end">' + tv + '</text>'; });
      var lim = td || dim;
      if (k > cur) lim = 0;
      var pp = plan.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ');
      svg += '<polyline points="' + pp + '" fill="none" stroke="var(--ink-3)" stroke-width="2" stroke-dasharray="0" opacity=".55"/>';
      var dp = done.slice(0, lim).map(function (v, i) { return x(i) + ',' + y(v); });
      if (dp.length) {
        svg += '<polygon class="cum-area" points="' + x(0) + ',' + y(0) + ' ' + dp.join(' ') + ' ' + x(lim - 1) + ',' + y(0) + '"/>';
        svg += '<polyline class="cum" points="' + dp.join(' ') + '"/>';
        svg += '<circle class="cum-dot" r="5" cx="' + x(lim - 1) + '" cy="' + y(done[lim - 1]) + '"/>';
        svg += '<text class="val-lbl" x="' + x(lim - 1) + '" y="' + (y(done[lim - 1]) - 10) + '" text-anchor="middle">' + done[lim - 1] + '</text>';
      }
      for (d = 1; d <= dim; d++) {
        if (d === 1 || d % 5 === 0 || d === dim) svg += '<text x="' + x(d - 1) + '" y="' + (H - 8) + '" text-anchor="middle">' + d + '</text>';
        svg += '<rect class="hit" data-cum="' + d + '" data-plan="' + plan[d - 1] + '" data-done="' + (d <= lim ? done[d - 1] : '') + '" x="' + (L + slot * (d - 1)) + '" y="' + T + '" width="' + slot + '" height="' + ph + '"/>';
      }
      if (td) svg += todayMark(x(td - 1), T, ph);
      return '<div class="chart" id="daily-chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Biểu đồ tích lũy task đã xong so với kế hoạch">' + svg + '</svg></div>' +
        '<div class="legend"><span><i class="sw line" style="background:var(--brand)"></i> Đã xong (tích lũy)</span><span><i class="sw line" style="background:var(--ink-3)"></i> Kế hoạch (tích lũy theo ngày cuối)</span></div>';
    }
    var max = niceMax(Math.max(4, Math.max.apply(null, days.map(function (c) { return c.sum; }))));
    var yy = function (v) { return T + ph - v / max * ph; };
    ticks(max).forEach(function (tv) {
      svg += '<line class="gridline" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy(tv) + '" y2="' + yy(tv) + '"/><text x="' + (L - 8) + '" y="' + (yy(tv) + 4) + '" text-anchor="end">' + tv + '</text>';
    });
    var order = ['done', 'review', 'doing', 'wait', 'todo', 'cancel'].filter(function (s) { return shown.indexOf(s) >= 0; });
    days.forEach(function (c, i) {
      var day = i + 1, cx = L + slot * i + slot / 2, x0 = cx - bw / 2;
      var cls = 'col' + (S.f.day === day ? ' sel' : S.f.day ? ' dim' : '');
      var g = '<g class="' + cls + '">', yb = T + ph;
      var segs = order.filter(function (s) { return c[s] > 0; });
      segs.forEach(function (s, j) {
        var h = c[s] / max * ph;
        var gap = j < segs.length - 1 ? 2 : 0;
        var top = j === segs.length - 1;
        var hh = Math.max(1, h - gap);
        yb -= h;
        if (top && hh > 4) {
          var r = 4;
          g += '<path fill="' + ST[s].color + '" d="M' + x0 + ',' + (yb + hh) + 'V' + (yb + r) + 'Q' + x0 + ',' + yb + ' ' + (x0 + r) + ',' + yb + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + yb + ' ' + (x0 + bw) + ',' + (yb + r) + 'V' + (yb + hh) + 'Z"/>';
        } else g += '<rect fill="' + ST[s].color + '" x="' + x0 + '" y="' + (yb + (h - hh)) + '" width="' + bw + '" height="' + hh + '"/>';
      });
      g += '</g>';
      var wd = dow(k, day);
      if (day === 1 || day % 5 === 0 || day === dim || slot > 26) svg += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle"' + (wd === 0 ? ' style="fill:var(--st-cancel)"' : '') + '>' + day + '</text>';
      svg += '<rect class="hit" data-day="' + day + '" x="' + (L + slot * i) + '" y="' + T + '" width="' + slot + '" height="' + ph + '"/>' + g;
    });
    if (td) svg += todayMark(L + slot * (td - 1) + slot / 2, T, ph);
    var legend = '<div class="legend">' + STATUSES.map(function (s) {
      return '<button data-act="toggle-st" data-st="' + s + '" aria-pressed="' + (!S.hiddenSt[s]) + '"><i class="sw" style="background:' + ST[s].color + '"></i>' + stL(s) + '</button>';
    }).join('') + '</div>';
    return '<div class="chart" id="daily-chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Số task theo từng ngày, chia theo trạng thái. Bấm một cột để lọc theo ngày.">' + svg + '</svg></div>' + legend;
  }
  function dailySummary(k) {
    var list = filtered(k, ['day', 'status']), dim = daysIn(k), cur = currentMonthKey();
    var td = k === cur ? todayParts().d : null;
    var per = []; for (var d = 1; d <= dim; d++) per.push(list.filter(function (t) { return t.d.indexOf(d) >= 0; }).length);
    var busiest = per.indexOf(Math.max.apply(null, per)) + 1;
    var weekStart = td ? td - ((dow(k, td) + 6) % 7) : null;
    var wk = 0; if (td) list.forEach(function (t) { if (t.d.some(function (x) { return x >= weekStart && x < weekStart + 7; })) wk++; });
    var noDay = list.filter(function (t) { return !t.d.length; }).length;
    var doneLast7 = list.filter(function (t) { if (t.s !== 'done' || !t.dn) return false; var diff = (new Date(todayISO()) - new Date(t.dn)) / 86400000; return diff >= 0 && diff < 7; }).length;
    function box(v, l) { return '<div><b>' + v + '</b><span>' + l + '</span></div>'; }
    return '<div class="mini-stats">' +
      (td ? box(per[td - 1], 'task hôm nay') + box(wk, 'task tuần này') : box(list.length, 'task trong tháng')) +
      box(Math.max.apply(null, per) ? busiest + '/' + parseKey(k).m : '—', 'ngày bận nhất (' + Math.max.apply(null, per) + ' task)') +
      box(doneLast7, 'xong trong 7 ngày qua') + box(noDay, 'task chưa xếp ngày') + '</div>';
  }
  function todayMark(x, T, ph) {
    return '<line class="today-line" x1="' + x + '" x2="' + x + '" y1="' + (T - 4) + '" y2="' + (T + ph) + '"/><text class="today-lbl" x="' + x + '" y="' + (T - 7) + '" text-anchor="middle">Hôm nay</text>';
  }

  function donut(c) {
    var R = 80, r = 56, cx = 95, cy = 95, total = STATUSES.reduce(function (a, s) { return a + c[s]; }, 0);
    var a0 = -Math.PI / 2, out = '';
    var segs = STATUSES.filter(function (s) { return c[s] > 0; });
    var gapA = segs.length > 1 ? 0.025 : 0;
    segs.forEach(function (s) {
      var a = c[s] / total * Math.PI * 2;
      var s0 = a0 + gapA / 2, s1 = a0 + a - gapA / 2;
      if (segs.length === 1) { s1 = a0 + Math.PI * 2 - 0.0001; }
      var large = s1 - s0 > Math.PI ? 1 : 0;
      var p = function (rad, ang) { return (cx + rad * Math.cos(ang)).toFixed(2) + ',' + (cy + rad * Math.sin(ang)).toFixed(2); };
      var dim = S.f.status && S.f.status !== s && STATUSES.indexOf(S.f.status) >= 0 ? ' class="dim"' : '';
      out += '<path' + dim + ' data-act="filter-status" data-st="' + s + '" data-tip-st="' + s + '" data-n="' + c[s] + '" fill="' + ST[s].color + '" d="M' + p(R, s0) + 'A' + R + ',' + R + ' 0 ' + large + ' 1 ' + p(R, s1) + 'L' + p(r, s1) + 'A' + r + ',' + r + ' 0 ' + large + ' 0 ' + p(r, s0) + 'Z"/>';
      a0 += a;
    });
    if (!total) out = '<circle cx="95" cy="95" r="68" fill="none" stroke="var(--grid)" stroke-width="24"/>';
    return '<div class="donut-wrap"><svg viewBox="0 0 190 190" role="img" aria-label="Phân bổ trạng thái">' + out + '</svg><div class="donut-center"><b>' + c.total + '</b><span>task tháng này</span></div></div>';
  }

  function peopleBars(k) {
    var list = filtered(k, ['person', 'status']);
    var ppl = peopleOf(k);
    var data = ppl.map(function (p) { var l = list.filter(function (t) { return t.p === p; }); return { p: p, total: l.length, done: l.filter(function (t) { return t.s === 'done'; }).length }; });
    var W = 380, H = 230, L = 30, R = 8, T = 18, B = 34;
    var pw = W - L - R, ph = H - T - B, n = Math.max(1, data.length), slot = pw / n, bw = Math.min(16, slot / 3.2);
    var max = niceMax(Math.max(4, Math.max.apply(null, data.map(function (d) { return d.total; }).concat([0]))));
    var y = function (v) { return T + ph - v / max * ph; };
    var svg = '';
    ticks(max).forEach(function (tv) { svg += '<line class="gridline" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(tv) + '" y2="' + y(tv) + '"/><text x="' + (L - 6) + '" y="' + (y(tv) + 4) + '" text-anchor="end">' + tv + '</text>'; });
    function bar(x, v, color) {
      var h = v / max * ph; if (h <= 0) return '';
      var yt = T + ph - h, r = Math.min(4, h);
      return '<path fill="' + color + '" d="M' + x + ',' + (T + ph) + 'V' + (yt + r) + 'Q' + x + ',' + yt + ' ' + (x + r) + ',' + yt + 'H' + (x + bw - r) + 'Q' + (x + bw) + ',' + yt + ' ' + (x + bw) + ',' + (yt + r) + 'V' + (T + ph) + 'Z"/>';
    }
    data.forEach(function (d, i) {
      var cx = L + slot * i + slot / 2;
      var dim = S.f.person && S.f.person !== d.p ? ' class="col dim"' : ' class="col"';
      svg += '<rect class="hit" data-person="' + esc(d.p) + '" data-total="' + d.total + '" data-done="' + d.done + '" x="' + (L + slot * i) + '" y="' + T + '" width="' + slot + '" height="' + (ph + B) + '"/>';
      svg += '<g' + dim + '>' + bar(cx - bw - 1, d.total, 'var(--brand)') + bar(cx + 1, d.done, ST.done.color) + '</g>';
      svg += '<text x="' + cx + '" y="' + (H - 12) + '" text-anchor="middle"' + (S.f.person === d.p ? ' style="fill:var(--brand);font-weight:700"' : '') + '>' + esc(shortName(d.p)) + (d.p === 'Chưa ghi tên' ? '?' : '') + '</text>';
    });
    return '<div class="legend" style="margin:0 0 6px"><span><i class="sw" style="background:var(--brand)"></i> Tổng task</span><span><i class="sw" style="background:' + ST.done.color + '"></i> Đã xong</span></div>' +
      '<div class="chart" id="people-chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Số task và số task đã xong của từng người">' + svg + '</svg></div>';
  }

  /* ======================================================================
   * 7. Render
   * ==================================================================== */
  var root = $('#app');
  function render() {
    applyTheme();
    var k = S.month;
    var lateCount = isWorking(k) ? stats(tasksOf(k), k).late : 0;
    var html = '<div class="app">' +
      '<aside class="sidebar"><div class="logo"><span class="logo-mark">HM</span><div>HMSG Marketing<small>Hoàn Mỹ Sài Gòn</small></div></div>' +
      personaSwitch() +
      '<nav class="nav" aria-label="Điều hướng">' + VIEWS.map(function (v) {
        return '<button data-act="view" data-view="' + v.id + '"' + (S.view === v.id ? ' aria-current="page"' : '') + '>' + icon(v.icon) + v.label +
          (v.id === 'checklist' && lateCount ? '<span class="badge" title="Task trễ hạn">' + lateCount + '</span>' : '') + '</button>';
      }).join('') +
      '<button data-act="settings">' + icon('gear') + 'Cài đặt</button></nav>' +
      sideFoot() + '</aside>' +
      '<main class="main">' + topbar() + pageHead() + brandBar() + filterChips() + (isWorking(k) ? '' : readonlyBanner()) + '<div id="view">' + renderView() + '</div>' +
      '<footer class="foot">© 2026 Phòng Marketing HMSG · Dashboard tiến độ · <a href="' + esc(CFG.SHEET_URL) + '" target="_blank" rel="noopener">Mở Google Sheet</a></footer></main>' +
      '<nav class="mobile-nav" aria-label="Điều hướng">' + VIEWS.slice(0, 5).map(function (v) {
        return '<button data-act="view" data-view="' + v.id + '"' + (S.view === v.id ? ' aria-current="page"' : '') + '>' + icon(v.icon) + v.label.replace(' nội dung', '') + '</button>';
      }).join('') + '</nav></div>';
    var active = document.activeElement && document.activeElement.id;
    var selStart = active === 'q' ? document.activeElement.selectionStart : null;
    root.innerHTML = html;
    if (active === 'q') { var q = $('#q'); q.focus(); try { q.setSelectionRange(selStart, selStart); } catch (e) { /* noop */ } }
    bindAfterRender();
    writeHash();
  }

  function personaSwitch() {
    var cur = persona();
    return '<div class="persona" role="group" aria-label="Không gian làm việc"><div class="persona-lbl">Không gian làm việc</div>' +
      '<button data-act="persona" data-person=""' + (cur ? '' : ' aria-pressed="true"') + '><span class="avatar sm team">' + icon('users') + '</span><span><b>Cả team</b><small>Tổng quan chung</small></span></button>' +
      ROLE_PEOPLE.map(function (p) {
        return '<button data-act="persona" data-person="' + esc(p) + '"' + (cur === p ? ' aria-pressed="true"' : '') + '>' + avatar(p, 'sm') + '<span><b>' + esc(p) + '</b><small>' + esc(ROLES[p].title) + '</small></span></button>';
      }).join('') + '</div>';
  }
  function brandBar() {
    if (S.view === 'bao-cao') return '';
    var k = S.month, base = filtered(k, ['brand', 'status']);
    var n = {}; base.forEach(function (t) { n[t.b] = (n[t.b] || 0) + 1; });
    return '<div class="brandbar" role="group" aria-label="Lọc theo khoa"><button data-act="brand" data-b=""' + (S.f.brand ? '' : ' aria-pressed="true"') + '>Tất cả khoa <span class="n">' + base.length + '</span></button>' +
      BRANDS.map(function (b) {
        return '<button data-act="brand" data-b="' + b.id + '" style="--bc:' + b.color + '"' + (S.f.brand === b.id ? ' aria-pressed="true"' : '') + '><i class="bdot"></i>' + esc(b.id === 'chung' ? 'Chung' : b.name) + ' <span class="n">' + (n[b.id] || 0) + '</span></button>';
      }).join('') + '</div>';
  }
  function sideFoot() {
    var m = S.meta || {};
    var dot = store.mode === 'local' ? 'warn' : S.online ? 'ok' : 'err';
    return '<div class="side-foot"><div><span class="dot ' + dot + '"></span> <b>' + esc(store.label) + '</b></div>' +
      '<div style="margin-top:4px">' + (m.syncedAt ? 'Đồng bộ sheet: ' + esc(m.syncedAt) : store.mode === 'local' ? 'Chưa kết nối Google Sheet' : '') + '</div>' +
      (m.user ? '<div>Đăng nhập: ' + esc(m.user) + '</div>' : '') + '</div>';
  }
  function topbar() {
    var canSync = store.mode !== 'local';
    var pSel = '<label class="sr-only" for="persona-sel">Không gian</label><select id="persona-sel" class="chip-btn show-sm"><option value="">Cả team</option>' + ROLE_PEOPLE.map(function (p) { return opt(p, shortName(p) + ' · ' + ROLES[p].title.split(' · ')[0], persona() === p); }).join('') + '</select>';
    return '<div class="topbar">' + pSel + '<label class="search">' + icon('search') + '<span class="sr-only">Tìm kiếm</span><input id="q" type="search" placeholder="Tìm task, hạng mục, người…" value="' + esc(S.f.q) + '" autocomplete="off"></label>' +
      '<div class="top-actions">' +
      '<button class="icon-btn" data-act="undo" title="Hoàn tác (Ctrl+Z)"' + (S.undo.length ? '' : ' disabled') + '>' + icon('undo') + '<span class="sr-only">Hoàn tác</span></button>' +
      '<button class="icon-btn' + (S.busy ? ' spin' : '') + '" data-act="sync" title="' + (canSync ? 'Đồng bộ lại từ Google Sheet' : 'Tải lại dữ liệu demo') + '">' + icon('sync') + '<span class="sr-only">Đồng bộ</span>' + (S.online ? '' : '<span class="pip"></span>') + '</button>' +
      '<button class="icon-btn" data-act="theme" title="Đổi giao diện sáng/tối">' + icon(isDark() ? 'sun' : 'moon') + '<span class="sr-only">Đổi giao diện</span></button>' +
      '<button class="icon-btn hide-sm" data-act="settings" title="Cài đặt">' + icon('gear') + '<span class="sr-only">Cài đặt</span></button>' +
      (S.me ? avatar(S.me) : '') + '</div></div>';
  }
  function greeting() { var h = now().getHours(); return h < 11 ? 'Chào buổi sáng!' : h < 14 ? 'Chào buổi trưa!' : h < 18 ? 'Chào buổi chiều!' : 'Chào buổi tối!'; }
  function pageHead() {
    var v = VIEWS.filter(function (x) { return x.id === S.view; })[0] || VIEWS[0];
    var pp = persona();
    var title = S.view === 'tong-quan' ? (pp ? 'Không gian của ' + shortName(pp) : greeting()) : v.label + (pp ? ' · ' + shortName(pp) : '');
    var sub = S.view === 'tong-quan' ? (pp ? ROLES[pp].title + ' · ' + monthLabel(S.month) : 'Đây là tiến độ team Marketing ' + monthLabel(S.month).toLowerCase() + ' trên ' + (BRANDS.length - 1) + ' khoa.') : monthLabel(S.month) + (isWorking(S.month) ? ' · tháng làm việc' : ' · tham khảo, chỉ xem');
    var sun = '<svg class="hello-ico" viewBox="0 0 48 48" aria-hidden="true"><circle cx="20" cy="20" r="9" fill="#ffc83d"/><g stroke="#ffc83d" stroke-width="3" stroke-linecap="round"><path d="M20 4v4M20 32v4M4 20h4M32 20h4M8.7 8.7l2.8 2.8M28.5 28.5l2.8 2.8M8.7 31.3l2.8-2.8M28.5 11.5l2.8-2.8"/></g><path d="M22 40h18a7 7 0 0 0 0-14 9 9 0 0 0-17 3 5.5 5.5 0 0 0-1 11z" fill="#dbe7ff"/></svg>';
    var opts = '<optgroup label="Tháng làm việc">' + workingKeys().slice().reverse().map(function (k) { return '<option value="' + k + '"' + (k === S.month ? ' selected' : '') + '>' + monthLabel(k) + '</option>'; }).join('') + '</optgroup>' +
      (refKeys().length ? '<optgroup label="Tham khảo (chỉ xem)">' + refKeys().slice().reverse().map(function (k) { return '<option value="' + k + '"' + (k === S.month ? ' selected' : '') + '>' + monthLabel(k) + '</option>'; }).join('') + '</optgroup>' : '');
    return '<div class="page-head">' + (S.view === 'tong-quan' && !pp ? sun : '') + '<div><h1>' + esc(title) + '</h1><p>' + esc(sub) + '</p></div>' +
      '<div class="head-right"><label class="sr-only" for="month-sel">Chọn tháng</label><select id="month-sel" class="chip-btn" title="Chọn tháng">' + opts + '</select>' +
      '<button class="btn" data-act="new-month">' + icon('copy') + 'Tạo tháng mới</button>' +
      (isWorking(S.month) ? '<button class="btn primary" data-act="add">' + icon('plus') + 'Thêm task</button>' : '') + '</div></div>';
  }
  function filterChips() {
    var c = [];
    if (S.f.person) c.push('<button class="fchip" data-act="clear" data-k="person">' + (persona() ? 'Không gian: ' : 'Người: ') + esc(S.f.person) + '<span>' + icon('x') + '</span></button>');
    if (S.f.brand) c.push('<button class="fchip" data-act="clear" data-k="brand">Khoa: ' + esc(BRAND[S.f.brand].name) + '<span>' + icon('x') + '</span></button>');
    if (S.f.type) c.push('<button class="fchip" data-act="clear" data-k="type">Loại việc: ' + esc(TYPES[S.f.type]) + '<span>' + icon('x') + '</span></button>');
    if (S.f.day) c.push('<button class="fchip" data-act="clear" data-k="day">Ngày ' + S.f.day + '/' + parseKey(S.month).m + '<span>' + icon('x') + '</span></button>');
    if (S.f.status) c.push('<button class="fchip" data-act="clear" data-k="status">Trạng thái: ' + esc(statusLabel(S.f.status)) + '<span>' + icon('x') + '</span></button>');
    if (S.f.q) c.push('<button class="fchip" data-act="clear" data-k="q">Tìm: “' + esc(S.f.q) + '”<span>' + icon('x') + '</span></button>');
    if (c.length > 1) c.push('<button class="btn sm ghost" data-act="clear-all">Bỏ lọc tất cả</button>');
    return '<div class="filters">' + c.join('') + '</div>';
  }
  function statusLabel(s) { return s === 'late' ? 'Trễ hạn' : s === 'open' ? 'Chưa xong' : ST[s] ? stL(s) : s; }
  function readonlyBanner() {
    return '<div class="readonly-banner">' + icon('alert') + '<span>Đây là tháng tham khảo, chỉ xem. Muốn làm tiếp, bấm <b>Tạo tháng mới</b> và chọn tháng này làm tháng gốc.</span></div>';
  }
  function renderView() {
    switch (S.view) {
      case 'checklist': return viewChecklist();
      case 'kanban': return viewKanban();
      case 'lich': return viewCalendar();
      case 'thanh-vien': return viewTeam();
      case 'thuong-hieu': return viewBrands();
      case 'bao-cao': return viewReport();
      default: return viewOverview();
    }
  }

  /* ---------- Tổng quan ---------- */
  function deltaChip(curV, prevV, unit, invert, neutral) {
    if (prevV == null) return '<span class="delta flat">—</span>';
    var d = curV - prevV;
    var good = invert ? d < 0 : d > 0;
    var cls = d === 0 || neutral ? 'flat' : good ? 'up' : 'down';
    return '<span class="delta ' + cls + '">' + (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '') + Math.abs(d) + (unit || '') + '</span>';
  }
  function viewOverview() {
    if (persona()) return viewWorkspace(persona());
    var k = S.month;
    var list = filtered(k, ['status']);
    var c = stats(list, k);
    var pk = prevKey(k), hasPrev = tasksOf(pk).length > 0;
    var pc = null;
    if (hasPrev) {
      var save = S.f.day; S.f.day = null;
      pc = stats(filtered(pk, ['status', 'day']), pk); S.f.day = save;
    }
    var vs = '<span class="vs">so với ' + monthLabel(pk, true) + '</span>';
    function stat(cls, ico, lbl, val, extra, st) {
      return '<button class="card stat ' + cls + '" data-act="filter-status" data-st="' + st + '" aria-pressed="' + (S.f.status === st) + '">' +
        icon('chev', 'chev') + '<div class="ico">' + icon(ico) + '</div><div class="lbl">' + lbl + '</div><div class="val">' + val + '</div><div class="meta">' + extra + '</div></button>';
    }
    var stHtml = '<div class="grid stats">' +
      stat('t-green', 'target', 'Hoàn thành', c.pct + '<small>%</small>', deltaChip(c.pct, pc && pc.pct, '%') + vs, 'done') +
      stat('t-blue', 'list', 'Tổng task', c.total, deltaChip(c.total, pc && pc.total, '', false, true) + vs, 'open') +
      stat('t-yellow', 'bolt', 'Đang làm / chờ duyệt', c.doing + c.review, '<span>' + c.wait + ' delay/chờ · ' + c.todo + ' chưa cập nhật</span>', 'doing') +
      stat('t-red', 'clock', 'Trễ hạn', c.late, isWorking(k) ? '<span>' + (c.late ? 'Cần xử lý ngay' : 'Không có task trễ') + '</span>' : '<span>Tháng tham khảo</span>', 'late') +
      '</div>';

    var daily = '<div class="card"><div class="card-head"><div><h2>Tiến độ theo ngày</h2><p>' + (S.dailyMode === 'day' ? 'Số task được lên lịch mỗi ngày, tô màu theo trạng thái. Bấm cột để lọc.' : 'Burn-up: task đã xong cộng dồn so với kế hoạch.') + '</p></div>' +
      '<div class="seg" style="margin-left:auto" role="group" aria-label="Kiểu biểu đồ"><button data-act="daily-mode" data-mode="day" aria-pressed="' + (S.dailyMode === 'day') + '">Theo ngày</button><button data-act="daily-mode" data-mode="cum" aria-pressed="' + (S.dailyMode === 'cum') + '">Tích lũy</button></div></div>' +
      dailyChart(k) + dailySummary(k) + '</div>';

    var all = stats(filtered(k, ['status']), k);
    var donutCard = '<div class="card"><div class="card-head"><div><h2>Phân bổ trạng thái</h2><p>Bấm để lọc checklist</p></div></div>' + donut(all) +
      '<ul class="st-list">' + STATUSES.map(function (s) {
        return '<li><button data-act="filter-status" data-st="' + s + '" aria-pressed="' + (S.f.status === s) + '"><i class="sw" style="background:' + ST[s].color + ';border-radius:50%"></i><span>' + stL(s) + '</span><span class="pct">' + pct(all[s], all.total) + '%</span><span class="n">' + all[s] + '</span></button></li>';
      }).join('') + '</ul></div>';

    var ppl = peopleOf(k);
    var goals = ppl.map(function (p) {
      var l = tasksOf(k).filter(function (t) { return t.p === p && passText(t); });
      var cc = stats(l, k);
      var cfgT = kpiTarget(p, k, null);
      var target = (S.state.kpi[k] || {})[p] || cfgT || cc.active;
      var pr = Math.min(100, pct(cc.done, target));
      return '<div class="goal" data-act="filter-person" data-person="' + esc(p) + '">' + avatar(p, 'sm') + '<div><div class="goal-name">' + esc(p) + (cc.late ? ' <small style="color:var(--st-cancel)">· ' + cc.late + ' trễ</small>' : '') + '</div>' +
        '<div class="goal-sub"><span>' + cc.done + ' / ' + target + ' task' + ((S.state.kpi[k] || {})[p] ? ' (KPI)' : cfgT ? ' (KPI Sheet)' : '') + '</span><span>' + pr + '%</span></div>' +
        '<div class="bar stack">' + ['done', 'review', 'doing', 'wait'].map(function (s) { var w = target ? cc[s] / Math.max(target, cc.active) * 100 : 0; return w ? '<i style="width:' + w + '%;background:' + ST[s].color + '"></i>' : ''; }).join('') + '</div></div></div>';
    }).join('');
    var goalCard = '<div class="card"><div class="card-head"><div><h2>Tiến độ KPI theo người</h2><p>Đã xong / mục tiêu tháng</p></div>' + (isWorking(k) ? '<button class="link" data-act="kpi">Đặt KPI</button>' : '') + '</div>' + (goals || '<div class="empty">Chưa có task</div>') + '</div>';


    var feed = recentActivity(k).slice(0, 6).map(function (a) {
      var s = ST[a.to] || ST.todo;
      return '<li><span class="ic" style="background:' + s.color + '22;color:' + s.color + '">' + icon(a.to === 'done' ? 'tick' : a.to === 'cancel' ? 'x' : a.to === 'new' ? 'plus' : 'bolt') + '</span>' +
        '<div style="min-width:0"><div class="tt">' + esc(a.t.t) + '</div><div class="ss">' + esc(a.t.p) + ' · ' + esc(a.txt) + '</div></div><div class="tm">' + esc(a.when) + '</div></li>';
    }).join('');
    var feedCard = '<div class="card"><div class="card-head"><div><h2>Hoạt động gần đây</h2><p>Cập nhật trạng thái mới nhất</p></div><button class="link" data-act="view" data-view="checklist">Xem tất cả</button></div>' +
      (feed ? '<ul class="feed">' + feed + '</ul>' : '<div class="empty">Chưa có cập nhật nào trong tháng này.<br>Tick ✓ một task để bắt đầu.</div>') + '</div>';

    var up = upcoming(k);
    var table = '<div class="card"><div class="card-head"><div><h2>' + (up.title) + '</h2><p>' + up.sub + '</p></div><button class="link" data-act="view" data-view="checklist">Xem checklist</button></div>' +
      (up.rows.length ? '<div class="table-wrap"><table><thead><tr><th>Ngày</th><th>Task</th><th class="hide-sm">Hạng mục</th><th class="hide-sm">Người</th><th>Trạng thái</th></tr></thead><tbody>' +
        up.rows.map(function (t) {
          var nd = up.dayOf(t);
          return '<tr class="click" data-act="edit" data-id="' + esc(t.id) + '"><td style="white-space:nowrap">' + (nd ? DOW[dow(k, nd)] + ', ' + nd + '/' + parseKey(k).m : '—') + '</td><td><b style="font-weight:600">' + esc(trunc(t.t, 60)) + '</b></td><td class="hide-sm"><span class="pill cat">' + esc(t.c) + '</span></td><td class="hide-sm">' + esc(t.p) + '</td><td>' + statusPill(t, k) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">Không có task nào.</div>') + '</div>';


    var insight = c.total ? (c.pct >= 80 ? 'Team đã hoàn thành ' + c.pct + '% công việc. Giữ vững phong độ nhé!' : c.late ? 'Có ' + c.late + ' task đang trễ hạn. Ưu tiên xử lý hoặc dời lịch để tiến độ không bị dồn.' : 'Team đang ở mức ' + c.pct + '% hoàn thành. Cập nhật trạng thái hằng ngày để số liệu luôn chính xác.') : 'Tháng này chưa có task. Bấm “Thêm task” hoặc “Tạo tháng mới” để bắt đầu.';
    var banner = '<div class="banner"><span class="bi">' + icon('spark') + '</span><div><b>Gợi ý cho hôm nay</b><span>' + esc(insight) + '</span></div><button class="btn primary" data-act="' + (c.late ? 'show-late' : 'view') + '" data-view="checklist">' + (c.late ? 'Xem task trễ' : 'Mở checklist') + '</button></div>';

    var roles = '<div class="sec-title"><h2>Không gian theo vị trí</h2><p>Mỗi người một bảng làm việc riêng: nhãn trạng thái, đầu ra và mẫu quy trình theo đúng công việc.</p></div>' +
      '<div class="grid role-grid">' + ROLE_PEOPLE.map(function (p) { return roleCard(p, k); }).join('') + '</div>';
    return stHtml + '<div class="grid row-2">' + daily + donutCard + '</div>' + roles +
      '<div class="grid row-3">' + brandSplitCard(k) + typeCard(k) + goalCard + '</div>' +
      '<div class="grid row-2">' + table + feedCard + '</div>' + (S.f.brand ? historyCard(k) : '') + banner;
  }

  /* ---------- Khối dùng chung: thương hiệu, loại việc, vai trò ---------- */
  function countBy(list, fn) { var o = {}; list.forEach(function (t) { var x = fn(t); o[x] = (o[x] || 0) + 1; }); return o; }
  function brandSplitCard(k, title) {
    var list = filtered(k, ['brand', 'status']);
    var max = 1, rows = BRANDS.map(function (b) {
      var l = list.filter(function (t) { return t.b === b.id; }), c = stats(l, k);
      max = Math.max(max, c.total); return { b: b, c: c };
    });
    var body = rows.map(function (r) {
      var w = r.c.total / max * 100, wd = r.c.total ? r.c.done / r.c.total * 100 : 0;
      return '<button class="hbar" data-act="brand" data-b="' + r.b.id + '" aria-pressed="' + (S.f.brand === r.b.id) + '" style="--bc:' + r.b.color + '">' +
        '<span class="hb-lbl"><i class="bdot"></i>' + esc(r.b.id === 'chung' ? 'Chung / nội bộ' : r.b.name) + '</span>' +
        '<span class="hb-track"><span class="hb-fill" style="width:' + w + '%"><span class="hb-done" style="width:' + wd + '%"></span></span></span>' +
        '<span class="hb-n"><b>' + r.c.total + '</b> · ' + r.c.pct + '%</span></button>';
    }).join('');
    return '<div class="card"><div class="card-head"><div><h2>' + (title || 'Theo khoa') + '</h2><p>Số task · % xong. Phần đậm là đã xong. Bấm để lọc.</p></div><button class="link" data-act="view" data-view="thuong-hieu">Chi tiết</button></div><div class="hbars">' + body + '</div></div>';
  }
  function typeCard(k, title) {
    var list = filtered(k, ['type', 'status']);
    var by = {}; list.forEach(function (t) { var w = workType(t); (by[w] = by[w] || []).push(t); });
    var keys = Object.keys(by).sort(function (a, b) { return by[b].length - by[a].length; });
    var max = keys.length ? by[keys[0]].length : 1;
    var body = keys.map(function (w) {
      var l = by[w], dn = l.filter(function (t) { return t.s === 'done'; }).length;
      return '<button class="hbar" data-act="type" data-type="' + w + '" aria-pressed="' + (S.f.type === w) + '" style="--bc:var(--brand)">' +
        '<span class="hb-lbl">' + esc(TYPES[w]) + '</span><span class="hb-track"><span class="hb-fill" style="width:' + (l.length / max * 100) + '%"><span class="hb-done" style="width:' + (dn / l.length * 100) + '%"></span></span></span>' +
        '<span class="hb-n"><b>' + l.length + '</b> · ' + dn + ' xong</span></button>';
    }).join('');
    return '<div class="card"><div class="card-head"><div><h2>' + (title || 'Theo loại công việc') + '</h2><p>Tự nhận diện từ hạng mục và tên task</p></div></div>' + (body ? '<div class="hbars">' + body + '</div>' : '<div class="empty">Chưa có task</div>') + '</div>';
  }
  function outputStats(p, k, list) {
    var r = ROLES[p];
    return r.outputs.map(function (o) {
      var ty = outputTypes(r, o);
      var l = list.filter(function (t) { return ty.indexOf(workType(t)) >= 0 && !OPS.isDaily(t); });
      var cfg = kpiTarget(p, k, ty), auto = cfg == null ? kpiAuto(p, k, ty) : null;
      return { o: o, total: l.length, done: l.filter(function (t) { return t.s === 'done'; }).length, tgt: cfg != null ? cfg : auto, auto: cfg == null && auto != null };
    });
  }
  function roleCard(p, k) {
    var r = ROLES[p];
    var list = filtered(k, ['person', 'status']).filter(function (t) { return t.p === p; }), c = stats(list, k);
    var bc = countBy(list, function (t) { return t.b; });
    return '<div class="card rcard"><div class="rcard-top">' + avatar(p) + '<div><b>' + esc(p) + '</b><span>' + icon(r.icon) + esc(r.title) + '</span></div><span class="pc">' + c.pct + '%</span></div>' +
      '<div class="bar stack">' + STATUSES.map(function (s) { return c[s] ? '<i style="width:' + (c[s] / c.total * 100) + '%;background:' + ST[s].color + '" title="' + esc(stL(s, p)) + ': ' + c[s] + '"></i>' : ''; }).join('') + '</div>' +
      '<div class="outs">' + outputStats(p, k, list).map(function (x) { return '<div><b>' + x.done + '<small>/' + x.total + '</small></b><span>' + esc(x.o.label) + '</span></div>'; }).join('') + '</div>' +
      '<div class="rcard-foot"><span class="bdots">' + BRANDS.filter(function (b) { return bc[b.id]; }).map(function (b) { return '<span style="--bc:' + b.color + '" title="' + esc(b.name) + '"><i class="bdot"></i>' + bc[b.id] + '</span>'; }).join('') + '</span>' +
      (c.late ? '<span class="pill late">' + c.late + ' trễ</span>' : '') + '<button class="btn sm" data-act="persona" data-person="' + esc(p) + '">Mở không gian ' + icon('chev') + '</button></div></div>';
  }
  function kpiYearOf(p) {
    var ky = (S.extra && S.extra.kpiYear) || [];
    for (var i = 0; i < ky.length; i++) for (var j = 0; j < ky[i].blocks.length; j++) if (ky[i].blocks[j].person === p) return ky[i].blocks[j];
    return null;
  }
  function fmtN(n) { return n == null ? '—' : Number(n).toLocaleString('vi-VN'); }
  function kpiYearCard(p) {
    var b = kpiYearOf(p);
    if (!b) return '<div class="card"><div class="card-head"><div><h2>KPI năm</h2><p>Chưa đọc được tab “KPI Năm” cho ' + esc(p) + '</p></div></div><div class="empty">Đồng bộ sheet để lấy KPI năm.</div></div>';
    var t = b.total, pc = t.kpi ? Math.round((t.cur || 0) / t.kpi * 100) : 0;
    var rows = b.rows.filter(function (x) { return x.kpi; }).sort(function (a, c) { return (c.kpi || 0) - (a.kpi || 0); }).slice(0, 6);
    return '<div class="card"><div class="card-head"><div><h2>KPI năm 2026</h2><p>Từ tab “KPI Năm” · hiện tại / mục tiêu</p></div><button class="link" data-act="view" data-view="bao-cao">Xem đủ</button></div>' +
      '<div class="kpi-big"><b>' + fmtN(t.cur) + '</b><span>/ ' + fmtN(t.kpi) + ' · ' + pc + '%</span></div><div class="bar"><i style="width:' + Math.min(100, pc) + '%;background:var(--brand)"></i></div>' +
      '<ul class="kpi-rows">' + rows.map(function (x) { var q = Math.min(100, Math.round((x.cur || 0) / x.kpi * 100)); return '<li><span title="' + esc(x.label) + '">' + esc(trunc(x.label, 34)) + '</span><span class="kr-bar"><i style="width:' + q + '%"></i></span><b>' + fmtN(x.cur || 0) + '/' + fmtN(x.kpi) + '</b></li>'; }).join('') + '</ul></div>';
  }

  /* ---------- Không gian làm việc theo vai trò ---------- */
  /** Ảnh đại diện trong khung kiểu content creator (cột "Ảnh đại diện" ở tab CẤU HÌNH - Thành viên). Ảnh lỗi thì hiện avatar. */
  function creatorFrame(p, r) {
    return '<figure class="cframe" aria-label="Ảnh ' + esc(p) + '"><div class="cframe-in">' + avatar(p, 'lg') +
      '<img src="' + esc(imgSrc(r.photo, 600)) + '" alt="' + esc(p) + '" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'">' +
      '<i class="cf-bar"><b></b><b></b><b></b></i><span class="cf-rec"><i></i>REC</span><i class="cf-c tl"></i><i class="cf-c tr"></i><i class="cf-c bl"></i><i class="cf-c br"></i>' +
      '<figcaption>@' + esc(shortName(p).toLowerCase()) + '</figcaption></div></figure>';
  }
  function viewWorkspace(p) {
    var k = S.month, r = ROLES[p], ro = !isWorking(k);
    var list = filtered(k, ['status']), c = stats(list, k);
    var bc = countBy(list, function (t) { return t.b; });
    var ring = (function () { var R = 34, C = 2 * Math.PI * R, v = c.pct / 100; return '<svg class="ring" viewBox="0 0 84 84" role="img" aria-label="Hoàn thành ' + c.pct + '%"><circle cx="42" cy="42" r="' + R + '" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="9"/><circle cx="42" cy="42" r="' + R + '" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (C * v) + ' ' + C + '" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle" fill="#fff" font-size="18" font-weight="800">' + c.pct + '%</text></svg>'; })();
    var hero = '<div class="hero' + (r.photo ? ' has-photo' : '') + '"><div class="hero-main">' + (r.photo ? creatorFrame(p, r) : avatar(p, 'lg')) + '<div><div class="hero-role">' + icon(r.icon) + esc(r.title) + '</div><h2>' + esc(p) + '</h2><p>' + esc(r.desc) + '</p>' +
      '<div class="hero-brands">' + BRANDS.map(function (b) { return '<span style="--bc:' + b.color + '"' + (bc[b.id] ? '' : ' class="dim"') + '><i class="bdot"></i>' + esc(b.id === 'chung' ? 'Chung' : b.name) + ' · ' + (bc[b.id] || 0) + '</span>'; }).join('') + '</div></div></div>' +
      '<div class="hero-side">' + ring + '<div><b>' + c.done + '/' + c.active + '</b><span>việc ' + esc(stL('done', p).toLowerCase()) + '</span></div></div>' +
      (ro ? '' : '<div class="hero-actions"><span>Tạo nhanh theo quy trình:</span>' + r.wf.map(function (w) { return '<button class="btn sm" data-act="add-wf" data-wf="' + w + '">' + icon('plus') + esc(WORKFLOWS[w].name) + '</button>'; }).join('') + '</div>') + '</div>';
    var outs = outputStats(p, k, list);
    var tiles = '<div class="grid stats">' + outs.slice(0, 3).map(function (x, i) {
      return '<div class="card stat ' + ['t-blue', 't-purple', 't-green'][i] + '"><div class="ico">' + icon(x.o.icon) + '</div><div class="lbl">' + esc(x.o.label) + '</div><div class="val">' + x.done + '<small>/' + (x.tgt != null ? x.tgt : x.total) + '</small></div><div class="meta"><span>' + (x.tgt != null ? (x.auto ? 'Mục tiêu ' + x.tgt + ' (TB 3 tháng)' : 'Mục tiêu tháng ' + x.tgt) + ' · ' + pct(x.done, x.tgt) + '% · ' + x.total + ' việc' : esc(stL('done', p)) + ' / tổng việc') + '</span></div></div>';
    }).join('') +
      '<button class="card stat t-red" data-act="filter-status" data-st="late" aria-pressed="' + (S.f.status === 'late') + '">' + icon('chev', 'chev') + '<div class="ico">' + icon('clock') + '</div><div class="lbl">Trễ hạn</div><div class="val">' + c.late + '</div><div class="meta"><span>' + (c.doing + c.review) + ' ' + esc(stL('doing', p).toLowerCase()) + ' · ' + c.wait + ' ' + esc(stL('wait', p).toLowerCase()) + '</span></div></button></div>';
    // Việc cần làm hôm nay
    var cur = currentMonthKey(), td = todayParts().d, open = list.filter(function (t) { return t.s !== 'done' && t.s !== 'cancel'; });
    var focus = [], seen = {};
    function addF(t, why) { if (!seen[t.id]) { seen[t.id] = 1; focus.push({ t: t, why: why }); } }
    if (k === cur) {
      open.filter(function (t) { return isLate(t, k); }).forEach(function (t) { addF(t, 'Trễ hạn'); });
      open.filter(function (t) { return t.d.indexOf(td) >= 0; }).forEach(function (t) { addF(t, 'Hôm nay'); });
      open.filter(function (t) { return t.s === 'doing' || t.s === 'review'; }).forEach(function (t) { addF(t, stL(t.s, p)); });
      open.filter(function (t) { return t.d.some(function (d) { return d > td && d <= td + 3; }); }).forEach(function (t) { addF(t, 'Sắp tới'); });
    } else open.forEach(function (t) { addF(t, 'Chưa xong'); });
    var focusCard = '<div class="card"><div class="card-head"><div><h2>' + (k === cur ? 'Việc cần làm hôm nay' : 'Việc chưa xong') + '</h2><p>' + (k === cur ? 'Trễ hạn, lịch hôm nay, đang làm và 3 ngày tới' : monthLabel(k)) + '</p></div><button class="link" data-act="view" data-view="checklist">Checklist</button></div>' +
      (focus.length ? '<div class="focus">' + focus.slice(0, 8).map(function (f) { return '<div class="focus-why">' + esc(f.why) + '</div>' + taskRow(f.t, k, ro); }).join('') + '</div>' : '<div class="empty">Không còn việc tồn đọng. Tuyệt vời!</div>') + '</div>';
    var daily = '<div class="card"><div class="card-head"><div><h2>Lịch làm việc theo ngày</h2><p>Màu theo trạng thái · bấm cột để lọc</p></div></div>' + dailyChart(k) + dailySummary(k) + '</div>';
    var feed = recentActivity(k).slice(0, 5).map(function (a) {
      var s2 = ST[a.to] || ST.todo;
      return '<li><span class="ic" style="background:' + s2.color + '22;color:' + s2.color + '">' + icon(a.to === 'done' ? 'tick' : 'bolt') + '</span><div style="min-width:0"><div class="tt">' + esc(a.t.t) + '</div><div class="ss">' + esc(a.txt) + '</div></div><div class="tm">' + esc(a.when) + '</div></li>';
    }).join('');
    var feedCard = '<div class="card"><div class="card-head"><div><h2>Cập nhật gần đây</h2><p>Lịch sử trạng thái của ' + esc(shortName(p)) + '</p></div></div>' + (feed ? '<ul class="feed">' + feed + '</ul>' : '<div class="empty">Chưa có cập nhật trong tháng.</div>') + '</div>';
    return hero + tiles + waitingCard(p) + dailyCard(p, k) + '<div class="grid row-2">' + focusCard + kpiYearCard(p) + '</div>' + '<div class="grid" style="margin-bottom:16px">' + daily + '</div>' +
      '<div class="grid row-3">' + brandSplitCard(k, 'Việc theo khoa') + typeCard(k, 'Loại công việc') + feedCard + '</div>' + historyCard(k);
  }

  /* ---------- Bảng giá (tab "BẢNG GIÁ - …" trên Sheet; chỉ hiện ở trang Thương hiệu) ---------- */
  function imgSrc(ref, w) { return !ref ? '' : ref.id ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(ref.id) + '&sz=w' + (w || 400) : ref.url || ''; }
  /** Ảnh lỗi (file chưa chia sẻ, link sai) thì ẩn đi, chỉ còn nền màu thương hiệu. */
  function prodImg(ref, w) { var u = imgSrc(ref, w); return u ? '<img src="' + esc(u) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'">' : ''; }
  function pricesBy() {
    var out = {};
    ((S.extra && S.extra.prices) || []).forEach(function (p) { var b = OPS.brandFromName(p.b) || 'chung'; (out[b] = out[b] || []).push(p); });
    return out;
  }
  function priceUrl() {
    var l = (S.extra && S.extra.prices) || [];
    return CFG.SHEET_URL + (l.length && l[0].gid != null ? '#gid=' + l[0].gid : '');
  }
  function priceSection() {
    var by = pricesBy(), all = (S.extra && S.extra.prices) || [];
    var head = '<div class="card-head"><div><h2>Bảng giá sản phẩm</h2><p>Giá bán lẻ lấy từ tab “BẢNG GIÁ - Sản phẩm” trên Sheet. Team sửa giá ở đó, dashboard tự cập nhật.</p></div>' +
      '<a class="btn sm" href="' + esc(priceUrl()) + '" target="_blank" rel="noopener">Sửa bảng giá ↗</a></div>';
    if (!all.length) return '<section class="card" style="margin-top:16px">' + head + '<div class="empty">Chưa có bảng giá. Tạo tab “BẢNG GIÁ - Sản phẩm” với các cột: Khoa, Dòng sản phẩm, Tên sản phẩm, Dung tích, Giá bán lẻ (đ), Hình ảnh (link Drive), Ghi chú.</div></section>';
    var show = BRANDS.filter(function (b) { return by[b.id] && (!S.f.brand || S.f.brand === b.id); });
    var body = show.map(function (b) {
      var groups = {}, order = [];
      by[b.id].forEach(function (p) { var g = p.line || ''; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(p); });
      return '<div class="price-brand" style="--bc:' + b.color + '"><h3><span class="bmark">' + esc(b.short) + '</span>' + esc(b.id === 'chung' ? 'Chung' : b.name) + ' <span class="n">' + by[b.id].length + ' sản phẩm</span></h3>' +
        order.map(function (g) {
          return (g ? '<h4>' + esc(g) + '</h4>' : '') + '<div class="price-grid">' + groups[g].map(function (p) {
            var k = (p.name + ' ' + p.size + ' ' + p.line + ' ' + p.note).toLowerCase();
            return '<div class="ptile" data-k="' + esc(k) + '" title="' + esc(p.name + (p.note ? ' · ' + p.note : '')) + '"><div class="ptile-img"><span class="ptile-ph">' + esc(b.short) + '</span>' + prodImg(p.img, 400) + '</div>' +
              '<div class="ptile-body"><b>' + esc(p.name) + '</b><span>' + esc(p.size || ' ') + '</span>' + (p.price != null ? '<em>' + fmtN(p.price) + 'đ</em>' : '<em class="nop">Chưa có giá</em>') + '</div></div>';
          }).join('') + '</div>';
        }).join('') + '</div>';
    }).join('');
    var miss = all.filter(function (p) { return p.price == null; }).length, noImg = all.filter(function (p) { return !p.img; });
    return '<section class="card price-card" style="margin-top:16px">' + head +
      '<div class="toolbar"><label class="sr-only" for="price-q">Tìm sản phẩm</label><input id="price-q" class="chip-btn" type="search" placeholder="Tìm tên sản phẩm, dung tích…">' +
      (miss ? '<span class="pill chk">' + miss + ' sản phẩm chưa có giá</span>' : '') +
      (noImg.length ? '<span class="pill chk" title="' + esc(noImg.map(function (p) { return p.name + (p.size ? ' ' + p.size : ''); }).join('\n')) + '">' + noImg.length + ' sản phẩm chưa có hình</span>' : '') + '</div>' +
      (body || '<div class="empty">Khoa đang lọc chưa có sản phẩm trong bảng giá</div>') + '</section>';
  }
  /* ---------- Thương hiệu ---------- */
  function viewBrands() {
    var k = S.month, list = filtered(k, ['brand', 'status']), prices = pricesBy();
    var cards = BRANDS.map(function (b) {
      var l = list.filter(function (t) { return t.b === b.id; }), c = stats(l, k);
      var pc = countBy(l, function (t) { return t.p; }), tc = countBy(l, workType);
      var topT = Object.keys(tc).sort(function (a, x) { return tc[x] - tc[a]; }).slice(0, 3);
      var recent = l.filter(function (t) { return t.s !== 'cancel'; }).slice(0, 3);
      // Nền thẻ = 1 sản phẩm đại diện: sản phẩm có ghi "đại diện" ở cột Ghi chú, không có thì lấy sản phẩm có hình đầu tiên.
      var pics = (prices[b.id] || []).filter(function (p) { return p.img; });
      var rep = pics.filter(function (p) { return /đại diện/i.test(p.note || ''); })[0] || pics[0];
      // Chưa có hình thì dùng bìa màu thương hiệu, để các thẻ thẳng hàng.
      var bg = '<div class="bcard-bg' + (rep ? '' : ' ph') + '" aria-hidden="true"><span>' + esc(b.id === 'chung' ? 'HMSG' : b.name) + '</span>' + (rep ? prodImg(rep.img, 700) : '') + '</div>';
      return '<div class="card bcard has-bg" style="--bc:' + b.color + '"><div class="bcard-band"></div>' + bg + '<div class="bcard-head"' + (rep ? ' title="Nền: ' + esc(rep.name) + '"' : '') + '><span class="bmark">' + esc(b.short) + '</span><div><b>' + esc(b.name) + '</b><span>' + esc(b.desc) + '</span></div><span class="pc">' + c.pct + '%</span></div>' +
        '<div class="bar stack">' + STATUSES.map(function (s) { return c[s] ? '<i style="width:' + (c[s] / c.total * 100) + '%;background:' + ST[s].color + '" title="' + esc(stL(s)) + ': ' + c[s] + '"></i>' : ''; }).join('') + '</div>' +
        '<div class="pcard-nums"><div><b>' + c.total + '</b><span>Task</span></div><div><b>' + c.done + '</b><span>Xong</span></div><div><b style="color:' + (c.late ? 'var(--st-cancel)' : 'inherit') + '">' + c.late + '</b><span>Trễ</span></div></div>' +
        '<div class="bcard-ppl">' + Object.keys(pc).sort(function (a, x) { return pc[x] - pc[a]; }).map(function (p) { return '<span title="' + esc(p) + '">' + avatar(p, 'xs') + esc(shortName(p)) + ' · ' + pc[p] + '</span>'; }).join('') + '</div>' +
        '<div class="task-meta">' + topT.map(function (w) { return '<span class="pill cat">' + esc(TYPES[w]) + ' · ' + tc[w] + '</span>'; }).join('') + '</div>' +
        (recent.length ? '<ul class="bcard-list">' + recent.map(function (t) { return '<li data-act="edit" data-id="' + esc(t.id) + '"><i class="sw" style="background:' + ST[t.s].color + '"></i><span>' + esc(trunc(t.t, 46)) + '</span></li>'; }).join('') + '</ul>' : '<div class="empty" style="padding:10px">Chưa có task</div>') +
        '<button class="btn sm" data-act="brand-open" data-b="' + b.id + '">Xem checklist ' + esc(b.short) + ' ' + icon('chev') + '</button></div>';
    }).join('');
    var ppl = peopleOf(k);
    var matrix = '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>Khoa × thành viên</h2><p>Đã xong / tổng task · ' + monthLabel(k) + '</p></div></div><div class="table-wrap"><table><thead><tr><th>Khoa</th>' + ppl.map(function (p) { return '<th class="num">' + esc(shortName(p)) + '</th>'; }).join('') + '<th class="num">Tổng</th></tr></thead><tbody>' +
      BRANDS.map(function (b) {
        var row = list.filter(function (t) { return t.b === b.id; });
        return '<tr class="click" data-act="brand" data-b="' + b.id + '"><td><span class="pill brand" style="--bc:' + b.color + '"><i></i>' + esc(b.name) + '</span></td>' + ppl.map(function (p) { var l = row.filter(function (t) { return t.p === p; }); return '<td class="num">' + (l.length ? l.filter(function (t) { return t.s === 'done'; }).length + '/' + l.length : '<span style="color:var(--ink-3)">–</span>') + '</td>'; }).join('') + '<td class="num"><b>' + row.filter(function (t) { return t.s === 'done'; }).length + '/' + row.length + '</b></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    var keys = allKeys(), maxN = 1;
    var grid = keys.map(function (kk) { var o = countBy(tasksOf(kk).filter(function (t) { return !S.f.person || t.p === S.f.person; }), function (t) { return t.b; }); BRANDS.forEach(function (b) { maxN = Math.max(maxN, o[b.id] || 0); }); return o; });
    var trend = '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>Khoa qua các tháng</h2><p>Số task mỗi tháng trên toàn bộ dữ liệu sheet' + (S.f.person ? ' · ' + esc(S.f.person) : '') + '</p></div></div><div class="table-wrap"><table class="heat"><thead><tr><th>Tháng</th>' + BRANDS.map(function (b) { return '<th class="num"><span class="pill brand" style="--bc:' + b.color + '"><i></i>' + esc(b.short) + '</span></th>'; }).join('') + '<th class="num">Tổng</th></tr></thead><tbody>' +
      keys.slice().reverse().map(function (kk) {
        var o = grid[keys.indexOf(kk)], tot = 0;
        return '<tr class="click" data-act="goto-month" data-m="' + kk + '"><td>' + monthLabel(kk) + '</td>' + BRANDS.map(function (b) { var n = o[b.id] || 0; tot += n; return '<td class="num" style="--bc:' + b.color + ';--a:' + Math.round(n / maxN * 50) + '%"><span>' + (n || '·') + '</span></td>'; }).join('') + '<td class="num"><b>' + tot + '</b></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    var ro = !isWorking(k), un = list.filter(function (t) { return t.b === 'chung'; });
    var unCard = un.length ? '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>Task đang xếp “Chung / nội bộ” (' + un.length + ')</h2><p>Sheet không ghi tên khoa nên hệ thống chưa nhận ra. Chọn các task rồi gắn đúng khoa; việc chung của công ty thì để nguyên.</p></div></div>' +
      (ro ? '' : '<div class="toolbar"><label class="check-row"><input type="checkbox" id="brand-all"> Chọn tất cả</label><label class="sr-only" for="brand-to">Gắn khoa</label><select id="brand-to" class="chip-btn"><option value="">Gắn khoa…</option>' + BRANDS.filter(function (b) { return b.id !== 'chung'; }).map(function (b) { return opt(b.id, b.name); }).join('') + '</select><button class="btn sm primary" data-act="bulk-brand">Gắn cho task đã chọn</button></div>') +
      '<div class="table-wrap"><table><thead><tr>' + (ro ? '' : '<th></th>') + '<th>Task</th><th class="hide-sm">Hạng mục</th><th>Người</th></tr></thead><tbody>' +
      un.map(function (t) { return '<tr>' + (ro ? '' : '<td><input type="checkbox" class="brand-cb" value="' + esc(t.id) + '" aria-label="Chọn ' + esc(t.t) + '"></td>') + '<td>' + esc(t.t) + '</td><td class="hide-sm">' + esc(t.c) + '</td><td>' + esc(shortName(t.p)) + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>' : '';
    var pj = projectCards(everyTask(true));
    var pjCard = pj ? '<section class="card history" style="margin-top:16px"><div class="card-head"><div><h2>Dự án theo khoa</h2><p>Gom các việc cùng dự án ở mọi tháng, kể cả việc đã xong và việc đang chờ người khác</p></div></div>' + pj + '</section>' : '';
    return '<div class="grid brand-grid">' + cards + '</div>' + pjCard + matrix + unCard + trend;
  }
  function bulkBrand() {
    var ids = $$('.brand-cb').filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
    var b = $('#brand-to') && $('#brand-to').value;
    if (!ids.length) { toast('Chọn ít nhất một task'); return; }
    if (!b) { toast('Chọn khoa để gắn'); return; }
    var ops = [], undo = [];
    ids.forEach(function (id) {
      var t = findTask(id); if (!t) return;
      var n = clone(t); n.b = b; n.bm = true; n.upd = stamp();
      ops.push({ op: 'upsert', m: S.month, task: n, base: t.rev }); undo.push({ op: 'upsert', m: S.month, task: clone(t) });
    });
    commit(ops, undo, 'Đã gắn ' + ops.length + ' task cho ' + BRAND[b].name);
  }
  function recentActivity(k) {
    var out = [];
    filtered(k, ['status']).forEach(function (t) {
      (t.hist || []).forEach(function (h) { out.push({ t: t, to: h.to, at: h.at, txt: (h.by && h.by !== t.p ? h.by + ': ' : '') + (ST[h.f] ? stL(h.f) : '') + ' → ' + stL(h.to) }); });
    });
    out.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    out.forEach(function (a) { var d = new Date(a.at); a.when = d.getDate() + '/' + (d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); });
    return out;
  }
  function upcoming(k) {
    var cur = currentMonthKey(), td = todayParts().d;
    var list = filtered(k).filter(function (t) { return t.s !== 'done' && t.s !== 'cancel'; });
    var from = S.f.day || (k === cur ? td : k > cur ? 1 : null);
    if (from == null || !isWorking(k)) {
      var l2 = filtered(k).slice().sort(function (a, b) { return (a.d[0] || 99) - (b.d[0] || 99); });
      return { title: 'Danh sách task', sub: isWorking(k) ? 'Tháng đã qua: các task chưa xong' : 'Dữ liệu tham khảo', rows: (isWorking(k) ? list : l2).slice(0, 8), dayOf: function (t) { return t.d[0]; } };
    }
    var dayOf = function (t) { for (var i = 0; i < t.d.length; i++) if (t.d[i] >= from) return t.d[i]; return null; };
    var late = list.filter(function (t) { return isLate(t, k); });
    var next = list.filter(function (t) { return dayOf(t) != null; }).sort(function (a, b) { return dayOf(a) - dayOf(b); });
    var rows = next.slice(0, 8);
    if (rows.length < 8) rows = rows.concat(late.filter(function (t) { return rows.indexOf(t) < 0; }).slice(0, 8 - rows.length));
    return { title: 'Lịch sắp tới', sub: 'Task chưa xong từ ngày ' + from + ' trở đi, kèm task trễ hạn', rows: rows, dayOf: function (t) { return dayOf(t) || t.d[t.d.length - 1]; } };
  }
  function statusPill(t, k) {
    var late = isLate(t, k);
    return '<span class="pill s-' + t.s + '"><i class="sw" style="background:' + ST[t.s].color + '"></i>' + stL(t.s, t.p) + '</span>' + (late ? ' <span class="pill late">Trễ</span>' : '');
  }

  /* ---------- Dự án, việc đang chờ và việc các tháng trước ---------- */
  function isOpen(t) { return t.s !== 'done' && t.s !== 'cancel'; }
  /** Mọi task ở mọi tháng (kèm tháng), có áp bộ lọc người/thương hiệu/tìm kiếm. */
  function everyTask(useFilter) {
    var out = [];
    allKeys().forEach(function (k) {
      tasksOf(k).forEach(function (t) {
        if (useFilter && ((S.f.person && t.p !== S.f.person && t.wo !== S.f.person) || (S.f.brand && t.b !== S.f.brand) || !passText(t))) return;
        out.push({ t: t, k: k });
      });
    });
    return out;
  }
  /* Tự nhận dự án và việc đang chờ từ chính nội dung báo cáo tháng, để team không phải điền thêm. */
  var PRJ_FAMILIES = [
    ['Tờ rơi, brochure, catalogue', /t[ờo]\s*r[ơo]i|brochure|leaflet|catalog|b[ảa]n\s*ti[ếe]ng\s*\p{L}+|d[ịi]ch\s+(b[ảa]n|brochure|t[ờo]\s*r[ơo]i|catalog)/iu],
    ['Profile công ty', /profile|h[ồo]\s*s[ơo]\s*n[ăa]ng\s*l[ựu]c|hsnl/iu],
    ['POSM, standee, banner', /posm|standee|banner|backdrop|poster/iu],
    ['Website', /website|(^|[^\p{L}])web([^\p{L}]|$)/iu],
    ['Bao bì, tem nhãn', /bao\s*b[ìi]|(^|[^\p{L}])tem([^\p{L}]|$)|nh[ãa]n\s*(d[áa]n|s[ảa]n)/iu],
    ['Workshop, sự kiện', /workshop|h[ộo]i\s*th[ảa]o|push\s*s[ốo]/iu]
  ];
  function autoPrj(t) {
    if (!t.b || t.b === 'chung') return null;
    var tx = t.t + ' ' + t.c;
    for (var i = 0; i < PRJ_FAMILIES.length; i++) if (PRJ_FAMILIES[i][1].test(tx)) return PRJ_FAMILIES[i][0] + ' · ' + (BRAND[t.b] ? BRAND[t.b].name : t.b);
    return null;
  }
  function prjOf(t) { return t.prj || autoPrj(t); }
  /** "chờ Ngân gửi bản tiếng Anh", "đợi chị Thư…" trong tên task hoặc lưu ý → đang chờ người đó. */
  function autoWait(t) {
    var tx = t.t + ' ' + (t.note || '');
    var m = /(?:^|[^\p{L}])(?:ch[ờo]|đ[ợo]i)\s+(?:(?:anh|chị|em|bạn|bé|team)\s+)?(\p{Lu}[\p{Ll}]*(?:\s+\p{Lu}[\p{Ll}]*)?)([^.;\n]*)/u.exec(tx);
    if (!m) return null;
    var who = m[1].toLowerCase(), hit = null;
    allPeople().forEach(function (p) { if (hit) return; var l = p.toLowerCase(); if (l === who || shortName(l) === who.split(/\s+/).pop() || l.split(/\s+/)[0] === who) hit = p; });
    return hit && hit !== t.p ? { wo: hit, wn: m[2].trim() || null } : null;
  }
  function waitOf(t) { return t.wo ? { wo: t.wo, wn: t.wn } : autoWait(t); }
  function allProjects() {
    var o = {}; everyTask(false).forEach(function (x) { var n = prjOf(x.t); if (n) o[n] = 1; });
    return Object.keys(o).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
  }
  function waitPill(t) {
    var w = waitOf(t);
    return w && isOpen(t) ? '<span class="pill waiton" title="Đang chờ ' + esc(w.wo) + '">' + icon('clock') + 'Chờ ' + esc(shortName(w.wo)) + (w.wn ? ': ' + esc(trunc(w.wn, 44)) : '') + '</span>' : '';
  }
  function prjPill(t) { var n = prjOf(t); return n ? '<span class="pill prj"' + (t.prj ? '' : ' title="Tự nhận theo tên việc và khoa"') + '>' + icon('flow') + esc(n) + '</span>' : ''; }
  /** Một dòng gọn cho task ở bất kỳ tháng nào; bấm để mở đúng tháng và sửa. */
  function miniRow(x, showMonth) {
    var t = x.t;
    return '<li class="mini is-' + t.s + '"><button class="mini-btn" data-act="open-task" data-m="' + x.k + '" data-id="' + esc(t.id) + '">' +
      '<i class="sw" style="background:' + ST[t.s].color + '" title="' + esc(stL(t.s, t.p)) + '"></i>' +
      '<span class="mini-t">' + esc(t.t) + '</span>' +
      '<span class="mini-m">' + esc(shortName(t.p)) + (showMonth ? ' · ' + monthLabel(x.k, true) : '') + ' · ' + esc(stL(t.s, t.p)) + '</span></button>' + waitPill(t) + '</li>';
  }
  /** Thẻ dự án: gom task có cùng "Dự án" ở mọi tháng. */
  function projectCards(items) {
    var g = {}, order = [];
    items.forEach(function (x) { var n = prjOf(x.t); if (!n) return; if (!g[n]) { g[n] = []; order.push(n); } g[n].push(x); });
    order = order.filter(function (n) { return g[n].length >= 2; });
    if (!order.length) return '';
    order.sort(function (a, b) {
      var oa = g[a].filter(function (x) { return isOpen(x.t); }).length, ob = g[b].filter(function (x) { return isOpen(x.t); }).length;
      return (ob > 0) - (oa > 0) || a.localeCompare(b, 'vi');
    });
    return '<div class="grid prj-grid">' + order.map(function (name) {
      var l = g[name].slice().sort(function (a, b) { return a.k < b.k ? -1 : a.k > b.k ? 1 : (a.t.d[0] || 99) - (b.t.d[0] || 99); });
      var act = l.filter(function (x) { return x.t.s !== 'cancel'; }), done = act.filter(function (x) { return x.t.s === 'done'; }).length;
      var waits = l.filter(function (x) { return waitOf(x.t) && isOpen(x.t); });
      var b = brandOf(l[0].t);
      return '<div class="card prj-card" style="--bc:' + b.color + '"><div class="prj-head"><div><b>' + esc(name) + '</b><span>' + esc(b.id === 'chung' ? 'Chung' : b.name) + ' · ' + done + '/' + act.length + ' xong' + (waits.length ? ' · <em>' + waits.length + ' đang chờ</em>' : '') + '</span></div><span class="pc">' + pct(done, act.length) + '%</span></div>' +
        '<div class="bar"><i style="width:' + pct(done, act.length) + '%;background:var(--bc)"></i></div>' +
        '<ul class="mini-list">' + l.map(function (x) { return miniRow(x, true); }).join('') + '</ul></div>';
    }).join('') + '</div>';
  }
  /** Dự án + việc các tháng trước, theo bộ lọc thương hiệu/người đang chọn. */
  function historyCard(k) {
    var items = everyTask(true);
    var prj = projectCards(items);
    var inPrj = {}; items.forEach(function (x) { var n = prjOf(x.t); if (n) inPrj[n] = (inPrj[n] || 0) + 1; });
    var earlier = items.filter(function (x) { var n = prjOf(x.t); return x.k < k && !(n && inPrj[n] >= 2); });
    var byM = {}; earlier.forEach(function (x) { (byM[x.k] = byM[x.k] || []).push(x); });
    var months = Object.keys(byM).sort().reverse();
    var who = [S.f.brand ? BRAND[S.f.brand].name : '', S.f.person ? shortName(S.f.person) : ''].filter(String).join(' · ') || 'cả team';
    var hist = months.map(function (m, i) {
      var l = byM[m], dn = l.filter(function (x) { return x.t.s === 'done'; }).length, op = l.filter(function (x) { return isOpen(x.t); }).length;
      l.sort(function (a, b) { return isOpen(b.t) - isOpen(a.t); });
      return '<details class="hist-m"' + (i === 0 ? ' open' : '') + '><summary><b>' + monthLabel(m) + '</b><span>' + l.length + ' việc · ' + dn + ' xong' + (op ? ' · ' + op + ' chưa xong' : '') + '</span></summary>' +
        '<ul class="mini-list">' + l.slice(0, 40).map(function (x) { return miniRow(x, false); }).join('') + '</ul>' +
        (l.length > 40 ? '<button class="link" data-act="goto-month" data-m="' + m + '">Xem đủ ' + l.length + ' việc của ' + monthLabel(m, true) + '</button>' : '') + '</details>';
    }).join('');
    if (!prj && !hist) return '';
    return '<section class="card history"><div class="card-head"><div><h2>Dự án &amp; việc trước đó</h2><p>' + esc(who) + ': việc đã làm ở các tháng trước, kể cả việc đã xong, và việc đang chờ người khác. Bấm một việc để mở.</p></div></div>' +
      (prj ? '<h3 class="sub-h">Dự án</h3>' + prj : '') +
      (hist ? '<h3 class="sub-h">Các tháng trước</h3>' + hist : '') + '</section>';
  }
  /** Việc người khác đang chờ p, và việc p đang chờ người khác. */
  function waitingCard(p) {
    var all = everyTask(false).filter(function (x) { x.w = waitOf(x.t); return x.w && isOpen(x.t) && isWorking(x.k); });
    var forMe = all.filter(function (x) { return x.w.wo === p; }), mine = all.filter(function (x) { return x.t.p === p; });
    if (!forMe.length && !mine.length) return '';
    return '<div class="card waiting"><div class="card-head"><div><h2>Việc đang chờ</h2><p>Ai đang chờ ai, ở mọi tháng</p></div></div>' +
      (forMe.length ? '<h3 class="sub-h warn">Người khác đang chờ ' + esc(shortName(p)) + ' (' + forMe.length + ')</h3><ul class="mini-list">' + forMe.map(function (x) {
        return '<li class="mini"><button class="mini-btn" data-act="open-task" data-m="' + x.k + '" data-id="' + esc(x.t.id) + '"><i class="sw" style="background:' + ST[x.t.s].color + '"></i><span class="mini-t">' + esc(x.w.wn || x.t.t) + '</span><span class="mini-m">' + esc(shortName(x.t.p)) + ' cần để làm: ' + esc(trunc(x.t.t, 50)) + ' · ' + monthLabel(x.k, true) + '</span></button></li>';
      }).join('') + '</ul>' : '') +
      (mine.length ? '<h3 class="sub-h">' + esc(shortName(p)) + ' đang chờ người khác (' + mine.length + ')</h3><ul class="mini-list">' + mine.map(function (x) { return miniRow(x, true); }).join('') + '</ul>' : '') + '</div>';
  }

  /* ---------- Checklist ---------- */
  function viewChecklist() {
    var k = S.month, ro = !isWorking(k);
    var list = filtered(k);
    var segs = [['', 'Tất cả'], ['open', 'Chưa xong'], ['late', 'Trễ hạn'], ['done', 'Xong']];
    var toolbar = '<div class="toolbar"><div class="seg" role="group" aria-label="Lọc nhanh">' + segs.map(function (s) {
      return '<button data-act="filter-status" data-st="' + s[0] + '" data-exact="1" aria-pressed="' + ((S.f.status || '') === s[0]) + '">' + s[1] + '</button>';
    }).join('') + '</div>' +
      '<label class="sr-only" for="st-filter">Trạng thái</label><select id="st-filter" class="chip-btn"><option value="">Mọi trạng thái</option>' + STATUSES.map(function (s) { return '<option value="' + s + '"' + (S.f.status === s ? ' selected' : '') + '>' + stL(s) + '</option>'; }).join('') + '</select>' +
      '<div class="seg" role="group" aria-label="Nhóm theo"><button data-act="group" data-g="person" aria-pressed="' + (S.group === 'person') + '">Theo người</button><button data-act="group" data-g="brand" aria-pressed="' + (S.group === 'brand') + '">Khoa</button><button data-act="group" data-g="cat" aria-pressed="' + (S.group === 'cat') + '">Hạng mục</button></div>' +
      '<span style="margin-left:auto;color:var(--ink-3);font-size:13px">' + list.length + ' task</span>' +
      '<button class="btn sm" data-act="export">' + icon('download') + 'Xuất CSV</button></div>';
    var hc = S.f.brand || S.f.person ? historyCard(k) : '';
    if (!list.length) return toolbar + '<div class="card empty">Không có task nào khớp bộ lọc trong ' + monthLabel(k) + '.' + (ro ? '' : '<br><br><button class="btn primary" data-act="add">' + icon('plus') + 'Thêm task</button>') + '</div>' + hc;
    var groups = {}, order = [];
    list.forEach(function (t) { var g = S.group === 'cat' ? t.c : S.group === 'brand' ? t.b : t.p; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(t); });
    if (S.group === 'person') { var po = peopleOf(k); order.sort(function (a, b) { return po.indexOf(a) - po.indexOf(b); }); }
    else if (S.group === 'brand') order.sort(function (a, b) { return BRANDS.indexOf(BRAND[a]) - BRANDS.indexOf(BRAND[b]); });
    else order.sort(function (a, b) { return a.localeCompare(b, 'vi'); });
    return toolbar + order.map(function (g) {
      var l = groups[g], c = stats(l, k);
      return '<section class="card group"><div class="group-head">' + (S.group === 'person' ? avatar(g, 'sm') : S.group === 'brand' ? '<span class="bmark sm" style="--bc:' + BRAND[g].color + '">' + esc(BRAND[g].short) + '</span>' : '<span class="pill cat">' + icon('flow') + '</span>') + '<b>' + esc(S.group === 'brand' ? BRAND[g].name : g) + (S.group === 'person' && ROLES[g] ? ' <small class="role-tag">' + esc(ROLES[g].title) + '</small>' : '') + '</b><span class="cnt">' + l.length + ' task · ' + c.done + ' xong' + (c.late ? ' · <span style="color:var(--st-cancel)">' + c.late + ' trễ</span>' : '') + '</span>' +
        '<div class="bar stack">' + STATUSES.map(function (s) { return c[s] ? '<i style="width:' + (c[s] / c.total * 100) + '%;background:' + ST[s].color + '" title="' + stL(s) + ': ' + c[s] + '"></i>' : ''; }).join('') + '</div><span class="pc">' + c.pct + '%</span></div>' +
        l.map(function (t) { return taskRow(t, k, ro); }).join('') + '</section>';
    }).join('') + hc;
  }
  function taskRow(t, k, ro) {
    var late = isLate(t, k);
    var meta = [];
    if (S.group !== 'brand') meta.push(brandPill(t));
    if (S.group !== 'cat') meta.push('<span class="pill cat">' + esc(t.c) + '</span>');
    if (S.group !== 'person') meta.push(esc(t.p));
    if (t.d.length) meta.push(icon('calendar', 'sr-only') + 'Ngày ' + esc(fmtDays(t.d)));
    if (t.q != null) meta.push('SL: ' + esc(t.q));
    if (t.pr === 'high') meta.push('<span class="pill pr-high">Ưu tiên cao</span>');
    if (t.due) meta.push('Hạn: ' + t.due + '/' + parseKey(k).m);
    if (t.rv) meta.push('Duyệt: ' + esc(t.rv));
    if (t.step) meta.push('<span class="pill cat">' + esc(t.step) + '</span>');
    if (prjOf(t)) meta.push(prjPill(t));
    if (isOpen(t) && waitOf(t)) meta.push(waitPill(t));
    if (late) meta.push('<span class="pill late">Trễ hạn</span>');
    if (t.noLink) meta.push('<span class="pill chk" title="Bài đã đăng nhưng chưa có link ở tab ĐẦU RA: cần cập nhật link">Thiếu link' + (t.noLink > 1 ? ' ' + t.noLink + ' bài' : '') + '</span>');
    if (t.chk === 'offplan') meta.push('<span class="pill chk" title="Bài có ở DETAIL CALENDAR (đã lên bài) nhưng không có trong lịch tổng OVERALL CALENDAR">Ngoài lịch tổng</span>');
    if (t.by && t.by !== t.p) meta.push('<span class="pill" title="Người đặt / giao việc">Giao bởi ' + esc(t.by) + '</span>');
    if (t.with && t.with.length) meta.push('<span class="pill" title="Phối hợp">+ ' + esc(t.with.join(', ')) + '</span>');
    if (t.plat) meta.push('<span class="pill cat" title="Nền tảng">' + esc(trunc(t.plat, 40)) + '</span>');
    if (t.eff) meta.push('<span class="pill out" title="Hiệu quả bài đăng (DETAIL CALENDAR)">' + esc(Object.keys(t.eff).map(function (k) { return k + ' ' + t.eff[k]; }).join(' · ')) + '</span>');
    if (t.chk === 'missing') meta.push('<span class="pill chk" title="Việc này có ở tab ĐẦU RA nhưng chưa có trong tab tháng: nhắc người phụ trách bổ sung báo cáo">Chưa có trong báo cáo tháng</span>');
    else if (t.chk === 'diff') meta.push('<span class="pill chk" title="Số lượng trong tab tháng khác với số bài đối chiếu ở tab ĐẦU RA">Tab tháng ghi ' + (t.qSheet || t.q) + ', đối chiếu ' + (t.outs ? t.outs.length : 0) + '</span>');
    if (t.outs && t.outs.length) {
      var nl = t.outs.filter(function (x) { return x.link; });
      meta.push('<span class="pill out" title="Bài ghi ở tab ĐẦU RA">' + t.outs.length + (t.q ? '/' + t.q : '') + ' bài đã ghi</span>' + nl.slice(0, 6).map(function (x, i) { return ' <a href="' + esc(x.link) + '" target="_blank" rel="noopener" title="' + esc(x.t) + '">' + (i + 1) + ' ↗</a>'; }).join(''));
    } else if (t.link) meta.push('<a href="' + esc(t.link) + '" target="_blank" rel="noopener">' + 'Link ↗</a>');
    if (t.cm && t.cm.length) meta.push(t.cm.length + ' ghi chú');
    if (t.note) meta.push('Lưu ý: ' + esc(trunc(t.note, 60)));
    if (t.rec) meta.push('↻ Lặp lại');
    var inf = t.inf ? ' <span class="inf-mark" title="Người phụ trách được suy đoán vì sheet không ghi tên. Sửa trong tab Thành viên.">*</span>' : '';
    return '<div class="task is-' + t.s + '"><button class="check' + (t.s === 'done' ? ' on' : '') + '" data-act="tick" data-id="' + esc(t.id) + '" aria-label="' + (t.s === 'done' ? 'Bỏ đánh dấu xong' : 'Đánh dấu xong') + ': ' + esc(t.t) + '"' + (ro ? ' disabled' : '') + '>' + icon('tick') + '</button>' +
      '<div style="min-width:0"><div class="task-title">' + esc(t.t) + inf + '</div><div class="task-meta">' + meta.join('<span aria-hidden="true">·</span>') + '</div></div>' +
      '<div class="task-actions">' + (ro ? statusPill(t, k) :
        '<label class="sr-only" for="s-' + esc(t.id) + '">Trạng thái</label><select class="st-select s-' + t.s + '" id="s-' + esc(t.id) + '" data-act="status" data-id="' + esc(t.id) + '">' + STATUSES.map(function (s) { return '<option value="' + s + '"' + (t.s === s ? ' selected' : '') + '>' + stL(s, t.p) + '</option>'; }).join('') + '</select>' +
        '<div class="more"><button class="icon-btn" style="width:32px;height:32px;box-shadow:none" data-act="menu" aria-haspopup="true" aria-label="Thao tác khác">' + icon('dots') + '</button><div class="menu">' +
        '<button data-act="edit" data-id="' + esc(t.id) + '">' + icon('edit') + 'Sửa / ghi chú</button><button data-act="dup" data-id="' + esc(t.id) + '">' + icon('copy') + 'Nhân bản</button><button class="danger" data-act="del" data-id="' + esc(t.id) + '">' + icon('trash') + 'Xóa</button></div></div>') +
      '</div></div>';
  }

  /* ---------- Kanban ---------- */
  function viewKanban() {
    var k = S.month, ro = !isWorking(k), list = filtered(k, ['status']);
    return '<div class="kanban">' + STATUSES.map(function (s) {
      var l = list.filter(function (t) { return t.s === s; });
      return '<div class="kcol" data-drop-st="' + s + '"><div class="kcol-head"><i class="sw" style="background:' + ST[s].color + '"></i>' + stL(s) + '<span class="n">' + l.length + '</span></div>' +
        l.map(function (t) {
          return '<div class="kcard" style="--c:' + ST[s].color + '" draggable="' + (!ro) + '" data-drag-id="' + esc(t.id) + '"><div class="tt" data-act="edit" data-id="' + esc(t.id) + '">' + esc(t.t) + (t.inf ? ' <span class="inf-mark">*</span>' : '') + '</div>' +
            '<div class="mm">' + avatar(t.p, 'xs') + '<span>' + esc(shortName(t.p)) + '</span>' + brandPill(t) + (t.d.length ? '<span>· Ngày ' + esc(fmtDays(t.d)) + '</span>' : '') + (isLate(t, k) ? '<span class="pill late">Trễ</span>' : '') + (t.pr === 'high' ? '<span class="pill pr-high">Cao</span>' : '') + '</div>' + (isOpen(t) && waitOf(t) ? '<div class="mm">' + waitPill(t) + '</div>' : '') +
            (ro ? '' : '<select class="st-select s-' + s + '" data-act="status" data-id="' + esc(t.id) + '" aria-label="Trạng thái">' + STATUSES.map(function (x) { return '<option value="' + x + '"' + (x === s ? ' selected' : '') + '>' + stL(x, t.p) + '</option>'; }).join('') + '</select>') + '</div>';
        }).join('') + (l.length ? '' : '<div class="empty" style="padding:14px 4px;font-size:12px">Kéo task vào đây</div>') + '</div>';
    }).join('') + '</div>';
  }

  /* ---------- Việc trực hằng ngày & đơn hàng ---------- */
  function dailyStrip(list) {
    var d = list.filter(function (t) { return OPS.isDaily(t); });
    if (!d.length) return '';
    return '<div class="daily-strip"><span>' + icon('clock') + 'Việc hằng ngày (không rải lên lịch):</span>' + d.map(function (t) {
      return '<button class="daily-chip st" data-act="edit" data-id="' + esc(t.id) + '" style="--c:' + ST[t.s].color + '" title="' + esc(t.p + ' · ' + stL(t.s, t.p)) + '">' + avatar(t.p, 'xxs') + '<b>' + esc(shortName(t.p)) + '</b>' + esc(t.t) + '</button>';
    }).join('') + '</div>';
  }
  function pad2(n) { return ('0' + n).slice(-2); }
  function matchPerson(name) {
    name = String(name || '').trim();
    var low = name.toLowerCase(), all = KNOWN_PEOPLE.concat(Object.keys(ROLES));
    for (var i = 0; i < all.length; i++) if (all[i].toLowerCase() === low) return all[i];
    for (i = 0; i < all.length; i++) if (shortName(all[i]).toLowerCase() === low || shortName(all[i]).toLowerCase() === shortName(name).toLowerCase()) return all[i];
    return name;
  }
  function comMonth(r) {
    var m = /(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/.exec(r.date || '');
    if (m) return m[3] + '-' + pad2(m[2]);
    m = /(\d{1,2})/.exec(r.month || '');
    return m ? parseKey(S.month).y + '-' + pad2(m[1]) : null;
  }
  /** Số đơn theo người + kênh trong tháng k. Chi tiết = tab Hoa hồng (có cột Người) + tab ĐƠN HÀNG - Chi tiết; tab ĐƠN HÀNG - Tổng tháng là số chính thức để đối chiếu. */
  function orderData(k, person) {
    var ex = S.extra || {}, map = {}, seen = {};
    function row(p, ch) { p = matchPerson(p); ch = String(ch || 'Khác').trim() || 'Khác'; var id = p + '|' + ch.toLowerCase(); return map[id] || (map[id] = { p: p, ch: ch, detN: 0, detAmt: 0, det: false, tot: null }); }
    (ex.commission || []).forEach(function (r) {
      if (!r.person || comMonth(r) !== k) return;
      var o = row(r.person, r.channel), id = o.p + '|' + o.ch + '|' + r.date + '|' + r.customer;
      if (!seen[id]) { seen[id] = 1; o.detN++; }
      o.detAmt += r.amount || 0; o.det = true;
    });
    (ex.orders || []).forEach(function (r) { if (r.m !== k) return; var o = row(r.p, r.ch); o.detN++; o.detAmt += r.amount || 0; o.det = true; });
    (ex.orderTotals || []).forEach(function (r) { if (r.m !== k) return; var o = row(r.p, r.ch); o.tot = { n: r.n, amount: r.amount, note: r.note }; });
    return Object.keys(map).map(function (id) {
      var o = map[id], t = o.tot;
      o.n = t && t.n != null ? t.n : o.detN;
      o.amt = t && t.amount != null ? t.amount : o.detAmt;
      o.diff = !!(t && o.det && ((t.n != null && t.n !== o.detN) || (t.amount != null && Math.round(t.amount) !== Math.round(o.detAmt))));
      return o;
    }).filter(function (o) { return !person || o.p === person; }).sort(function (a, b) { return a.p.localeCompare(b.p) || b.amt - a.amt; });
  }
  function orderTable(rows, showPerson) {
    var sumN = 0, sumA = 0; rows.forEach(function (o) { sumN += o.n || 0; sumA += o.amt || 0; });
    return '<div class="table-wrap"><table><thead><tr>' + (showPerson ? '<th>Người</th>' : '') + '<th>Kênh</th><th class="num">Số đơn</th><th class="num">Doanh số</th><th class="hide-sm">Đối chiếu</th></tr></thead><tbody>' +
      rows.map(function (o) {
        var chk = o.diff ? '<span class="pill chk" title="Tab Tổng tháng khác với cộng từ đơn chi tiết">Chi tiết ghi ' + o.detN + ' đơn · ' + fmtN(o.detAmt) + ' đ</span>' : o.tot && o.det ? '<span class="pill out">Khớp chi tiết</span>' : o.tot ? '<span style="color:var(--ink-3)">Chỉ có tổng tháng</span>' : '<span style="color:var(--ink-3)">Cộng từ đơn chi tiết</span>';
        return '<tr>' + (showPerson ? '<td><span class="who">' + avatar(o.p, 'sm') + esc(shortName(o.p)) + '</span></td>' : '') + '<td>' + esc(o.ch) + '</td><td class="num"><b>' + fmtN(o.n) + '</b></td><td class="num">' + fmtN(o.amt) + ' đ</td><td class="hide-sm">' + chk + '</td></tr>';
      }).join('') + (rows.length > 1 ? '<tr><td' + (showPerson ? ' colspan="2"' : '') + '><b>Tổng</b></td><td class="num"><b>' + fmtN(sumN) + '</b></td><td class="num"><b>' + fmtN(sumA) + ' đ</b></td><td class="hide-sm"></td></tr>' : '') + '</tbody></table></div>';
  }
  function ordersReport(k) {
    var rows = orderData(k);
    return '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>Đơn hàng từ trực page & sàn · ' + monthLabel(k).toLowerCase() + '</h2><p>Từ tab “ĐƠN HÀNG - Tổng tháng”, “ĐƠN HÀNG - Chi tiết” và cột Người chốt đơn ở tab Hoa hồng</p></div></div>' +
      (rows.length ? orderTable(rows, true) : '<div class="empty">Chưa có đơn nào được ghi cho tháng này. Điền tab “ĐƠN HÀNG - Tổng tháng” (số đơn cả tháng) hoặc “ĐƠN HÀNG - Chi tiết” (từng đơn).</div>') + '</div>';
  }
  function dailyCard(p, k) {
    var d = tasksOf(k).filter(function (t) { return t.p === p && OPS.isDaily(t); }), rows = orderData(k, p);
    if (!d.length && !rows.length) return '';
    return '<div class="card" style="margin-bottom:16px"><div class="card-head"><div><h2>Việc trực hằng ngày</h2><p>Trực page, tin nhắn… không tính là đầu ra · ' + monthLabel(k).toLowerCase() + '</p></div></div>' +
      (d.length ? '<div class="daily-strip in-card">' + d.map(function (t) { return '<button class="daily-chip" data-act="edit" data-id="' + esc(t.id) + '" style="--pc:' + personColor(p) + '">' + icon('clock') + esc(t.t) + '</button>'; }).join('') + '</div>' : '') +
      (rows.length ? orderTable(rows, false) : '<div class="empty">Chưa ghi số đơn tháng này (tab “ĐƠN HÀNG - Tổng tháng” hoặc “ĐƠN HÀNG - Chi tiết”).</div>') + '</div>';
  }

  /* ---------- Lịch nội dung ---------- */
  /** Sự kiện trong ngày (ghi ở dòng ngày của OVERALL CALENDAR, vd "10 - Lớp tiền sản"). */
  function dayEvents(k, d) {
    var ev = ((S.extra && S.extra.events) || {})[k] || [];
    var l = ev.filter(function (e) { return e.d === d; });
    return l.length ? '<div class="cal-ev" title="' + esc(l.map(function (e) { return e.t; }).join('\n')) + '">' + l.slice(0, 2).map(function (e) { return '<span>★ ' + esc(trunc(e.t, 28)) + '</span>'; }).join('') + (l.length > 2 ? '<span>+' + (l.length - 2) + '</span>' : '') + '</div>' : '';
  }
  function viewCalendar() {
    var k = S.month, ro = !isWorking(k), dim = daysIn(k), first = dow(k, 1);
    var lead = (first + 6) % 7; // tuần bắt đầu thứ 2
    var list = filtered(k, ['day']);
    var cur = currentMonthKey(), td = k === cur ? todayParts().d : null;
    var html = '<div class="card"><div class="card-head"><div><h2>Lịch nội dung ' + monthLabel(k).toLowerCase() + '</h2><p>' + (ro ? 'Chỉ xem.' : 'Kéo task sang ngày khác để đổi lịch. Bấm số ngày để lọc.') + '</p></div></div>' + dailyStrip(list) + '<div class="cal">';
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach(function (d) { html += '<div class="cal-dow">' + d + '</div>'; });
    for (var i = 0; i < lead; i++) html += '<div class="cal-day out" aria-hidden="true"></div>';
    for (var d = 1; d <= dim; d++) {
      var items = list.filter(function (t) { return t.d.indexOf(d) >= 0 && !OPS.isDaily(t); });
      var cls = 'cal-day' + (d === td ? ' today' : '') + (S.f.day === d ? ' sel' : '');
      html += '<div class="' + cls + '" data-drop-day="' + d + '"><button class="cal-num" data-act="filter-day" data-day="' + d + '"><b>' + d + '</b><span>' + (items.length ? items.length + ' task' : '') + '</span></button>' + dayEvents(k, d) +
        items.slice(0, 4).map(function (t) {
          return '<button class="cal-chip s-' + t.s + '" style="--c:' + ST[t.s].color + '" draggable="' + (!ro) + '" data-drag-id="' + esc(t.id) + '" data-from-day="' + d + '" data-act="edit" data-id="' + esc(t.id) + '" title="' + esc(t.p + ': ' + t.t + ' (' + stL(t.s, t.p) + ')') + '"><span class="cal-who">' + avatar(t.p, 'xxs') + '<b>' + esc(shortName(t.p)) + '</b><em>' + esc(stL(t.s, t.p)) + '</em></span><span class="cal-t">' + esc(t.t) + '</span></button>';
        }).join('') + (items.length ? '<span class="cal-dots" aria-hidden="true">' + items.slice(0, 6).map(function (t) { return '<i style="background:' + ST[t.s].color + '"></i>'; }).join('') + '</span>' : '') + (items.length > 4 ? '<button class="cal-more" data-act="filter-day" data-day="' + d + '">+' + (items.length - 4) + ' task khác</button>' : items.length ? '<button class="cal-more hide-desktop" data-act="filter-day" data-day="' + d + '" style="display:none">' + items.length + '</button>' : '') + '</div>';
    }
    var who = uniq(list.filter(function (t) { return t.d.length; }).map(function (t) { return t.p; }));
    html += '</div><div class="legend cal-people"><span style="color:var(--ink-3)">Người phụ trách:</span>' + who.map(function (p) { return '<button class="cal-person" data-act="filter-person" data-person="' + esc(p) + '" aria-pressed="' + (S.f.person === p) + '" title="Chỉ xem việc của ' + esc(p) + '">' + avatar(p, 'xxs') + esc(p) + '</button>'; }).join('') + '</div><div class="legend">' + STATUSES.map(function (s) { return '<span><i class="sw" style="background:' + ST[s].color + '"></i> ' + stL(s) + '</span>'; }).join('') + '</div></div>';
    if (S.f.day) {
      var dl = filtered(k);
      html += '<div class="card" style="margin-top:16px;padding:0;overflow:hidden"><div class="group-head"><b>Ngày ' + S.f.day + '/' + parseKey(k).m + '</b><span class="cnt">' + dl.length + ' task</span></div>' + dl.map(function (t) { return taskRow(t, k, ro); }).join('') + '</div>';
    }
    var noDay = list.filter(function (t) { return !t.d.length && !OPS.isDaily(t); });
    if (noDay.length && !S.f.day) html += '<div class="card" style="margin-top:16px;padding:0;overflow:hidden"><div class="group-head"><b>Chưa xếp lịch</b><span class="cnt">' + noDay.length + ' task — kéo vào một ngày trên lịch</span></div>' + noDay.map(function (t) {
      return '<div class="task" draggable="' + (!ro) + '" data-drag-id="' + esc(t.id) + '" data-from-day="0" style="cursor:grab">' + avatar(t.p, 'xs') + '<div><div class="task-title">' + esc(t.t) + '</div><div class="task-meta">' + esc(t.p) + ' · ' + esc(t.c) + '</div></div>' + statusPill(t, k) + '</div>';
    }).join('') + '</div>';
    return html;
  }

  /* ---------- Thành viên ---------- */
  function viewTeam() {
    var k = S.month, ro = !isWorking(k);
    var cards = peopleOf(k).map(function (p) {
      var l = filtered(k, ['person', 'status']).filter(function (t) { return t.p === p; });
      var c = stats(l, k);
      var cats = {}; l.forEach(function (t) { cats[t.c] = (cats[t.c] || 0) + 1; });
      var topCats = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).slice(0, 3);
      return '<button class="card pcard" data-act="filter-person" data-person="' + esc(p) + '" aria-pressed="' + (S.f.person === p) + '"><div class="pcard-top">' + avatar(p) + '<div><b>' + esc(p) + '</b><span>' + (ROLES[p] ? esc(ROLES[p].title) + ' · ' : '') + c.total + ' task · ' + c.pct + '% hoàn thành</span></div></div>' +
        '<div class="bar stack">' + STATUSES.map(function (s) { return c[s] ? '<i style="width:' + (c[s] / c.total * 100) + '%;background:' + ST[s].color + '"></i>' : ''; }).join('') + '</div>' +
        '<div class="pcard-nums"><div><b>' + c.done + '</b><span>Xong</span></div><div><b>' + (c.doing + c.review + c.wait) + '</b><span>Đang xử lý</span></div><div><b style="color:' + (c.late ? 'var(--st-cancel)' : 'inherit') + '">' + c.late + '</b><span>Trễ hạn</span></div></div>' +
        '<div class="task-meta" style="margin-top:10px">' + topCats.map(function (x) { return '<span class="pill cat">' + esc(x) + ' · ' + cats[x] + '</span>'; }).join('') + '</div></button>';
    }).join('');
    var inf = tasksOf(k).filter(function (t) { return t.inf; });
    var infCard = '';
    if (inf.length) {
      infCard = '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>Task chưa rõ người phụ trách (' + inf.length + ')</h2><p>Sheet để trống cột “Nhân viên”, hệ thống đã đoán theo thứ tự khối. Chọn các task rồi gán lại cho đúng người.</p></div></div>' +
        (ro ? '' : '<div class="toolbar"><label class="check-row"><input type="checkbox" id="inf-all"> Chọn tất cả</label><select id="inf-person" class="chip-btn"><option value="">Gán cho…</option>' + allPeople().map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('') + '</select><button class="btn sm primary" data-act="bulk-assign">Gán người đã chọn</button><button class="btn sm" data-act="bulk-confirm">Xác nhận đúng như đoán</button></div>') +
        '<div class="table-wrap"><table><thead><tr>' + (ro ? '' : '<th></th>') + '<th>Task</th><th>Đang gán</th><th class="hide-sm">Hạng mục</th><th class="hide-sm">Nguồn</th></tr></thead><tbody>' +
        inf.map(function (t) { return '<tr>' + (ro ? '' : '<td><input type="checkbox" class="inf-cb" value="' + esc(t.id) + '" aria-label="Chọn ' + esc(t.t) + '"></td>') + '<td>' + esc(t.t) + '</td><td>' + esc(t.p) + ' <span class="inf-mark">*</span></td><td class="hide-sm">' + esc(t.c) + '</td><td class="hide-sm" style="color:var(--ink-3)">' + esc(t.src) + '</td></tr>'; }).join('') +
        '</tbody></table></div></div>';
    }
    var chart = '<div class="card" style="margin-bottom:16px"><div class="card-head"><div><h2>Task theo người</h2><p>Bấm tên để lọc toàn trang</p></div></div>' + peopleBars(k) + '</div>';
    return chart + '<div class="grid team-grid">' + (cards || '<div class="card empty">Chưa có task</div>') + '</div>' + infCard;
  }

  /* ---------- Báo cáo ---------- */
  function pivot(k) {
    var list = filtered(k, ['status']);
    var ppl = peopleOf(k), cats = {};
    list.forEach(function (t) { cats[t.c] = 1; });
    cats = Object.keys(cats).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
    return { ppl: ppl, cats: cats, list: list };
  }
  function viewReport() {
    var k = S.month, pv = pivot(k);
    var byPerson = '<div class="card"><div class="card-head"><div><h2>Theo người</h2><p>Số task theo trạng thái</p></div><button class="link" data-act="export-report">Xuất CSV</button></div><div class="table-wrap"><table><thead><tr><th>Nhân viên</th>' +
      STATUSES.map(function (s) { return '<th class="num"><i class="sw" style="background:' + ST[s].color + '"></i> ' + stL(s) + '</th>'; }).join('') + '<th class="num">Tổng</th><th class="num">Trễ</th><th class="num">% xong</th></tr></thead><tbody>' +
      pv.ppl.map(function (p) {
        var c = stats(pv.list.filter(function (t) { return t.p === p; }), k);
        return '<tr class="click" data-act="filter-person" data-person="' + esc(p) + '"><td>' + esc(p) + '</td>' + STATUSES.map(function (s) { return '<td class="num">' + (c[s] || '<span style="color:var(--ink-3)">0</span>') + '</td>'; }).join('') + '<td class="num"><b>' + c.total + '</b></td><td class="num">' + c.late + '</td><td class="num"><b>' + c.pct + '%</b></td></tr>';
      }).join('') + (function () { var c = stats(pv.list, k); return '<tr><td><b>Tổng</b></td>' + STATUSES.map(function (s) { return '<td class="num"><b>' + c[s] + '</b></td>'; }).join('') + '<td class="num"><b>' + c.total + '</b></td><td class="num"><b>' + c.late + '</b></td><td class="num"><b>' + c.pct + '%</b></td></tr>'; })() +
      '</tbody></table></div></div>';
    var byCat = '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>Theo hạng mục × người</h2><p>Đã xong / tổng task</p></div></div><div class="table-wrap"><table><thead><tr><th>Hạng mục</th>' + pv.ppl.map(function (p) { return '<th class="num">' + esc(shortName(p)) + '</th>'; }).join('') + '<th class="num">Tổng</th></tr></thead><tbody>' +
      pv.cats.map(function (c) {
        var row = pv.list.filter(function (t) { return t.c === c; });
        return '<tr><td>' + esc(c) + '</td>' + pv.ppl.map(function (p) { var l = row.filter(function (t) { return t.p === p; }); return '<td class="num">' + (l.length ? l.filter(function (t) { return t.s === 'done'; }).length + '/' + l.length : '<span style="color:var(--ink-3)">–</span>') + '</td>'; }).join('') + '<td class="num"><b>' + row.filter(function (t) { return t.s === 'done'; }).length + '/' + row.length + '</b></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    // So sánh các tháng
    var keys = allKeys();
    var trend = '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>So sánh các tháng</h2><p>Tổng task và tỉ lệ hoàn thành theo dữ liệu sheet</p></div></div><div class="table-wrap"><table><thead><tr><th>Tháng</th><th class="num">Tổng task</th><th class="num">Xong</th><th class="num">% xong</th><th>Tiến độ</th><th>Loại</th></tr></thead><tbody>' +
      keys.slice().reverse().map(function (kk) {
        var c = stats(tasksOf(kk), kk);
        return '<tr class="click" data-act="goto-month" data-m="' + kk + '"><td>' + monthLabel(kk) + '</td><td class="num">' + c.total + '</td><td class="num">' + c.done + '</td><td class="num">' + c.pct + '%</td><td style="min-width:140px"><div class="bar stack">' + STATUSES.map(function (s) { return c[s] ? '<i style="width:' + (c[s] / c.total * 100) + '%;background:' + ST[s].color + '"></i>' : ''; }).join('') + '</div></td><td>' + (isWorking(kk) ? '<span class="pill s-review">Làm việc</span>' : '<span class="pill cat">Tham khảo</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    var bl = filtered(k, ['status', 'brand']);
    var byBrand = '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>Theo khoa</h2><p>Số task theo trạng thái · ' + monthLabel(k) + '</p></div></div><div class="table-wrap"><table><thead><tr><th>Khoa</th>' +
      STATUSES.map(function (s) { return '<th class="num"><i class="sw" style="background:' + ST[s].color + '"></i> ' + stL(s) + '</th>'; }).join('') + '<th class="num">Tổng</th><th class="num">% xong</th></tr></thead><tbody>' +
      BRANDS.map(function (b) { var c = stats(bl.filter(function (t) { return t.b === b.id; }), k); return '<tr class="click" data-act="brand" data-b="' + b.id + '"><td><span class="pill brand" style="--bc:' + b.color + '"><i></i>' + esc(b.name) + '</span></td>' + STATUSES.map(function (s) { return '<td class="num">' + (c[s] || '<span style="color:var(--ink-3)">0</span>') + '</td>'; }).join('') + '<td class="num"><b>' + c.total + '</b></td><td class="num"><b>' + c.pct + '%</b></td></tr>'; }).join('') +
      '</tbody></table></div></div>';
    return byPerson + byBrand + kpiYearReport() + byCat + trend;
  }
  function kpiYearReport() {
    var ky = (S.extra && S.extra.kpiYear) || [];
    if (!ky.length) return '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>KPI năm</h2><p>Chưa đọc được tab “KPI Năm”. Bấm đồng bộ để đọc lại sheet.</p></div></div></div>';
    return ky.map(function (sh) {
      var blocks = sh.blocks.filter(function (b) { return !S.f.person || b.person === S.f.person; });
      return '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>KPI năm 2026 · tab “' + esc(sh.sheet) + '”</h2><p>Số lượng 2025, hiện tại và mục tiêu 2026 theo từng phân loại. Mục không có tên phân loại trên sheet được đánh số “Mục N”.</p></div></div>' +
        '<div class="kpi-grid">' + blocks.map(function (b) {
          var t = b.total, pcT = t.kpi ? Math.round((t.cur || 0) / t.kpi * 100) : 0;
          return '<div class="kpi-block"><div class="kpi-head">' + avatar(b.person, 'sm') + '<div><b>' + esc(b.person) + '</b><span>' + (ROLES[b.person] ? esc(ROLES[b.person].title) : '') + (b.unnamed ? ' · ' + b.unnamed + ' mục sheet chưa ghi tên phân loại' : '') + '</span></div><span class="pc">' + fmtN(t.cur) + '/' + fmtN(t.kpi) + ' · ' + pcT + '%</span></div>' +
            '<div class="table-wrap"><table><thead><tr><th>Phân loại</th><th class="num">2025</th><th class="num">Hiện tại</th><th class="num">KPI 2026</th><th>Đạt</th><th class="num hide-sm">Chi phí</th></tr></thead><tbody>' +
            b.rows.map(function (x) { var q = x.kpi ? Math.round((x.cur || 0) / x.kpi * 100) : 0; return '<tr><td>' + (x.grp ? '<small style="color:var(--ink-3)">' + esc(x.grp) + ' · </small>' : '') + esc(x.label) + (x.eff && !/^[\d.,%\s]+$/.test(x.eff) ? '<div class="kpi-eff">' + esc(trunc(x.eff, 80)) + '</div>' : '') + '</td><td class="num">' + fmtN(x.prev) + '</td><td class="num"><b>' + fmtN(x.cur) + '</b></td><td class="num">' + fmtN(x.kpi) + '</td><td style="min-width:90px"><span class="kr-bar"><i style="width:' + Math.min(100, q) + '%"></i></span> <small>' + q + '%</small></td><td class="num hide-sm">' + (x.cost ? fmtN(x.cost) + ' đ' : '') + '</td></tr>'; }).join('') +
            '<tr><td><b>Tổng</b></td><td class="num"><b>' + fmtN(t.prev) + '</b></td><td class="num"><b>' + fmtN(t.cur) + '</b></td><td class="num"><b>' + fmtN(t.kpi) + '</b></td><td><b>' + pcT + '%</b></td><td class="num hide-sm"><b>' + (t.cost ? fmtN(t.cost) + ' đ' : '') + '</b></td></tr></tbody></table></div></div>';
        }).join('') + '</div></div>';
    }).join('');
  }
  function commissionReport() {
    var rows = (S.extra && S.extra.commission) || [];
    if (!rows.length) return '';
    var total = rows.reduce(function (a, r) { return a + (r.amount || 0); }, 0);
    var byM = {}; rows.forEach(function (r) { byM[r.month] = (byM[r.month] || 0) + r.amount; });
    return '<div class="card" style="margin-top:16px"><div class="card-head"><div><h2>Hoa hồng doanh số team MKT</h2><p>Từ tab “' + esc(rows[0].sheet || 'Hoa hồng DS') + '” · ' + rows.length + ' dòng</p></div></div>' +
      '<div class="com-sum"><div><span>Tổng doanh số</span><b>' + fmtN(total) + ' đ</b></div>' + Object.keys(byM).map(function (m) { return '<div><span>' + esc(m) + '</span><b>' + fmtN(byM[m]) + ' đ</b></div>'; }).join('') + '</div>' +
      '<div class="table-wrap"><table><thead><tr><th>Ngày</th>' + (rows.some(function (r) { return r.person; }) ? '<th>Người · Kênh</th>' : '') + '<th>Sản phẩm</th><th class="num">SL</th><th class="num hide-sm">Giá</th><th class="num">Thành tiền</th><th class="hide-sm">Khách hàng</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td style="white-space:nowrap">' + esc(r.date) + '</td>' + (rows.some(function (x) { return x.person; }) ? '<td>' + esc([r.person, r.channel].filter(Boolean).join(' · ')) + '</td>' : '') + '<td>' + esc(r.product) + '</td><td class="num">' + fmtN(r.qty) + '</td><td class="num hide-sm">' + fmtN(r.price) + '</td><td class="num"><b>' + fmtN(r.amount) + '</b></td><td class="hide-sm">' + esc(r.customer) + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>';
  }

  /* ======================================================================
   * 8. Hộp thoại
   * ==================================================================== */
  var dlg = $('#dlg');
  function openDialog(title, body, foot, onOpen) {
    dlg.innerHTML = '<form class="dlg" method="dialog" novalidate><div class="dlg-head"><h3>' + esc(title) + '</h3><button type="button" class="icon-btn" data-close aria-label="Đóng">' + icon('x') + '</button></div><div class="dlg-body">' + body + '</div><div class="dlg-foot">' + foot + '</div></form>';
    $$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
    if (!dlg.open) dlg.showModal();
    if (onOpen) onOpen($('form', dlg));
    var first = $('input:not([type=hidden]),select,textarea', dlg); if (first) first.focus();
  }
  function opt(v, label, sel) { return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(label == null ? v : label) + '</option>'; }

  function taskDialog(id, preWf) {
    var k = S.month, ro = !isWorking(k);
    var t = id ? (findTask(id) || tasksOf(k).filter(function (x) { return x.id === id; })[0]) : null;
    var isNew = !t;
    t = t ? clone(t) : normTask({ id: uid(k), p: S.f.person || allPeople()[0], c: preWf ? WORKFLOWS[preWf].cat : 'Khác', d: S.f.day ? [S.f.day] : [], b: S.f.brand || '' });
    if (isNew && !S.f.brand) t.b = '';
    var role = ROLES[t.p];
    var wfKeys = Object.keys(WORKFLOWS);
    if (role) wfKeys.sort(function (a, b) { var ia = role.wf.indexOf(a), ib = role.wf.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    var dim = daysIn(k);
    var ppl = allPeople(); if (ppl.indexOf(t.p) < 0) ppl.push(t.p);
    var body = '<div class="field"><span>Tên task</span><input name="t" required value="' + esc(t.t) + '" placeholder="VD: Quay video Melaless"' + (ro ? ' disabled' : '') + '></div>' +
      (isNew ? '<div class="field"><span>Mẫu quy trình (tùy chọn)</span><select name="wf"><option value="">Không dùng — tạo 1 task</option>' + wfKeys.map(function (w) { return opt(w, (role && role.wf.indexOf(w) >= 0 ? '★ ' : '') + WORKFLOWS[w].name + ': ' + WORKFLOWS[w].steps.join(' → '), w === preWf); }).join('') + '</select><small>Chọn mẫu sẽ tự sinh mỗi bước thành một task, xếp lịch nối tiếp từ ngày đầu tiên.' + (role ? ' ★ = mẫu hay dùng của vị trí ' + esc(role.title) + '.' : '') + '</small></div>' : '') +
      '<div class="row2"><div class="field"><span>Người phụ trách</span><select name="p"' + (ro ? ' disabled' : '') + '>' + ppl.map(function (p) { return opt(p, p, p === t.p); }).join('') + opt('__new', '+ Người mới…') + '</select></div>' +
      '<div class="field"><span>Hạng mục</span><input name="c" list="cat-list" value="' + esc(t.c) + '"' + (ro ? ' disabled' : '') + '><datalist id="cat-list">' + allCategories().map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div></div>' +
      '<div class="row2"><div class="field"><span>Ngày làm trong tháng</span><input name="d" value="' + esc(t.d.join(', ')) + '" placeholder="3, 5, 10-12"' + (ro ? ' disabled' : '') + '><small>Từ 1 đến ' + dim + '</small><span class="err" id="d-err"></span></div>' +
      '<div class="field"><span>Trạng thái</span><select name="s"' + (ro ? ' disabled' : '') + '>' + STATUSES.map(function (s) { return opt(s, stL(s, t.p), s === t.s); }).join('') + '</select></div></div>' +
      '<div class="row2"><div class="field"><span>Khoa</span><select name="b"' + (ro ? ' disabled' : '') + '>' + opt('', 'Tự nhận diện theo tên việc', !t.b) + BRANDS.map(function (b) { return opt(b.id, b.name + ' · ' + b.desc, b.id === t.b); }).join('') + '</select></div>' +
      '<div class="field"><span>Ưu tiên</span><select name="pr"' + (ro ? ' disabled' : '') + '>' + Object.keys(PRIORITY).map(function (p) { return opt(p, PRIORITY[p], p === t.pr); }).join('') + '</select></div></div>' +
      '<div class="field"><span>Dự án / chiến dịch</span><input name="prj" list="prj-list" value="' + esc(t.prj || '') + '" placeholder="VD: Hội nghị Đột quỵ 2026"' + (ro ? ' disabled' : '') + '><datalist id="prj-list">' + allProjects().map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist><small>Các việc cùng dự án (ở mọi tháng) được gom lại trong mục “Dự án &amp; việc trước đó”.</small></div>' +
      '<div class="row2"><div class="field"><span>Đang chờ ai</span><select name="wo"' + (ro ? ' disabled' : '') + '>' + opt('', 'Không chờ ai', !t.wo) + allPeople().map(function (p) { return opt(p, p, p === t.wo); }).join('') + '</select></div>' +
      '<div class="field"><span>Chờ việc gì</span><input name="wn" value="' + esc(t.wn || '') + '" placeholder="VD: gửi nội dung tiếng Anh"' + (ro ? ' disabled' : '') + '></div></div>' +
      '<div class="row2"><div class="field"><span>Hạn chót (ngày)</span><input name="due" type="number" min="1" max="' + dim + '" value="' + esc(t.due || '') + '" placeholder="VD: 20"' + (ro ? ' disabled' : '') + '></div>' +
      '<div class="field"><span>Người duyệt</span><input name="rv" list="ppl-list" value="' + esc(t.rv || '') + '" placeholder="Dùng cho trạng thái Chờ duyệt"' + (ro ? ' disabled' : '') + '><datalist id="ppl-list">' + allPeople().map(function (p) { return '<option value="' + esc(p) + '">'; }).join('') + '</datalist></div></div>' +
      '<div class="row2"><div class="field"><span>Số lượng</span><input name="q" type="number" min="0" step="any" value="' + esc(t.q == null ? '' : t.q) + '"' + (ro ? ' disabled' : '') + '></div>' +
      '<div class="field"><span>Link (Drive, bài đăng…)</span><input name="link" type="url" value="' + esc(t.link || '') + '" placeholder="https://"' + (ro ? ' disabled' : '') + '></div></div>' +
      '<label class="check-row"><input type="checkbox" name="rec"' + (t.rec ? ' checked' : '') + (ro ? ' disabled' : '') + '> Việc lặp lại hằng tháng (dùng khi tạo tháng mới)</label>' +
      (t.outs && t.outs.length ? '<div class="field"><span>Bài đã ghi ở tab ĐẦU RA (' + t.outs.length + (t.q ? '/' + t.q : '') + ')</span><div class="comments">' + t.outs.map(function (x) { return '<div class="comment"><small>' + esc((x.d && x.d.length ? 'Ngày ' + x.d.join(', ') + ' · ' : '') + stL(x.s, t.p) + (x.note ? ' · ' + x.note : '')) + '</small>' + (x.link ? '<a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.t) + ' ↗</a>' : esc(x.t)) + '</div>'; }).join('') + '</div></div>' : '') +
      (t.note ? '<div class="field"><span>Lưu ý từ sheet</span><div class="comment">' + esc(t.note) + '</div></div>' : '') +
      (!isNew ? '<div class="field"><span>Ghi chú / bình luận</span><div class="comments">' + (t.cm || []).map(function (c) { return '<div class="comment"><small>' + esc((c.by || 'Ẩn danh') + ' · ' + c.at) + '</small>' + esc(c.text) + '</div>'; }).join('') + '</div>' + (ro ? '' : '<textarea name="cm" rows="2" placeholder="Thêm ghi chú…"></textarea>') + '</div>' : '') +
      (!isNew && t.hist && t.hist.length ? '<div class="field"><span>Lịch sử trạng thái</span><div class="hist">' + t.hist.slice().reverse().map(function (h) { var d = new Date(h.at); return '<div>' + d.toLocaleString('vi-VN') + ' — ' + (h.by ? esc(h.by) + ': ' : '') + (ST[h.f] ? stL(h.f) : h.f) + ' → ' + stL(h.to) + '</div>'; }).join('') + '</div></div>' : '') +
      '<small style="color:var(--ink-3)">' + esc(t.src || 'Tạo trên dashboard') + (t.upd ? ' · sửa lần cuối ' + esc(t.upd) : '') + (t.inf ? ' · người phụ trách được suy đoán' : '') + '</small>';
    var foot = ro ? '<button type="button" class="btn" data-close>Đóng</button>' :
      (isNew ? '' : '<button type="button" class="btn danger left" id="dlg-del">' + icon('trash') + 'Xóa</button>') + '<button type="button" class="btn" data-close>Hủy</button><button type="submit" class="btn primary">' + (isNew ? 'Thêm task' : 'Lưu') + '</button>';
    openDialog(isNew ? 'Thêm task · ' + monthLabel(k) : (ro ? 'Chi tiết task' : 'Sửa task'), body, foot, function (form) {
      var del = $('#dlg-del', form); if (del) del.addEventListener('click', function () { dlg.close(); removeTask(t.id); });
      form.p && form.p.addEventListener('change', function () {
        if (form.p.value === '__new') { var n = prompt('Tên người phụ trách mới:'); if (n && n.trim()) { form.p.insertAdjacentHTML('afterbegin', opt(n.trim(), n.trim(), true)); form.p.value = n.trim(); } else form.p.value = t.p; }
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (ro) return dlg.close();
        var name = form.t.value.trim();
        if (!name) { form.t.focus(); form.t.setCustomValidity('Nhập tên task'); form.t.reportValidity(); return; }
        var pd = parseDays(form.d.value, dim);
        if (pd.err) { $('#d-err', form).textContent = pd.err; form.d.focus(); return; }
        var due = form.due.value ? +form.due.value : null;
        if (due && (due < 1 || due > dim)) { $('#d-err', form).textContent = 'Hạn chót phải từ 1 đến ' + dim; return; }
        var n = clone(t);
        var oldS = t.s;
        Object.assign(n, { t: name, p: form.p.value, b: form.b.value || (n.bs && OPS.brandFromName(n.bs)) || detectBrand(name + ' ' + form.c.value), bm: !!form.b.value, c: form.c.value.trim() || 'Khác', d: pd.days, s: form.s.value, pr: form.pr.value, due: due, rv: form.rv.value.trim() || null, q: form.q.value === '' ? null : +form.q.value, link: form.link.value.trim() || null, rec: form.rec.checked, prj: form.prj.value.trim() || null, wo: form.wo.value || null, wn: form.wo.value ? (form.wn.value.trim() || null) : null });
        if (n.p !== t.p) n.inf = false;
        if (n.s !== oldS && !isNew) { n.hist = (n.hist || []).concat([{ at: new Date().toISOString(), f: oldS, to: n.s, by: S.me || undefined }]); if (n.s === 'done') n.dn = todayISO(); else delete n.dn; }
        if (form.cm && form.cm.value.trim()) n.cm = (n.cm || []).concat([{ at: stamp(), by: S.me || null, text: form.cm.value.trim() }]);
        if (isNew) n.src = 'Tạo trên dashboard';
        dlg.close();
        var wf = form.wf && form.wf.value;
        if (isNew && wf) return createWorkflow(n, WORKFLOWS[wf]);
        upsert(n, isNew ? 'Đã thêm task' : 'Đã lưu thay đổi');
      });
    });
  }
  function createWorkflow(base, wf) {
    var k = S.month, dim = daysIn(k), grp = uid(k).replace(k + '-n', 'g');
    var start = base.d[0] || (k === currentMonthKey() ? todayParts().d : 1);
    var ops = [], undo = [];
    wf.steps.forEach(function (step, i) {
      var t = clone(base);
      t.id = uid(k) + i; t.t = base.t + ' — ' + step; t.step = (i + 1) + '/' + wf.steps.length + ' ' + step; t.grp = grp;
      t.d = [Math.min(dim, start + i)]; t.s = i === 0 ? base.s : 'todo'; t.src = 'Mẫu quy trình: ' + wf.name; t.upd = stamp();
      if (/duyệt/i.test(step) && base.rv) t.rv = base.rv;
      ops.push({ op: 'upsert', m: k, task: t, base: 0 }); undo.push({ op: 'delete', m: k, id: t.id });
    });
    commit(ops, undo, 'Đã tạo ' + wf.steps.length + ' bước quy trình “' + wf.name + '”');
  }

  function newMonthDialog() {
    var keys = allKeys();
    var last = workingKeys().slice(-1)[0] || keys.slice(-1)[0] || currentMonthKey();
    var target = nextKey(last);
    while (S.state.months[target]) target = nextKey(target);
    var body = '<div class="row2"><div class="field"><span>Tháng mới</span><input name="target" type="month" value="' + target + '" required></div>' +
      '<div class="field"><span>Nhân bản từ tháng</span><select name="src">' + keys.slice().reverse().map(function (k) { return opt(k, monthLabel(k) + (isWorking(k) ? '' : ' (tham khảo)'), k === S.month); }).join('') + '</select></div></div>' +
      '<div class="field"><span>Lấy những task nào?</span><div class="radio-list">' +
      [['all', 'Tất cả (trừ task hủy)', 'Giữ nguyên danh sách việc của tháng gốc'], ['open', 'Chỉ task chưa xong', 'Chuyển tiếp việc còn dở sang tháng mới'], ['rec', 'Chỉ việc lặp lại', 'Các task được đánh dấu “Việc lặp lại hằng tháng”'], ['empty', 'Tháng trống', 'Bắt đầu từ đầu, không lấy task nào']].map(function (o, i) {
        return '<label><input type="radio" name="mode" value="' + o[0] + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + o[1] + '</b><small>' + o[2] + '</small></span></label>';
      }).join('') + '</div></div>' +
      '<label class="check-row"><input type="checkbox" name="keep"> Giữ nguyên các ngày làm (nếu ngày vượt quá số ngày của tháng mới sẽ bị bỏ)</label>' +
      '<small style="color:var(--ink-3)">Task nhân bản sẽ về trạng thái “Chưa cập nhật”. Ghi chú và lịch sử không được sao chép.</small><span class="err" id="nm-err" style="color:var(--st-cancel)"></span>';
    openDialog('Tạo tháng mới', body, '<button type="button" class="btn" data-close>Hủy</button><button type="submit" class="btn primary">Tạo tháng</button>', function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var tk = form.target.value;
        if (!/^\d{4}-\d{2}$/.test(tk)) { $('#nm-err', form).textContent = 'Chọn tháng hợp lệ'; return; }
        if (S.state.months[tk]) { $('#nm-err', form).textContent = monthLabel(tk) + ' đã là tháng làm việc. Chọn tháng khác.'; return; }
        var mode = form.mode.value, src = tasksOf(form.src.value), dim = daysIn(tk);
        var pick = src.filter(function (t) {
          if (mode === 'empty') return false;
          if (t.s === 'cancel') return false;
          if (mode === 'open') return t.s !== 'done';
          if (mode === 'rec') return t.rec;
          return true;
        });
        var tasks = pick.map(function (t, i) {
          var n = clone(t);
          n.id = tk + '-c' + i + Math.random().toString(36).slice(2, 5);
          n.s = 'todo'; delete n.dn; n.hist = []; n.cm = []; n.rev = 0; delete n.note; delete n.grp;
          n.d = form.keep.checked ? t.d.filter(function (d) { return d <= dim; }) : [];
          n.due = form.keep.checked && t.due && t.due <= dim ? t.due : null;
          n.src = 'Nhân bản từ ' + monthLabel(form.src.value);
          n.upd = stamp();
          return n;
        });
        dlg.close();
        S.month = tk;
        commit([{ op: 'month', m: tk, tasks: tasks }], [{ op: 'dropMonth', m: tk }], 'Đã tạo ' + monthLabel(tk) + ' với ' + tasks.length + ' task', { anyMonth: true });
      });
    });
  }

  function kpiDialog() {
    var k = S.month, kp = S.state.kpi[k] || {};
    var ppl = peopleOf(k);
    allPeople().forEach(function (p) { if (ppl.indexOf(p) < 0) ppl.push(p); });
    var body = '<p style="margin:0;color:var(--ink-2)">Số task cần hoàn thành của mỗi người trong ' + monthLabel(k).toLowerCase() + '. Để trống = dùng tổng số task được giao (trừ task hủy).</p>' +
      ppl.map(function (p) {
        var cnt = tasksOf(k).filter(function (t) { return t.p === p && t.s !== 'cancel'; }).length;
        return '<div class="field" style="grid-template-columns:30px 1fr 110px;align-items:center;gap:10px">' + avatar(p, 'sm') + '<span style="font-size:14px;color:var(--ink)">' + esc(p) + ' <small style="color:var(--ink-3)">(' + cnt + ' task)</small></span><input type="number" min="0" name="k_' + esc(p) + '" value="' + esc(kp[p] || '') + '" placeholder="' + cnt + '" aria-label="KPI của ' + esc(p) + '"></div>';
      }).join('');
    openDialog('Đặt KPI · ' + monthLabel(k), body, '<button type="button" class="btn" data-close>Hủy</button><button type="submit" class="btn primary">Lưu KPI</button>', function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var ops = [], undo = [];
        ppl.forEach(function (p) {
          var v = form['k_' + p].value; var old = kp[p];
          var nv = v === '' ? null : +v;
          if ((old || null) !== nv) { ops.push({ op: 'kpi', m: k, person: p, target: nv }); undo.push({ op: 'kpi', m: k, person: p, target: old == null ? null : old }); }
        });
        dlg.close();
        if (ops.length) commit(ops, undo, 'Đã cập nhật KPI');
      });
    });
  }

  function settingsDialog() {
    var m = S.meta || {};
    var body = '<div class="field"><span>Nguồn dữ liệu</span><div class="comment"><b>' + esc(store.label) + '</b><br>' +
      (store.mode === 'local' ? 'Đang chạy chế độ demo: thay đổi chỉ lưu trên trình duyệt này. Để cả team dùng chung và đồng bộ Google Sheet, triển khai Apps Script theo README.' :
        'Trạng thái lưu trong tab ẩn <code>_dashboard_state</code> của Google Sheet. ' + (m.syncedAt ? 'Lần đọc sheet gần nhất: ' + esc(m.syncedAt) + '.' : '') + (m.writeBack ? ' Đang bật ghi màu trạng thái ngược vào sheet.' : ' Không ghi ngược vào các tab tháng.')) +
      '</div></div>' +
      '<div class="field"><span>Tên của bạn (ghi vào lịch sử và ghi chú)</span><input name="me" value="' + esc(S.me) + '" list="ppl-list2" placeholder="VD: Trí"><datalist id="ppl-list2">' + allPeople().map(function (p) { return '<option value="' + esc(p) + '">'; }).join('') + '</datalist></div>' +
      '<div class="field"><span>Giao diện</span><select name="theme">' + opt('auto', 'Theo hệ thống', S.theme === 'auto') + opt('light', 'Sáng', S.theme === 'light') + opt('dark', 'Tối', S.theme === 'dark') + '</select></div>' +
      (store.mode !== 'gas' ? '<div class="field"><span>URL Web App (Apps Script /exec) — để trống nếu dùng demo</span><input name="api" type="url" value="' + esc(lsGet('mkt.apiUrl', '') || CFG.API_URL || '') + '" placeholder="https://script.google.com/macros/s/…/exec"></div>' +
        '<div class="field"><span>Mã truy cập API (nếu Web App yêu cầu)</span><input name="token" type="password" value="' + esc(lsGet('mkt.token', '')) + '" autocomplete="off"><small>Chỉ lưu trong trình duyệt của bạn.</small></div>' : '') +
      '<div class="field"><span>Google Sheet nguồn</span><a href="' + esc(CFG.SHEET_URL) + '" target="_blank" rel="noopener">' + icon('sheet', 'sr-only') + 'BÁO CÁO TEAM MARKETING ↗</a></div>' +
      '<small style="color:var(--ink-3)">Phím tắt: Ctrl/⌘+Z hoàn tác · / tìm kiếm · N thêm task.<br>© 2026 Phòng Marketing HMSG.</small>';
    var foot = (store.mode === 'local' ? '<button type="button" class="btn danger left" id="reset-demo">Xóa dữ liệu demo</button>' : '<button type="button" class="btn left" id="sync-now">' + icon('sync') + 'Đồng bộ từ Sheet</button>') + '<button type="button" class="btn" data-close>Đóng</button><button type="submit" class="btn primary">Lưu</button>';
    openDialog('Cài đặt', body, foot, function (form) {
      var rs = $('#reset-demo', form); if (rs) rs.addEventListener('click', function () { if (confirm('Xóa mọi thay đổi demo và tải lại dữ liệu mẫu?')) { store.reset(); dlg.close(); S.undo = []; reload(); } });
      var sn = $('#sync-now', form); if (sn) sn.addEventListener('click', function () { dlg.close(); syncSheet(); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        S.me = form.me.value.trim(); lsSet('mkt.me', S.me);
        S.theme = form.theme.value; lsSet('mkt.theme', S.theme);
        var reloadNeeded = false;
        if (form.api) {
          var api = form.api.value.trim(), tok = form.token.value;
          if (api !== (lsGet('mkt.apiUrl', '') || CFG.API_URL || '')) { lsSet('mkt.apiUrl', api); reloadNeeded = true; }
          if (tok !== lsGet('mkt.token', '')) { lsSet('mkt.token', tok); reloadNeeded = true; }
        }
        dlg.close();
        if (reloadNeeded) { store = pickStore(); S.undo = []; reload(); } else render();
        toast('Đã lưu cài đặt');
      });
    });
  }

  /* ======================================================================
   * 9. Toast, tooltip, theme
   * ==================================================================== */
  function toast(msg, kind, undoFn) {
    var w = $('#toasts');
    var el = document.createElement('div');
    el.className = 'toast' + (kind === 'err' ? ' err' : '');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (undoFn ? '<button type="button">Hoàn tác</button>' : '');
    if (undoFn) el.querySelector('button').addEventListener('click', function () { el.remove(); undoFn(); });
    w.appendChild(el);
    while (w.children.length > 3) w.firstChild.remove();
    setTimeout(function () { el.remove(); }, kind === 'err' ? 7000 : 4500);
  }
  var tip = $('#tooltip');
  function showTip(html, ev) {
    tip.innerHTML = html; tip.classList.add('show');
    var x = ev.clientX + 14, y = ev.clientY + 14, r = tip.getBoundingClientRect();
    if (x + r.width > innerWidth - 8) x = ev.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = ev.clientY - r.height - 14;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() { tip.classList.remove('show'); }
  function isDark() { return S.theme === 'dark' || (S.theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
  function applyTheme() { if (S.theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', S.theme); }
  function setBusy(b) { S.busy = b; var s = $('[data-act="sync"]'); if (s) s.classList.toggle('spin', b); }

  /* ======================================================================
   * 10. Sự kiện
   * ==================================================================== */
  function toggleFilter(key, val) { S.f[key] = S.f[key] === val ? null : val; render(); }
  function setPersona(p) { S.f.person = p; lsSet('mkt.persona', p); if (p && S.view === 'thanh-vien') S.view = 'tong-quan'; render(); scrollTo(0, 0); }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    $$('.menu.open').forEach(function (m) { if (!el || !m.parentNode.contains(el)) m.classList.remove('open'); });
    if (!el || el.tagName === 'SELECT') return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id');
    switch (act) {
      case 'view': S.view = el.getAttribute('data-view'); render(); scrollTo(0, 0); break;
      case 'filter-person': toggleFilter('person', el.getAttribute('data-person')); lsSet('mkt.persona', persona()); break;
      case 'filter-day': toggleFilter('day', +el.getAttribute('data-day')); break;
      case 'filter-status': var st = el.getAttribute('data-st') || null; if (el.hasAttribute('data-exact')) { S.f.status = st; render(); } else toggleFilter('status', st); break;
      case 'show-late': S.f.status = 'late'; S.view = 'checklist'; render(); scrollTo(0, 0); break;
      case 'clear': S.f[el.getAttribute('data-k')] = el.getAttribute('data-k') === 'q' ? '' : null; if (el.getAttribute('data-k') === 'person') lsSet('mkt.persona', null); render(); break;
      case 'clear-all': S.f = { person: null, day: null, status: null, q: '', brand: null, type: null }; lsSet('mkt.persona', null); render(); break;
      case 'persona': setPersona(el.getAttribute('data-person') || null); break;
      case 'brand': var bb = el.getAttribute('data-b') || null; S.f.brand = S.f.brand === bb ? null : bb; render(); break;
      case 'brand-open': S.f.brand = el.getAttribute('data-b'); S.view = 'checklist'; render(); scrollTo(0, 0); break;
      case 'type': toggleFilter('type', el.getAttribute('data-type')); break;
      case 'add-wf': taskDialog(null, el.getAttribute('data-wf')); break;
      case 'toggle-st': var s2 = el.getAttribute('data-st'); S.hiddenSt[s2] = !S.hiddenSt[s2]; render(); break;
      case 'daily-mode': S.dailyMode = el.getAttribute('data-mode'); render(); break;
      case 'group': S.group = el.getAttribute('data-g'); render(); break;
      case 'tick': var t = findTask(id); if (t) setStatus(id, t.s === 'done' ? 'doing' : 'done'); break;
      case 'menu': e.stopPropagation(); el.nextElementSibling.classList.toggle('open'); break;
      case 'edit': taskDialog(id); break;
      case 'open-task': if (S.month !== el.getAttribute('data-m')) { S.month = el.getAttribute('data-m'); S.f.day = null; render(); } taskDialog(id); break;
      case 'dup': duplicateTask(id); break;
      case 'del': var td = findTask(id); if (td && confirm('Xóa task “' + td.t + '”?')) removeTask(id); break;
      case 'add': taskDialog(null); break;
      case 'new-month': newMonthDialog(); break;
      case 'kpi': kpiDialog(); break;
      case 'settings': settingsDialog(); break;
      case 'undo': doUndo(); break;
      case 'sync': syncSheet(); break;
      case 'theme': S.theme = isDark() ? 'light' : 'dark'; lsSet('mkt.theme', S.theme); render(); break;
      case 'export': exportTasks(); break;
      case 'export-report': exportReport(); break;
      case 'goto-month': S.month = el.getAttribute('data-m'); S.f.day = null; S.view = 'tong-quan'; render(); scrollTo(0, 0); break;
      case 'bulk-assign': bulkAssign(); break;
      case 'bulk-confirm': bulkAssign(true); break;
      case 'bulk-brand': bulkBrand(); break;
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'month-sel') { S.month = el.value; S.f.day = null; render(); return; }
    if (el.id === 'st-filter') { S.f.status = el.value || null; render(); return; }
    if (el.id === 'persona-sel') { setPersona(el.value || null); return; }
    if (el.id === 'brand-all') { $$('.brand-cb').forEach(function (c) { c.checked = el.checked; }); return; }
    if (el.id === 'inf-all') { $$('.inf-cb').forEach(function (c) { c.checked = el.checked; }); return; }
    if (el.getAttribute('data-act') === 'status') setStatus(el.getAttribute('data-id'), el.value);
  });
  var onSearch = debounce(function (v) { S.f.q = v; render(); }, 180);
  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') onSearch(e.target.value);
    if (e.target.id === 'price-q') filterPrices(e.target.value);
  });
  function filterPrices(v) {
    var q = String(v || '').trim().toLowerCase();
    $$('.ptile').forEach(function (el) { el.hidden = !!q && el.getAttribute('data-k').indexOf(q) < 0; });
    $$('.price-card .price-grid').forEach(function (g) { var none = !g.querySelector('.ptile:not([hidden])'); g.hidden = none; var h = g.previousElementSibling; if (h && h.tagName === 'H4') h.hidden = none; });
    $$('.price-brand').forEach(function (bx) { bx.hidden = !bx.querySelector('.ptile:not([hidden])'); });
  }
  document.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || dlg.open;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); doUndo(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); $('#q').focus(); }
    else if (e.key.toLowerCase() === 'n' && !typing && !e.ctrlKey && !e.metaKey && isWorking(S.month)) { e.preventDefault(); taskDialog(null); }
    else if (e.key === 'Escape') $$('.menu.open').forEach(function (m) { m.classList.remove('open'); });
  });

  function bindAfterRender() {
    // Tooltip & click cho biểu đồ ngày
    var dc = $('#daily-chart');
    if (dc) {
      dc.addEventListener('mousemove', function (e) {
        var h = e.target.closest('.hit');
        if (!h) return hideTip();
        var k = S.month, m = parseKey(k).m;
        if (h.hasAttribute('data-cum')) {
          var d0 = +h.getAttribute('data-cum');
          return showTip('<b>' + DOW[dow(k, d0)] + ', ' + d0 + '/' + m + '</b><div class="tr"><span><i class="sw line" style="background:var(--brand)"></i>Đã xong</span><b style="display:inline">' + (h.getAttribute('data-done') || '—') + '</b></div><div class="tr"><span><i class="sw line" style="background:#8a93a6"></i>Kế hoạch</span><b style="display:inline">' + h.getAttribute('data-plan') + '</b></div>', e);
        }
        var d = +h.getAttribute('data-day');
        var l = filtered(k, ['day', 'status']).filter(function (t) { return t.d.indexOf(d) >= 0; });
        var rows = STATUSES.map(function (s) { var n = l.filter(function (t) { return t.s === s; }).length; return n ? '<div class="tr"><span><i class="sw" style="background:' + ST[s].color + '"></i>' + stL(s) + '</span><b style="display:inline">' + n + '</b></div>' : ''; }).join('');
        showTip('<b>' + DOW[dow(k, d)] + ', ' + d + '/' + m + ' · ' + l.length + ' task</b>' + (rows || 'Không có task') + (l.length ? '<div style="margin-top:6px;opacity:.7">Bấm để lọc ngày này</div>' : ''), e);
      });
      dc.addEventListener('mouseleave', hideTip);
      dc.addEventListener('click', function (e) { var h = e.target.closest('.hit[data-day]'); if (h) { hideTip(); toggleFilter('day', +h.getAttribute('data-day')); } });
    }
    var pc = $('#people-chart');
    if (pc) {
      pc.addEventListener('mousemove', function (e) {
        var h = e.target.closest('.hit'); if (!h) return hideTip();
        var tot = +h.getAttribute('data-total'), dn = +h.getAttribute('data-done');
        showTip('<b>' + esc(h.getAttribute('data-person')) + '</b><div class="tr"><span><i class="sw" style="background:var(--brand)"></i>Tổng task</span><b style="display:inline">' + tot + '</b></div><div class="tr"><span><i class="sw" style="background:' + ST.done.color + '"></i>Đã xong</span><b style="display:inline">' + dn + ' (' + pct(dn, tot) + '%)</b></div>', e);
      });
      pc.addEventListener('mouseleave', hideTip);
      pc.addEventListener('click', function (e) { var h = e.target.closest('.hit'); if (h) { hideTip(); toggleFilter('person', h.getAttribute('data-person')); } });
    }
    $$('.donut-wrap path').forEach(function (p) {
      p.addEventListener('mousemove', function (e) { var s = p.getAttribute('data-tip-st'); showTip('<b>' + stL(s) + '</b>' + p.getAttribute('data-n') + ' task', e); });
      p.addEventListener('mouseleave', hideTip);
    });
    // Kéo thả Kanban
    $$('.kcard[draggable="true"]').forEach(function (c) {
      c.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', c.getAttribute('data-drag-id')); e.dataTransfer.effectAllowed = 'move'; c.classList.add('dragging'); });
      c.addEventListener('dragend', function () { c.classList.remove('dragging'); });
    });
    $$('[data-drop-st]').forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', function () { col.classList.remove('over'); });
      col.addEventListener('drop', function (e) { e.preventDefault(); col.classList.remove('over'); var id = e.dataTransfer.getData('text/plain'); if (id) setStatus(id, col.getAttribute('data-drop-st')); });
    });
    // Kéo thả lịch
    $$('[data-from-day][draggable="true"]').forEach(function (c) {
      c.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', c.getAttribute('data-drag-id') + '|' + c.getAttribute('data-from-day')); c.classList.add('dragging'); });
      c.addEventListener('dragend', function () { c.classList.remove('dragging'); });
    });
    $$('[data-drop-day]').forEach(function (cell) {
      cell.addEventListener('dragover', function (e) { if (isWorking(S.month)) { e.preventDefault(); cell.classList.add('over'); } });
      cell.addEventListener('dragleave', function () { cell.classList.remove('over'); });
      cell.addEventListener('drop', function (e) {
        e.preventDefault(); cell.classList.remove('over');
        var parts = (e.dataTransfer.getData('text/plain') || '').split('|');
        var t = findTask(parts[0]); if (!t) return;
        var from = +parts[1], to = +cell.getAttribute('data-drop-day');
        if (from === to) return;
        var n = clone(t);
        n.d = n.d.filter(function (d) { return d !== from; }); if (n.d.indexOf(to) < 0) n.d.push(to);
        n.d.sort(function (a, b) { return a - b; });
        upsert(n, from ? 'Đã dời “' + trunc(t.t, 30) + '” từ ngày ' + from + ' sang ' + to : 'Đã xếp lịch ngày ' + to);
      });
    });
  }

  function bulkAssign(confirmOnly) {
    var ids = $$('.inf-cb').filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
    if (!ids.length) { toast('Chọn ít nhất một task'); return; }
    var p = $('#inf-person') && $('#inf-person').value;
    if (!confirmOnly && !p) { toast('Chọn người để gán'); return; }
    var ops = [], undo = [];
    ids.forEach(function (id) {
      var t = findTask(id); if (!t) return;
      var n = clone(t); n.inf = false; if (!confirmOnly) n.p = p; n.upd = stamp();
      ops.push({ op: 'upsert', m: S.month, task: n, base: t.rev }); undo.push({ op: 'upsert', m: S.month, task: clone(t) });
    });
    commit(ops, undo, confirmOnly ? 'Đã xác nhận ' + ops.length + ' task' : 'Đã gán ' + ops.length + ' task cho ' + p);
  }

  /* ---------- Xuất CSV (mở được bằng Excel, có BOM UTF-8) ---------- */
  function csv(rows) { return '﻿' + rows.map(function (r) { return r.map(function (v) { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n'); }
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function exportTasks() {
    var k = S.month;
    var rows = [['Tháng', 'Nhân viên', 'Hạng mục', 'Task', 'Số lượng', 'Ngày làm', 'Trạng thái', 'Trễ hạn', 'Ưu tiên', 'Hạn chót', 'Người duyệt', 'Link', 'Ngày xong', 'Nguồn']];
    filtered(k).forEach(function (t) { rows.push([k, t.p, t.c, t.t, t.q, fmtDays(t.d), stL(t.s), isLate(t, k) ? 'Có' : '', PRIORITY[t.pr] || '', t.due || '', t.rv || '', t.link || '', t.dn || '', t.src]); });
    download('hmsg-mkt-viec-' + k + '.csv', csv(rows));
  }
  function exportReport() {
    var k = S.month, pv = pivot(k);
    var rows = [['Nhân viên'].concat(STATUSES.map(function (s) { return stL(s); })).concat(['Tổng', 'Trễ hạn', '% hoàn thành'])];
    pv.ppl.forEach(function (p) { var c = stats(pv.list.filter(function (t) { return t.p === p; }), k); rows.push([p].concat(STATUSES.map(function (s) { return c[s]; })).concat([c.total, c.late, c.pct + '%'])); });
    rows.push([]); rows.push(['Hạng mục'].concat(pv.ppl).concat(['Tổng']));
    pv.cats.forEach(function (c) { var l = pv.list.filter(function (t) { return t.c === c; }); rows.push([c].concat(pv.ppl.map(function (p) { var x = l.filter(function (t) { return t.p === p; }); return x.length ? x.filter(function (t) { return t.s === 'done'; }).length + '/' + x.length : ''; })).concat([l.length])); });
    download('hmsg-mkt-bao-cao-' + k + '.csv', csv(rows));
  }

  /* ======================================================================
   * 11. Tải dữ liệu, đồng bộ, URL
   * ==================================================================== */
  function absorb(res) {
    S.state = migrateState(res.state);
    S.ref = migrateRef(res.ref);
    S.meta = res.meta || {};
    if (res.extra) S.extra = res.extra;
    applyConfig(S.extra && S.extra.config);
    if (!S.month || !tasksOf(S.month).length && !isWorking(S.month)) S.month = defaultMonth();
  }
  function reload() {
    return store.load().then(function (res) { absorb(res); S.online = true; render(); })
      .catch(function (e) { S.online = false; render(); toast('Không tải được dữ liệu: ' + (e && e.message || e), 'err'); });
  }
  function syncSheet() {
    setBusy(true);
    store.sync().then(function (res) {
      absorb(res); S.online = true;
      var r = res.report;
      toast(r ? 'Đã đồng bộ sheet: ' + r.added + ' task mới, ' + r.updated + ' task cập nhật' + (r.months && r.months.length ? ', thêm ' + r.months.map(function (m) { return monthLabel(m); }).join(', ') : '') : 'Đã tải lại dữ liệu');
    }).catch(function (e) { toast('Đồng bộ lỗi: ' + (e && e.message || e), 'err'); })
      .then(function () { setBusy(false); render(); });
  }
  function readHash() {
    var h = decodeURIComponent(location.hash || '');
    var m = /#m-(\d{4}-\d{2})/.exec(h); // tương thích bản cũ
    if (m) { S.month = m[1]; return; }
    m = /^#\/([\w-]+)(?:\/(\d{4}-\d{2}))?/.exec(h);
    if (m) { if (VIEWS.some(function (v) { return v.id === m[1]; })) S.view = m[1]; if (m[2]) S.month = m[2]; }
  }
  function writeHash() {
    var h = '#/' + S.view + '/' + S.month;
    if (location.hash !== h) { try { history.replaceState(null, '', h); } catch (e) { /* Apps Script iframe */ } }
  }
  window.addEventListener('hashchange', function () { readHash(); render(); });
  // Tự kiểm tra thay đổi từ người khác
  function poll() {
    if (document.hidden || S.busy || dlg.open || store.mode === 'local') return;
    store.version().then(function (v) { if (v && v.ver != null && v.ver !== S.state.ver) return store.load().then(function (res) { absorb(res); render(); }); }).catch(function () { /* im lặng */ });
  }
  setInterval(poll, (CFG.POLL_SECONDS || 45) * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); }); // quay lại tab: kiểm tra ngay
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (S.theme === 'auto') render(); });

  readHash();
  applyTheme();
  reload();

  // Xuất cho test
  window.__MKT__ = { S: S, parseDays: parseDays, fmtDays: fmtDays, applyOpsLocal: applyOpsLocal, migrateState: migrateState, isLate: isLate, workType: workType, stL: stL };
})();
