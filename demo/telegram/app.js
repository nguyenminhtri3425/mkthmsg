/*
 * HMSG · Màn hình theo dõi Telegram (demo) — xử lý.
 * BẢN DEMO — DỮ LIỆU GIẢ. Mô phỏng: nhân viên bấm nút trong bot Telegram → sự kiện đẩy lên màn hình theo dõi của trưởng phòng.
 * Khi làm bot thật, mỗi lần bấm nút bot (Apps Script doPost, webhook Telegram) ghi 1 dòng sự kiện đúng cấu trúc EVENT bên dưới
 * vào tab ẩn "_tele_log", rồi màn hình này đọc lại mỗi vài giây. Phần giao diện giữ nguyên.
 *
 * EVENT = {
 * ts:     "2026-12-10T08:15:00+07:00",   // thời điểm
 * who:    "Tiên",                        // tên trong CẤU HÌNH - Thành viên (bot tra theo Telegram chat_id)
 * act:    "doing" | "done" | "link" | "late" | "review" | "help" | "assign" | "approve" | "reject" | "remind",
 * task:   { id, t, khoa, due },          // việc trên dashboard
 * link:   "https://…",                   // khi gửi link bài
 * note:   "…",                           // lý do trễ, câu hỏi…
 * by:     "Linh"                         // người giao / duyệt (với assign, approve, reject)
 * }
 */
