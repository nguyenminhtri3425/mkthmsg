// Sinh dữ liệu DEMO (giả lập, không phải dữ liệu thật của công ty) cho bản GitHub Pages.
// Chạy: node scripts/make-demo.mjs
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEMO_PHOTO = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2090%20160%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23f3c6d3%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%237b3fa0%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%2290%22%20height%3D%22160%22%20fill%3D%22url%28%23g%29%22%2F%3E%3Ccircle%20cx%3D%2270%22%20cy%3D%2228%22%20r%3D%2216%22%20fill%3D%22%23f6d38b%22%20opacity%3D%22.55%22%2F%3E%3Ccircle%20cx%3D%2245%22%20cy%3D%2264%22%20r%3D%2217%22%20fill%3D%22%233a1830%22%2F%3E%3Cpath%20d%3D%22M14%20160c0-34%2014-56%2031-56s31%2022%2031%2056z%22%20fill%3D%22%233a1830%22%2F%3E%3C%2Fsvg%3E';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let seed = 20261209;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];

// Nội dung giả lập (không phải lịch thật của bệnh viện, không có tên bác sĩ / bệnh nhân thật).
const PEOPLE = {
  'Linh': {
    'Kế hoạch': ['Duyệt Content Calendar tháng', 'Rà ngân sách Marketing quý', 'Họp giao ban phòng MKT hằng tuần', 'Duyệt IMC plan quý tới'],
    'Sự kiện': ['Kế hoạch tiệc tất niên (YEP)']
  },
  'Trí': {
    'Bài viết': ['Bài ca bệnh Tim mạch: can thiệp mạch vành (demo)', 'Bài Nội thần kinh: dấu hiệu đột quỵ BE-FAST', 'Bài Tim mạch: tăng huyết áp mùa lạnh', 'Bài Nội thần kinh: cải thiện giấc ngủ'],
    'Video': ['Video Bác sĩ ơi – Tim mạch tập 3', 'Video short Đột quỵ: giờ vàng cấp cứu'],
    'Digital': ['Báo cáo số liệu Digital tháng', 'Chạy Ads gói tầm soát Tim mạch', 'Gửi Zalo ZNS nhắc tái khám', 'Digital plan quý tới', 'Theo dõi kênh YouTube & TikTok']
  },
  'Tiên': {
    'Bài viết': ['Bài ca bệnh CTCH: thay khớp háng (demo)', 'Bài Ngoại tổng hợp: phẫu thuật nội soi', 'Bài CTCH: thoái hóa khớp gối'],
    'Video': ['Video Gặp bác sĩ – Chấn thương chỉnh hình', 'Video short Ngoại tổng hợp: phòng mổ OT7'],
    'Booking KOL': ['Booking KOL quay trải nghiệm khám CTCH', 'Booking KOL review gói khám tổng quát']
  },
  'Hương': {
    'Sự kiện': ['Lớp tiền sản tháng', 'Livestream Lớp tiền sản', 'Tổng kết Lớp tiền sản'],
    'Bài viết': ['Bài Sản: ưu đãi gói sinh', 'Bài Sản: xét nghiệm NIPT', 'Thông báo Lớp tiền sản tháng'],
    'Video': ['Video Bác sĩ ơi – Sản tập 5'],
    'Booking KOL': ['Booking KOL mẹ bầu quay khoa Sản']
  },
  'Lợi': {
    'Sự kiện': ['Hội nghị Đột quỵ – thuê nhà hàng', 'Hội nghị khoa học toàn viện 2027 – kế hoạch', 'In ấn phẩm hội nghị'],
    'Bài viết': ['Bài Tiêu hóa: tầm soát ung thư dạ dày', 'Bài Tiêu hóa: nội soi không đau', 'Ads gói nội soi Tiêu hóa'],
    'Video': ['Video giới thiệu đơn vị Nội soi']
  },
  'Ngọc': {
    'Bài viết': ['Bài Cấp cứu: sơ cứu đột quỵ tại nhà', 'Bài Cấp cứu: giải mã các code cấp cứu', 'Bài Cấp cứu: say nắng'],
    'Video': ['Video Bác sĩ vui vẻ – Cấp cứu'],
    'PR': ['PR báo chí: Hội nghị Đột quỵ', 'Đưa tin HTV về khoa Cấp cứu']
  },
  'Diệu': {
    'Thiết kế': ['Thiết kế backdrop Hội nghị Đột quỵ', 'Thiết kế post Lớp tiền sản', 'Thiết kế leaflet gói Tiêu hóa', 'Thiết kế standee Cấp cứu', 'POSM khu khám Tim mạch'],
    'Chụp hình': ['Chụp hình Lớp tiền sản', 'Chụp hình ca mổ CTCH (đã xin phép)'],
    'Màn hình BV': ['Gắn màn hình sảnh chính – ưu đãi tháng', 'Cập nhật màn hình khu khám Sản', 'Cập nhật màn hình thang máy']
  },
  'Bảo': {
    'Video': ['Dựng video Bác sĩ ơi – Tim mạch', 'Dựng video short Đột quỵ', 'Dựng video Lớp tiền sản', 'Dựng video Gặp bác sĩ CTCH', 'Dựng clip KOL review khoa Sản'],
    'Agency': ['Agency: TVC giới thiệu bệnh viện', 'Agency: phim Hội nghị khoa học']
  }
};

