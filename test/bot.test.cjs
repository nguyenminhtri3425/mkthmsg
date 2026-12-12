// Test logic bot Telegram nhắc việc (dữ liệu giả). Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../src/bot.js');

const PEOPLE = [{ name: 'Linh' }, { name: 'Tiên' }, { name: 'Diệu' }, { name: 'Lợi', alias: ['chị Lợi'] }];
const TODAY = '2026-12-10'; // thứ Năm

test('hạn: dd/mm, năm, hôm nay, mai, thứ', () => {
  assert.equal(B.parseDue('15/12', TODAY), '2026-12-15');
  assert.equal(B.parseDue('5/1', TODAY), '2027-01-05');
  assert.equal(B.parseDue('3/12/2026', TODAY), '2026-12-03');
  assert.equal(B.parseDue('hôm nay', TODAY), TODAY);
  assert.equal(B.parseDue('mai', TODAY), '2026-12-11');
  assert.equal(B.parseDue('t6', TODAY), '2026-12-11');
  assert.equal(B.parseDue('thứ 5', TODAY), '2026-12-17');
  assert.equal(B.parseDue('cn', TODAY), '2026-12-13');
  assert.equal(B.parseDue('abc', TODAY), null);
  assert.equal(B.parseDue('32/12', TODAY), null);
});

test('lệnh /giao: tên không dấu, nhiều người, kiểu gạch đứng', () => {
  assert.deepEqual(B.parseAssign('/giao Tien viết bài TMH hạn 15/12', PEOPLE, TODAY), { who: ['Tiên'], title: 'viết bài TMH', due: '2026-12-15' });
  assert.deepEqual(B.parseAssign('/giao Tiên, Diệu thiết kế banner CLB hạn mai', PEOPLE, TODAY), { who: ['Tiên', 'Diệu'], title: 'thiết kế banner CLB', due: '2026-12-11' });
  assert.deepEqual(B.parseAssign('/giao Diệu | chụp hình hội nghị | 12/12', PEOPLE, TODAY), { who: ['Diệu'], title: 'chụp hình hội nghị', due: '2026-12-12' });
  assert.deepEqual(B.parseAssign('/giao@hmsg_bot Diệu in standee', PEOPLE, TODAY), { who: ['Diệu'], title: 'in standee', due: null });
  assert.match(B.parseAssign('/giao Nam viết bài', PEOPLE, TODAY).err, /Chưa có tên/);
  assert.match(B.parseAssign('/giao Nam | viết bài', PEOPLE, TODAY).err, /Không thấy "Nam"/);
  assert.match(B.parseAssign('/giao Tiên viết bài hạn xyz', PEOPLE, TODAY).err, /Không hiểu hạn/);
  assert.match(B.parseAssign('/giao', PEOPLE, TODAY).err, /Cách giao việc/);
});

test('dòng tab Việc → task dashboard', () => {
  const row = ['12', 'Viết bài tai mũi họng', 'Tiên', 'Linh', '', '2026-12-15', 'Đang làm', '', 'ưu tiên', 'Tele', '2026-12-08 08:10', '2026-12-09 09:00'];
  const it = B.rowToItem(row, 5);
  assert.equal(it.s, 'doing'); assert.equal(it.due, '2026-12-15');
  const { m, task } = B.itemToTask(it, TODAY);
  assert.equal(m, '2026-12');
  assert.equal(task.id, 'viec-12'); assert.equal(task.p, 'Tiên'); assert.equal(task.by, 'Linh');
  assert.deepEqual(task.d, [15]); assert.equal(task.due, 15); assert.equal(task.src, 'Tab Việc · dòng 5');
  assert.equal(B.rowToItem(['', '', 'Tiên'], 6), null);
  // dòng thêm tay, chưa có ID, hạn kiểu dd/mm
  const hand = B.rowToItem(['', 'In standee', 'Diệu', 'Hương', '', '20/12', '', '', '', '', '2026-12-10', ''], 7);
  assert.equal(hand.due, '2026-12-20'); assert.equal(hand.s, 'todo'); assert.equal(hand.src, 'Tay');
  assert.equal(B.itemToTask(hand, TODAY).task.id, 'viec-r7');
});