(function () {
  'use strict';
  /* ---------------- Dữ liệu giả ---------------- */
  var TEAM = [
    { n: 'Linh', role: 'Trưởng phòng', c: '#0b5cab' },
    { n: 'Trí', role: 'Tim mạch · NTK · Digital', c: '#c0392b' },
    { n: 'Tiên', role: 'CTCH · NTH · KOL', c: '#1f8fb0' },
    { n: 'Hương', role: 'Sản · CLB tiền sản', c: '#d0679a' },
    { n: 'Lợi', role: 'Tiêu hóa · Sự kiện', c: '#d98e04' },
    { n: 'Ngọc', role: 'Cấp cứu · PR', c: '#e4572e' },
    { n: 'Diệu', role: 'Thiết kế · Chụp hình', c: '#7b4fb8' },
    { n: 'Bảo', role: 'Video editor', c: '#2f9a6a' }
  ];
  var MEMBERS = TEAM.slice(1);
  var TASKS0 = {
    'Trí': [['t1', 'Bài viết: dấu hiệu nhồi máu cơ tim', 'Tim mạch', '10/12'], ['t2', 'Báo cáo số liệu Digital tuần', 'Chung', '10/12'], ['t3', 'Gửi tin ZNS nhắc lịch tái khám', 'Nội thần kinh', '11/12']],
    'Tiên': [['n1', 'Chốt lịch KOL quay khoa CTCH', 'CTCH', '10/12'], ['n2', 'Bài ca bệnh thay khớp gối', 'CTCH', '11/12'], ['n3', 'Video Gặp BS Tai mũi họng', 'Tai mũi họng', '12/12']],
    'Hương': [['h1', 'Thông báo lớp tiền sản tháng 12', 'Sản', '10/12'], ['h2', 'Chuẩn bị quà lớp tiền sản', 'Sản', '13/12']],
    'Lợi': [['l1', 'Kế hoạch Hội nghị khoa học 2027', 'Chung', '12/12'], ['l2', 'Bài viết tầm soát dạ dày', 'Tiêu hóa', '10/12']],
    'Ngọc': [['g1', 'Thông cáo báo chí: cấp cứu 24/7', 'Cấp cứu', '10/12'], ['g2', 'Bài sơ cứu đuối nước', 'Cấp cứu', '11/12']],
    'Diệu': [['d1', 'Poster lớp tiền sản', 'Sản', '10/12'], ['d2', 'Cập nhật màn hình sảnh tầng 1', 'Chung', '10/12'], ['d3', 'Chụp ekip khoa CTCH', 'CTCH', '11/12']],
    'Bảo': [['b1', 'Dựng video KOL khoa CTCH', 'CTCH', '12/12'], ['b2', 'Cắt reel Bác sĩ ơi số 3', 'Tim mạch', '10/12']]
  };
  /* Kịch bản: [phút kể từ 0:00, người, hành động, mã việc, ghi chú/link] */
  var SCRIPT = [
    [7 * 60 + 30, '*', 'remind'],
    [7 * 60 + 41, 'Diệu', 'doing', 'd2'],
    [7 * 60 + 52, 'Trí', 'doing', 't2'],
    [8 * 60 + 5, 'Tiên', 'doing', 'n1'],
    [8 * 60 + 18, 'Ngọc', 'doing', 'g1'],
    [8 * 60 + 34, 'Hương', 'review', 'h1', 'Nhờ chị Linh duyệt nội dung thông báo'],
    [8 * 60 + 50, 'Diệu', 'done', 'd2', 'https://example.com/anh-man-hinh-sanh'],
    [9 * 60 + 10, 'Bảo', 'doing', 'b2'],
    [9 * 60 + 25, 'Lợi', 'late', 'l2', 'BS chưa gửi lại bài, xin dời sang 12/12'],
    [9 * 60 + 47, 'Trí', 'done', 't2', 'https://example.com/bao-cao-digital-tuan'],
    [10 * 60 + 5, 'Tiên', 'help', 'n1', 'KOL báo giá cao hơn dự kiến, chị xem giúp em'],
    [10 * 60 + 30, 'Ngọc', 'review', 'g1', 'Thông cáo đã xong, chờ chị duyệt gửi báo'],
    [10 * 60 + 52, 'Diệu', 'doing', 'd1'],
    [11 * 60 + 15, 'Bảo', 'link', 'b2', 'https://example.com/reel-bac-si-oi-3'],
    [11 * 60 + 40, 'Trí', 'doing', 't1'],
    [13 * 60 + 20, 'Hương', 'doing', 'h2'],
    [13 * 60 + 45, 'Diệu', 'done', 'd1', 'https://example.com/poster-lop-tien-san'],
    [14 * 60 + 10, 'Trí', 'link', 't1', 'https://example.com/bai-nhoi-mau-co-tim'],
    [14 * 60 + 35, 'Lợi', 'doing', 'l1'],
    [15 * 60 + 30, '*', 'remind'],
    [15 * 60 + 42, 'Tiên', 'done', 'n1'],
    [16 * 60, '*', 'close']
  ];
  var ST = { approve: 'Chị Linh', doing: 'Đang làm', done: 'Xong', review: 'Chờ duyệt', wait: 'Xin dời', help: 'Cần hỗ trợ', assign: 'Giao mới', reject: 'Cần sửa', remind: 'Bot nhắc', link: 'Đã đăng' };

  /* ---------------- Trạng thái ---------------- */
  var S;
  function reset() {
    S = { min: 7 * 60, step: 0, tasks: {}, chats: {}, unread: {}, feed: [], pending: [], last: {}, view: 'Tiên', playing: true, uid: 0 };
    MEMBERS.forEach(function (m) {
      S.tasks[m.n] = (TASKS0[m.n] || []).map(function (a) { return { id: a[0], t: a[1], khoa: a[2], due: a[3], s: 'todo' }; });
      S.chats[m.n] = [{ day: 'Hôm nay' }]; S.unread[m.n] = 0;
    });
    render();
  }
  var person = function (n) { return TEAM.filter(function (m) { return m.n === n; })[0]; };
  var taskOf = function (who, id) { return (S.tasks[who] || []).filter(function (t) { return t.id === id; })[0]; };
  var hm = function (m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var av = function (n) { var p = person(n) || { c: '#8596ab' }; return '<span class="av" style="background:' + p.c + '">' + esc(n.slice(0, 2)) + '</span>'; };

  /* ---------------- Chat ---------------- */
  function bot(who, text, kb) { S.chats[who].push({ from: 'bot', text: text, kb: kb || null, at: S.min }); if (who !== S.view) S.unread[who]++; }
  function me(who, text) { S.chats[who].push({ from: 'me', text: text, at: S.min }); }
  function taskKb(t) {
    return [['doing:' + t.id, '▶ Đang làm'], ['done:' + t.id, '✅ Xong'], ['review:' + t.id, '👀 Gửi duyệt'], ['late:' + t.id, '⏰ Xin dời'], ['link:' + t.id, '🔗 Gửi link', 'full']];
  }
  function sendList(who, isEvening) {
    var open = S.tasks[who].filter(function (t) { return t.s !== 'done'; });
    if (!open.length) { bot(who, isEvening ? 'Hôm nay ' + who + ' xong hết việc rồi. Cảm ơn nhé! 🎉' : 'Hôm nay ' + who + ' chưa có việc nào.'); return; }
    bot(who, (isEvening ? '⏰ 15:30 · Còn ' + open.length + ' việc chưa xong, cập nhật trước 16:00 nhé:' : '☀️ Chào ' + who + '! Hôm nay có ' + open.length + ' việc:'));
    open.forEach(function (t) { bot(who, '• ' + t.t + '\n  ' + t.khoa + ' · hạn ' + t.due + ' · ' + (ST[t.s] || 'Chưa bắt đầu'), taskKb(t)); });
  }

  /* ---------------- Sự kiện → màn hình trưởng phòng ---------------- */
  function push(ev) {
    ev.id = ++S.uid; ev.at = S.min; S.feed.unshift(ev); S.last[ev.who] = S.min; ev.fresh = true;
    if (ev.act === 'review' || ev.act === 'late' || ev.act === 'help') S.pending.unshift(ev);
  }
  function act(who, kind, id, extra, fromScript) {
    var t = taskOf(who, id); if (!t) return;
    if (kind === 'link' && !extra) { S.waitLink = { who: who, id: id }; bot(who, '🔗 Dán link bài "' + t.t + '" vào ô chat nhé.'); return; }
    if (kind === 'late' && !extra && !fromScript) extra = 'Chưa kịp, xin dời 1 ngày';
    if (kind === 'review' && !extra && !fromScript) extra = 'Nhờ chị duyệt giúp em';
    var label = { doing: '▶ Đang làm', done: '✅ Xong', review: '👀 Gửi duyệt', late: '⏰ Xin dời', link: '🔗 ' + extra, help: '🙋 Cần hỗ trợ' }[kind];
    me(who, label + (kind === 'link' ? '' : ' · ' + t.t) + (extra && kind !== 'link' && kind !== 'done' ? '\n' + extra : ''));
    if (kind === 'doing') { t.s = 'doing'; bot(who, 'Đã ghi: ' + t.t + ' → Đang làm.'); }
    if (kind === 'done') { t.s = 'done'; if (extra) t.link = extra; bot(who, 'Tuyệt! "' + t.t + '" đã chuyển sang Xong. ' + (t.link ? '' : 'Có link bài thì bấm 🔗 gửi thêm nhé.')); }
    if (kind === 'link') { t.s = 'done'; t.link = extra; bot(who, 'Đã lưu link và đánh dấu Xong: ' + t.t); }
    if (kind === 'review') { t.s = 'review'; bot(who, 'Đã gửi chị Linh duyệt. Có kết quả bot báo ngay.'); }
    if (kind === 'late') { t.s = 'wait'; bot(who, 'Đã báo chị Linh xin dời hạn. Chờ chị phản hồi nhé.'); }
    if (kind === 'help') { bot(who, 'Đã chuyển câu hỏi cho chị Linh.'); }
    push({ who: who, act: kind === 'late' ? 'wait' : kind, kind: kind, task: t, link: kind === 'link' || kind === 'done' ? extra : null, note: kind === 'link' || kind === 'done' ? null : extra });
  }
  function remindAll(evening) {
    MEMBERS.forEach(function (m) { sendList(m.n, evening); });
    push({ who: 'Bot', act: 'remind', note: evening ? 'Nhắc cập nhật cuối ngày cho ' + MEMBERS.length + ' người' : 'Gửi danh sách việc buổi sáng cho ' + MEMBERS.length + ' người' });
  }
  function resolve(id, ok) {
    var ev = S.pending.filter(function (e) { return e.id === id; })[0]; if (!ev) return;
    S.pending = S.pending.filter(function (e) { return e.id !== id; });
    var t = ev.task, w = ev.who, msg;
    if (ev.kind === 'review') { t.s = ok ? 'doing' : 'doing'; msg = ok ? '✅ Chị Linh đã duyệt: ' + t.t + '. Đăng được rồi nhé!' : '✏️ Chị Linh nhờ sửa lại: ' + t.t; }
    if (ev.kind === 'late') { if (ok) { t.due = nextDay(t.due); t.s = 'doing'; } msg = ok ? '📅 Chị Linh đồng ý dời "' + t.t + '" sang ' + t.due + '.' : '⚠️ Chị Linh cần "' + t.t + '" đúng hạn ' + t.due + '. Cần gì cứ nhắn nhé.'; }
    if (ev.kind === 'help') msg = ok ? '💬 Chị Linh: "Để chị gọi bên KOL thương lượng, em cứ giữ lịch nhé."' : '💬 Chị Linh: "Em gửi chị 2 phương án khác để so sánh nhé."';
    bot(w, msg, ev.kind === 'review' && ok ? [['done:' + t.id, '✅ Đã đăng xong', 'full']] : null);
    var lbl = ev.kind === 'review' ? (ok ? 'Đã duyệt' : 'Cần sửa') : ev.kind === 'late' ? (ok ? 'Đồng ý dời' : 'Giữ hạn') : 'Đã trả lời';
    push({ who: 'Linh', act: ok || ev.kind === 'help' ? 'approve' : 'reject', label: lbl, kind: 'decide', task: t, note: lbl.toLowerCase() + ' việc của ' + w });
    render();
  }
  function nextDay(d) { var p = d.split('/'); return (+p[0] + 1) + '/' + p[1]; }

  /* ---------------- Mô phỏng thời gian ---------------- */
  var timer = null;
  function tick() {
    if (S.min >= 16 * 60 + 30) { stop(); return; }
    S.min++;
    while (S.step < SCRIPT.length && SCRIPT[S.step][0] <= S.min) run(SCRIPT[S.step++]);
    render();
  }
  function run(x) {
    if (x[1] === '*') { if (x[2] === 'remind') remindAll(S.min > 12 * 60); else push({ who: 'Bot', act: 'remind', note: '16:00 · Hết giờ làm. Bot ngừng nhắc việc.' }); return; }
    var t = taskOf(x[1], x[3]); if (!t || (t.s === 'done' && x[2] !== 'link')) return;
    act(x[1], x[2], x[3], x[4], true);
  }
  function play() { stop(); timer = setInterval(tick, +document.getElementById('speed').value); S.playing = true; btn(); }
  function stop() { clearInterval(timer); timer = null; if (S) S.playing = false; btn(); }
  function btn() { document.getElementById('play').textContent = S && S.playing ? '⏸ Tạm dừng' : '▶ Chạy tiếp'; }

  /* ---------------- Vẽ ---------------- */
  var lastTiles = {};
  function render() {
    document.getElementById('clock').textContent = hm(S.min);
    document.getElementById('off').classList.toggle('on', S.min < 7 * 60 || S.min >= 16 * 60);
    // người
    document.getElementById('who').innerHTML = MEMBERS.map(function (m) {
      return '<button data-who="' + m.n + '" class="' + (m.n === S.view ? 'on' : '') + '">' + av(m.n) + esc(m.n) + (S.unread[m.n] && m.n !== S.view ? ' <span class="unread">' + S.unread[m.n] + '</span>' : '') + '</button>';
    }).join('');
    document.getElementById('tgsub').textContent = 'đang chat với ' + S.view;
    // chat
    var chat = document.getElementById('chat'), atBottom = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 60;
    var html = S.chats[S.view].map(function (m) {
      if (m.day) return '<div class="day">' + m.day + '</div>';
      var body = esc(m.text).replace(/(https?:\/\/\S+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
      var kb = m.kb ? '<div class="kb">' + m.kb.map(function (b) {
        var id = b[0].split(':')[1], t = taskOf(S.view, id), dis = t && t.s === 'done' && b[0].indexOf('done') !== 0 && b[0].indexOf('link') !== 0;
        return '<button data-kb="' + b[0] + '" class="' + (b[2] || '') + '"' + (dis ? ' disabled' : '') + '>' + b[1] + '</button>';
      }).join('') + '</div>' : '';
      return '<div class="msg ' + (m.from === 'me' ? 'out' : 'in') + '">' + body + '<time>' + hm(m.at) + '</time></div>' + kb;
    }).join('');
    var len = S.chats[S.view].length;
    if (chat._h !== html) { chat.innerHTML = html; chat._h = html; if (atBottom || chat._v !== S.view || len > (chat._n || 0)) chat.scrollTop = chat.scrollHeight; chat._v = S.view; chat._n = len; }
    S.unread[S.view] = 0;
    // ô số
    var all = [].concat.apply([], MEMBERS.map(function (m) { return S.tasks[m.n]; }));
    var cnt = function (s) { return all.filter(function (t) { return t.s === s; }).length; };
    var updatedToday = MEMBERS.filter(function (m) { return S.last[m.n] != null; }).length;
    var tiles = [
      ['upd', updatedToday + '/' + MEMBERS.length, 'người đã cập nhật', 'var(--brand)'],
      ['done', cnt('done') + '/' + all.length, 'việc đã xong', 'var(--done)'],
      ['doing', cnt('doing'), 'đang làm', 'var(--doing)'],
      ['pend', S.pending.length, 'chờ chị Linh xử lý', 'var(--review)'],
      ['quiet', quiet().length, 'im lặng quá 2 giờ', '#c2410c']
    ];
    var tl = document.getElementById('tiles');
    tl.innerHTML = tiles.map(function (x) { var b = lastTiles[x[0]] != null && lastTiles[x[0]] !== String(x[1]); lastTiles[x[0]] = String(x[1]); return '<div class="tile' + (b ? ' bump' : '') + '"><i style="background:' + x[3] + '"></i><b>' + x[1] + '</b><span>' + x[2] + '</span></div>'; }).join('');
    // feed
    document.getElementById('feedn').textContent = S.feed.length;
    if (S.feed.length) document.getElementById('feed').innerHTML = S.feed.slice(0, 60).map(function (e) {
      var fresh = e.fresh; e.fresh = false;
      var what = e.task ? '<b>' + esc(e.task.t) + '</b>' : '';
      var line = e.who === 'Bot' ? esc(e.note) : e.who === 'Linh' ? 'Chị Linh: ' + esc(e.note) + ' — ' + what : esc(e.who) + ' ' + ({ doing: 'bắt đầu', done: 'hoàn thành', review: 'gửi duyệt', wait: 'xin dời hạn', help: 'cần hỗ trợ', link: 'gửi link bài' }[e.act] || '') + ': ' + what;
      return '<div class="ev' + (fresh ? ' new' : '') + '"><time>' + hm(e.at) + '</time>' + (e.who === 'Bot' ? '<span class="av" style="background:#8596ab">🤖</span>' : av(e.who)) +
        '<div><p><span class="chip st ' + e.act + '">' + (e.label || ST[e.act] || '') + '</span>' + line + '</p>' +
        ((e.task || e.note || e.link) && e.who !== 'Bot' ? '<small>' + (e.task ? '<span class="chip kh">' + esc(e.task.khoa) + '</span>hạn ' + esc(e.task.due) : '') + (e.note && e.who !== 'Linh' ? ' · “' + esc(e.note) + '”' : '') + '</small>' : '') +
        (e.link ? '<a href="' + esc(e.link) + '" target="_blank" rel="noopener">' + esc(e.link) + '</a>' : '') + '</div></div>';
    }).join('');
    // việc cần xử lý
    document.getElementById('actn').textContent = S.pending.length;
    document.getElementById('act').innerHTML = S.pending.length ? S.pending.map(function (e) {
      var k = e.kind, lab = k === 'review' ? ['Duyệt', 'Yêu cầu sửa'] : k === 'late' ? ['Đồng ý dời', 'Giữ hạn'] : ['Trả lời: chị lo', 'Nhờ gửi phương án'];
      return '<div class="todo-item ' + (k === 'late' ? 'late' : k === 'help' ? 'help' : '') + '"><p>' + av(e.who) + ' <b>' + esc(e.who) + '</b> · ' + hm(e.at) + '<br>' + (k === 'review' ? 'Gửi duyệt' : k === 'late' ? 'Xin dời hạn' : 'Cần hỗ trợ') + ': <b>' + esc(e.task.t) + '</b>' + (e.note ? '<br><span style="color:var(--ink-2)">“' + esc(e.note) + '”</span>' : '') + '</p>' +
        '<div class="btns"><button class="ok" data-res="' + e.id + '" data-ok="1">' + lab[0] + '</button><button class="no" data-res="' + e.id + '" data-ok="0">' + lab[1] + '</button></div></div>';
    }).join('') : '<div class="empty">Không có gì cần xử lý 👌</div>';
    // bảng người
    var q = quiet();
    document.getElementById('board').innerHTML = MEMBERS.map(function (m) {
      var ts = S.tasks[m.n], n = ts.length, c = function (s) { return ts.filter(function (t) { return t.s === s; }).length; };
      var cur = ts.filter(function (t) { return t.s === 'doing'; })[0] || ts.filter(function (t) { return t.s !== 'done'; })[0];
      var last = S.last[m.n], isQ = q.indexOf(m.n) >= 0;
      var bar = ['done', 'review', 'doing', 'wait'].map(function (s) { return '<i style="width:' + (c(s) / n * 100) + '%;background:var(--' + s + ')"></i>'; }).join('');
      return '<tr><td><div class="nm">' + av(m.n) + '<div>' + esc(m.n) + '<small>' + esc(m.role) + '</small></div></div></td>' +
        '<td class="cur">' + (cur ? '<span class="chip st ' + (cur.s === 'todo' ? 'remind' : cur.s) + '">' + (cur.s === 'todo' ? 'Chưa bắt đầu' : ST[cur.s]) + '</span>' + esc(cur.t) : '<span class="chip st done">Xong hết</span>') + '</td>' +
        '<td><div class="bar">' + bar + '</div><small style="color:var(--ink-3)">' + c('done') + '/' + n + ' xong</small></td>' +
        '<td class="ago' + (isQ ? ' quiet' : '') + '">' + (last == null ? (S.min >= 7 * 60 + 30 ? 'chưa cập nhật' : '—') : 'cập nhật ' + hm(last)) + (isQ ? ' ⚠' : '') + '</td></tr>';
    }).join('');
  }
  function quiet() {
    if (S.min < 9 * 60 || S.min >= 16 * 60) return [];
    return MEMBERS.filter(function (m) { var l = S.last[m.n]; var open = S.tasks[m.n].some(function (t) { return t.s === 'todo' || t.s === 'doing'; }) && !S.pending.some(function (e) { return e.who === m.n; }); return open && (l == null ? S.min - 7 * 60 - 30 : S.min - l) > 120; }).map(function (m) { return m.n; });
  }

  /* ---------------- Tương tác ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.who) { S.view = b.dataset.who; render(); }
    if (b.dataset.kb) { var p = b.dataset.kb.split(':'); act(S.view, p[0], p[1]); render(); }
    if (b.dataset.res) { resolve(+b.dataset.res, b.dataset.ok === '1'); }
    if (b.dataset.cmd) command(b.dataset.cmd);
  });
  function command(c) {
    var w = S.view; me(w, c);
    if (c === '/viec') sendList(w);
    if (c === '/xong' || c === '/tre') {
      var open = S.tasks[w].filter(function (t) { return t.s !== 'done'; });
      if (!open.length) bot(w, 'Không còn việc nào chưa xong.');
      else bot(w, c === '/xong' ? 'Việc nào xong rồi?' : 'Việc nào cần dời hạn?', open.map(function (t) { return [(c === '/xong' ? 'done:' : 'late:') + t.id, (c === '/xong' ? '✅ ' : '⏰ ') + t.t, 'full']; }));
    }
    if (c === '/hotro') { var t0 = S.tasks[w].filter(function (t) { return t.s !== 'done'; })[0]; if (t0) act(w, 'help', t0.id, 'Em cần chị hỗ trợ việc này'); else bot(w, 'Gõ câu hỏi, bot chuyển chị Linh.'); }
    render();
  }
  document.getElementById('form').addEventListener('submit', function (e) {
    e.preventDefault(); var inp = document.getElementById('inp'), v = inp.value.trim(); if (!v) return; inp.value = '';
    if (v[0] === '/') return command(v.split(' ')[0]);
    var w = S.view, url = /(https?:\/\/\S+)/.exec(v);
    if (url && S.waitLink && S.waitLink.who === w) { var id = S.waitLink.id; S.waitLink = null; act(w, 'link', id, url[1]); }
    else if (url) { var t = S.tasks[w].filter(function (x) { return x.s !== 'done'; })[0]; if (t) act(w, 'link', t.id, url[1]); }
    else { me(w, v); bot(w, 'Đã chuyển lời nhắn cho chị Linh.'); push({ who: w, act: 'help', kind: 'note', note: v }); S.pending = S.pending.filter(function (x) { return x.task; }); }
    render();
  });
  document.getElementById('assign').addEventListener('submit', function (e) {
    e.preventDefault(); var w = document.getElementById('aWho').value, t = document.getElementById('aTask').value.trim(), d = document.getElementById('aDue').value.trim() || '12/12';
    if (!t) return; var task = { id: 'x' + (++S.uid), t: t, khoa: 'Chung', due: d.replace(/^hạn:?\s*/i, ''), s: 'todo' };
    S.tasks[w].push(task);
    bot(w, '📌 Chị Linh giao việc mới:\n• ' + task.t + '\n  hạn ' + task.due, taskKb(task));
    push({ who: 'Linh', act: 'assign', kind: 'assign', task: task, note: 'Giao cho ' + w });
    document.getElementById('aTask').value = ''; render();
  });
  document.getElementById('aWho').innerHTML = MEMBERS.map(function (m) { return '<option>' + m.n + '</option>'; }).join('');
  document.getElementById('play').addEventListener('click', function () { S.playing ? stop() : play(); });
  document.getElementById('speed').addEventListener('change', function () { if (S.playing) play(); });
  document.getElementById('reset').addEventListener('click', function () { stop(); reset(); play(); });

  reset(); play();
})();