function monthTasks(key, n, opts) {
  const [y, m] = key.split('-').map(Number);
  const dim = new Date(y, m, 0).getDate();
  const out = [];
  let i = 0;
  for (const [p, cats] of Object.entries(PEOPLE)) {
    for (const [c, list] of Object.entries(cats)) {
      for (const t of list) {
        if (rnd() > n) continue;
        const start = 1 + Math.floor(rnd() * (dim - 3));
        const len = rnd() < 0.6 ? 1 : 2 + Math.floor(rnd() * 3);
        const d = [];
        for (let k = 0; k < len; k++) if (start + k * (1 + Math.floor(rnd() * 2)) <= dim) d.push(start + k * (1 + Math.floor(rnd() * 2)));
        const s = opts.status(d[d.length - 1], dim);

        const task = { id: `${key}-d${i++}`, p, c, t, q: rnd() < 0.3 ? 1 + Math.floor(rnd() * 5) : null, d: [...new Set(d)], s, link: null, rec: /hằng|tuần|Quản trị|Trực/.test(t), src: 'Dữ liệu demo', inf: false };
        if (rnd() < 0.15) task.pr = 'high';
        if (s === 'done') task.dn = `${key}-${String(Math.min(dim, d[d.length - 1])).padStart(2, '0')}`;
        if (opts.working && s !== 'todo') task.hist = [{ at: `${key}-${String(Math.min(key === '2026-12' ? 8 : dim, d[0])).padStart(2, '0')}T0${1 + Math.floor(rnd() * 8)}:${10 + Math.floor(rnd() * 49)}:00.000Z`, f: 'todo', to: s, by: p }];
        out.push(task);
      }
    }
  }
  return out;
}

const past = (last, dim) => (rnd() < 0.78 ? 'done' : pick(['doing', 'wait', 'cancel', 'todo']));
const dec = (last) => (last < 9 ? (rnd() < 0.75 ? 'done' : pick(['doing', 'review', 'wait'])) : last < 14 ? pick(['doing', 'doing', 'review', 'todo', 'done']) : rnd() < 0.85 ? 'todo' : 'doing');