test('nhắc buổi sáng: trễ, hôm nay, mai, lâu chưa cập nhật, chờ duyệt', () => {
  const it = (id, doer, by, due, s, updated) => ({ id, title: 'Việc ' + id, doer, by, due, s, updated, created: '2026-12-01' });
  const items = [
    it('1', 'Tiên', 'Linh', '2026-12-08', 'doing', '2026-12-09'),
    it('2', 'Tiên', 'Tiên', '2026-12-10', 'todo', '2026-12-10'),
    it('3', 'Diệu', 'Tiên', '2026-12-11', 'doing', '2026-12-10'),
    it('4', 'Diệu', 'Diệu', null, 'doing', '2026-12-07'),
    it('5', 'Lợi', 'Linh', '2026-12-20', 'review', '2026-12-09'),
    it('6', 'Lợi', 'Lợi', '2026-12-01', 'done', '2026-12-01')
  ];
  const out = B.morning(items, TODAY);
  const get = (to, kind) => out.find((o) => o.to === to && o.kind === kind);
  assert.deepEqual(get('Tiên', 'sang').ids, ['1', '2']);
  assert.match(get('Tiên', 'sang').text, /Trễ hạn:\n• #1/);
  assert.deepEqual(get('Diệu', 'sang').ids, ['3', '4']);
  assert.deepEqual(get('Linh', 'giao').ids, ['5', '1']);
  assert.equal(get('Lợi', 'sang'), undefined); // việc xong không nhắc, việc chờ duyệt nhắc người giao
  // không có việc gấp vẫn nhận tin sáng, kèm danh sách việc đang mở
  const calm = B.morning([it('7', 'Bảo', 'Bảo', '2026-12-25', 'doing', '2026-12-10'), it('8', 'Bảo', 'Bảo', null, 'todo', '2026-12-10')], TODAY);
  assert.equal(calm.length, 1);
  assert.match(calm[0].text, /không có việc trễ hay tới hạn[\s\S]*Việc đang mở:\n• #7 Việc 7 \(hạn 25\/12\)\n• #8 Việc 8/);
  assert.match(get('Tiên', 'sang').text, /Trễ hạn:\n• #1[\s\S]*Hạn hôm nay:\n• #2/);
  const pm = B.afternoon(items, TODAY);
  assert.deepEqual(pm.map((o) => o.to), ['Tiên']);
  assert.match(B.weekly(items, TODAY, ['Tiên', 'Diệu', 'Lợi']), /Tiên: xong 0 · đang mở 2 · 🔴 trễ 1/);
  const team = B.team(items, TODAY, ['Tiên', 'Diệu', 'Lợi', 'Bảo']);
  assert.match(team, /Trễ hạn \(1\):\n• #1 Việc 1 \(hạn 08\/12\) — Tiên\n/);
  assert.match(team, /Hạn hôm nay \(1\):\n• #2 .* — Tiên/);
  assert.match(team, /Hạn ngày mai \(1\):\n• #3 .* — Diệu/);
  assert.match(team, /Chờ duyệt \(1\):\n• #5 .* — Lợi/);
  assert.match(team, /Đang mở 5 việc: Tiên 2 · Diệu 2 · Lợi 1/);
  assert.doesNotMatch(team, /Bảo/);
  assert.match(B.team([], TODAY, ['Tiên']), /chưa có việc nào đang mở/);
});

test('nút và quyền đổi trạng thái', () => {
  const it = { id: '9', doer: 'Diệu', by: 'Hương', s: 'doing' };
  const flat = (rows) => rows.flat().map((b) => b.data);
  assert.deepEqual(flat(B.buttons(it, 'doer')), ['s:9:doing', 's:9:review', 's:9:wait']);
  assert.deepEqual(flat(B.buttons({ ...it, s: 'review' }, 'by')), ['s:9:done', 's:9:doing']);
  assert.deepEqual(flat(B.buttons({ ...it, by: 'Diệu' }, 'doer')), ['s:9:doing', 's:9:done', 's:9:wait']);
  assert.deepEqual(B.buttons({ ...it, s: 'done' }, 'doer'), []);
  assert.equal(B.canSet(it, 'Diệu', 'review', 'Linh'), true);
  assert.equal(B.canSet(it, 'Diệu', 'done', 'Linh'), false);
  assert.equal(B.canSet(it, 'Hương', 'done', 'Linh'), true);
  assert.equal(B.canSet(it, 'Linh', 'cancel', 'Linh'), true);
  assert.equal(B.canSet(it, 'Tiên', 'doing', 'Linh'), false);
  assert.ok(B.buttons(it, 'by').flat().every((b) => Buffer.byteLength(b.data) <= 64));
});