const demo = {
  meta: { source: 'Demo', note: 'Dữ liệu giả lập để xem thử giao diện. Không phải dữ liệu thật của bệnh viện.' },
  state: { v: 3, ver: 1, kpi: {}, months: {
    '2026-09': monthTasks('2026-09', 0.6, { status: past }), '2026-10': monthTasks('2026-10', 0.65, { status: past }),
    '2026-11': monthTasks('2026-11', 0.75, { status: past, working: true }), '2026-12': monthTasks('2026-12', 0.85, { status: dec, working: true }) } },
  ref: { months: {} },
  extra: {
    kpiYear: [{ sheet: 'KPI Năm', blocks: [
      { person: 'Trí', rows: [['Bài Tim mạch + NTK', 40, 46, 60], ['Video khoa', 8, 11, 16], ['Chiến dịch Ads', 10, 14, 18], ['Chiến dịch ZNS', 4, 7, 12]].map(kr) },
      { person: 'Tiên', rows: [['Bài CTCH + NTH', 35, 38, 50], ['Video khoa', 6, 9, 12], ['Booking KOL', 2, 5, 8]].map(kr) },
      { person: 'Hương', rows: [['Lớp tiền sản', 12, 11, 12], ['Bài Sản', 50, 58, 70], ['Booking KOL', 0, 2, 4]].map(kr) },
      { person: 'Lợi', rows: [['Hội nghị lớn', 2, 2, 2], ['Bài Tiêu hóa', 30, 34, 45]].map(kr) },
      { person: 'Ngọc', rows: [['Bài Cấp cứu', 28, 30, 40], ['PR / báo chí', 10, 15, 20]].map(kr) },
      { person: 'Diệu', rows: [['Thiết kế', 160, 190, 240], ['Màn hình BV cập nhật', 30, 36, 48]].map(kr) },
      { person: 'Bảo', rows: [['Video tự dựng', 70, 85, 110], ['Dự án agency', 2, 3, 4]].map(kr) }
    ].map((b) => ({ ...b, total: b.rows.reduce((a, x) => ({ label: 'Total', prev: a.prev + x.prev, cur: a.cur + x.cur, kpi: a.kpi + x.kpi, cost: 0 }), { prev: 0, cur: 0, kpi: 0 }) })) }],
    commission: [], orders: [], orderTotals: [], prices: [],
    config: {
      // Ảnh thật của team chỉ để trên Sheet/Drive; demo dùng hình minh họa tự vẽ.
      people: ['Linh', 'Trí', 'Tiên', 'Hương', 'Lợi', 'Ngọc', 'Diệu', 'Bảo'].map((name, i) => ({ name, active: true, labels: {}, outputs: [], wf: [], photo: i === 1 ? { url: DEMO_PHOTO } : null })),
      brands: [], workflows: [],
      kpi: [
        { m: '2026-12', p: 'Trí', type: '', brand: '', target: 14 },
        { m: '2026-12', p: 'Tiên', type: '', brand: '', target: 8 },
        { m: '2026-12', p: 'Hương', type: '', brand: '', target: 10 },
        { m: '2026-12', p: 'Diệu', type: 'Thiết kế', brand: '', target: 20 },
        { m: '2026-12', p: 'Bảo', type: 'Video', brand: '', target: 10 }
      ]
    }
  }
};
function kr(a) { return { label: a[0], prev: a[1], cur: a[2], kpi: a[3], grp: a[4] || '', cost: null, eff: '' }; }
// Dự án mẫu nhiều tháng: Hội nghị Đột quỵ (Lợi chủ trì, Trí/Diệu/Ngọc/Bảo phối hợp).
const PRJ = 'Hội nghị Đột quỵ 2026';
const prj = (key, i, p, t, s, d, extra = {}) => ({ id: `${key}-prj${i}`, p, c: 'Sự kiện', t, q: null, d, s, link: null, rec: false, src: 'Dữ liệu demo', inf: false, b: 'ntk', prj: PRJ, pr: 'high', cm: [], hist: [], rev: 0,
  ...(s === 'done' ? { dn: `${key}-${String(d[d.length - 1]).padStart(2, '0')}` } : {}), ...extra });
demo.state.months['2026-11'].push(
  prj('2026-11', 1, 'Lợi', 'Chốt nhà hàng tổ chức Hội nghị Đột quỵ', 'done', [5, 6]),
  prj('2026-11', 2, 'Linh', 'Duyệt ngân sách Hội nghị Đột quỵ', 'done', [7]),
  prj('2026-11', 3, 'Trí', 'Lên nội dung chuyên môn cùng khoa NTK', 'done', [12, 14])
);
demo.state.months['2026-12'].push(
  prj('2026-12', 1, 'Diệu', 'Thiết kế backdrop + thư mời Hội nghị Đột quỵ', 'wait', [], { wo: 'Lợi', wn: 'Gửi danh sách diễn giả' }),
  prj('2026-12', 2, 'Ngọc', 'Mời báo chí đưa tin Hội nghị Đột quỵ', 'todo', [15]),
  prj('2026-12', 3, 'Bảo', 'Quay & dựng phim tổng kết Hội nghị Đột quỵ', 'todo', [19, 20]),
  prj('2026-12', 4, 'Lợi', 'Tổ chức Hội nghị Đột quỵ tại nhà hàng', 'todo', [19])
);
demo.state.months['2026-12'].push({ id: '2026-12-daily1', p: 'Trí', c: 'Digital', t: 'Trực page & tin nhắn Zalo OA', q: null, d: [], s: 'doing', link: null, rec: true, src: 'Dữ liệu demo', inf: false, b: 'chung', pr: 'med', cm: [], hist: [], rev: 0 });
writeFileSync(join(root, 'data', 'demo.json'), JSON.stringify(demo));
console.log('demo.json:', Object.entries(demo.state.months).map(([k, v]) => `${k}=${v.length}`).join(', '));
