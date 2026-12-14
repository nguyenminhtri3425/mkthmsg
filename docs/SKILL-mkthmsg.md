---
name: mkthmsg
description: Dựng bảng tổng quan tiến độ cho một team Marketing nhỏ (dữ liệu trên Google Sheet, giao việc và nhắc việc qua bot Telegram, web app Apps Script). Dùng khi cần làm lại hoặc mở rộng dashboard kiểu HMSG / HomieSkin, hoặc khi cần biết mỗi màn hình mượn mô hình của nền tảng nào và vì sao.
---

# mkthmsg · Dashboard tiến độ Phòng Marketing HMSG: các mô hình đã tham khảo

File này ghi lại **mỗi phần của dashboard HMSG mượn mô hình từ đâu**, đã đổi gì cho hợp team bệnh viện, và áp dụng ở file nào trong repo. Mục đích: lần sau làm dashboard cho team khác thì chép lại cách làm, không phải nghĩ lại từ đầu.

- **Nền trực tiếp:** repo `phong-mkt`, tức dashboard MKT HomieSkin, giao diện "MKTHOMIESKIN". HMSG chép cấu trúc, đổi dữ liệu: *Thương hiệu* thành *Khoa*, 4 người thành 8 người, tab `Tháng N` thành `Content MMYY`.
- **Các nền tảng còn lại** (Trello, Jira, Asana, ClickUp, Notion, Linear, Google Calendar, Looker Studio, Slack, Airtable) không được chép code hay giao diện. Dashboard chỉ học **cách tổ chức công việc** mà team đã quen trên các nền tảng đó, rồi làm lại bằng Google Sheet, Apps Script và Telegram cho miễn phí và chạy trong tài khoản Google của bệnh viện.

---

## 1. Bảng tổng hợp mô hình

| # | Phần trên dashboard / bot | Mô hình tham khảo | Nền tảng có mô hình này | HMSG áp dụng thế nào | File |
|---|---|---|---|---|---|
| 1 | Bố cục chung: thanh bên trái, chip lọc, thẻ KPI màu, biểu đồ ngày, vòng trạng thái | Dashboard HomieSkin | **MKTHOMIESKIN** (`phong-mkt`) | Giữ nguyên bố cục, đổi màu và nhãn theo Khoa | `src/app.js`, `src/styles.css` |
| 2 | **Không gian làm việc theo người** (Cả team / Linh / Trí / …) | Workspace, Space riêng mỗi người | Notion (Teamspace), ClickUp (Space), Asana (My Tasks) | Mỗi người có thẻ vai trò, "việc cần làm hôm nay", việc theo khoa, mẫu quy trình hay dùng | `src/app.js` (persona) |
| 3 | **4 thẻ KPI**: % hoàn thành, tổng việc, đang làm/chờ duyệt, trễ hạn, so với tháng trước | Scorecard + so sánh kỳ trước | Looker Studio, ClickUp Dashboard, Monday | Bấm thẻ là lọc toàn trang | `src/app.js` |
| 4 | **Tiến độ theo ngày**, chế độ *Tích lũy* | Biểu đồ cột xếp chồng theo trạng thái; **burn-up chart** | Jira (Sprint report), Linear (Cycle graph) | Mỗi cột là một ngày trong tháng, có vạch "Hôm nay"; bấm cột để lọc | `src/app.js` |
| 5 | **Vòng phân bổ trạng thái** | Donut chart trạng thái | ClickUp, Asana Reporting | Bấm từng màu để lọc checklist | `src/app.js` |
| 6 | **Bộ trạng thái**: Chưa làm · Đang làm · Chờ duyệt · Delay · Xong · Hủy | Workflow có bước duyệt | Jira (To do / In progress / In review / Done), ClickUp (custom status), Asana (Approval) | Thêm **Chờ duyệt**, vì việc người khác giao phải để người giao duyệt; thêm **Delay** cho việc phải lùi | `src/bot.js` (`ST`), `src/ops.js` |
| 7 | **Kanban** 6 cột, kéo thả | Bảng thẻ theo cột trạng thái | **Trello**, Jira Board, GitHub Projects | Kéo thả trên máy tính, ô chọn trạng thái trên điện thoại | `src/app.js` |
| 8 | **Checklist** có nhóm, lọc, tìm kiếm, xuất CSV | Danh sách việc kiểu List view | Asana (List), Todoist, ClickUp (List) | Nhóm theo người hoặc hạng mục; lọc "Chưa xong / Trễ hạn"; CSV mở được bằng Excel | `src/app.js` |
| 9 | **Lịch nội dung tháng**, sự kiện ★, kéo việc sang ngày khác | Content calendar | Google Calendar, Notion Calendar, Buffer/Hootsuite | Đọc lưới OVERALL CALENDAR; gắn nhãn "Ngoài lịch tổng" cho bài đăng không có trong kế hoạch | `src/parser.js`, `src/app.js` |
| 10 | **Chip lọc theo Khoa** (màu riêng từng khoa) | Tag / Label có màu | Notion (Select), Trello (Label), Linear (Label) | 11 khoa + "Chung"; tự nhận khoa từ từ khóa trong tên việc | `src/ops.js` (`detectBrand`) |
| 11 | **Mẫu quy trình** (Bài ca bệnh, Video khoa, Lớp tiền sản, Hội nghị…) | Template tự sinh các bước | Asana (Project template), ClickUp (Task template), Notion (Template) | Bấm một nút là sinh đủ các bước của quy trình cho người đó | `src/app.js` (`WORKFLOWS`) |
| 12 | **Lịch sử đổi trạng thái**, ghi chú, người duyệt | Activity log trên từng thẻ | Jira (History), Linear (Activity), Trello (Activity) | Lưu `hist` và `cm` trong mỗi việc; mục "Hoạt động gần đây" ở Tổng quan | `src/ops.js` |
| 13 | **Hoàn tác nhiều bước** (Ctrl/⌘+Z) | Undo sau thao tác | Gmail (Undo send), Linear, Notion | Giữ ngăn xếp thao tác trên trình duyệt | `src/app.js` |
| 14 | **Chống ghi đè khi nhiều người sửa** | Optimistic concurrency (số phiên bản `rev`) | Google Docs, Linear, Airtable | Mỗi việc có `rev`; ai lưu sau trên bản cũ sẽ được báo xung đột, không mất dữ liệu | `src/ops.js` (`applyOps`), `apps-script/Code.gs` |
| 15 | **Tự cập nhật** (45 giây, khi quay lại tab, đồng bộ mỗi giờ) | Live update | Trello, Google Sheets | Hỏi phiên bản mỗi 45 giây thay vì mở kết nối thường trực | `src/app.js`, `apps-script/Code.gs` |
| 16 | **Google Sheet làm cơ sở dữ liệu**, tab ẩn lưu trạng thái | Bảng tính làm database | Airtable, Google Sheets + AppSheet | Tab team điền **chỉ đọc**; trạng thái dashboard ở tab ẩn `_dashboard_state`; việc từ bot ở tab `Việc` | `apps-script/Code.gs` |
| 17 | **Giao việc bằng lệnh chat** `/giao Tên việc hạn 15/12` | Slash command tạo task | Slack (`/remind`, Asana for Slack), Jira for Slack | Ai trong team cũng giao được; nhận tên không dấu, nhiều người, hạn kiểu "mai", "t6", "15/12" | `src/bot.js` (`parseAssign`), `apps-script/Bot.gs` |
| 18 | **Nút trên tin nhắn** (Đang làm / Gửi duyệt / Xong / Delay / Duyệt / Trả lại / Hủy) | Interactive message | Slack (Block Kit buttons), Asana và Jira trong Slack | Nút đổi theo vai trò: người làm hay người giao; người làm không tự bấm Xong việc người khác giao | `src/bot.js` (`buttons`, `canSet`) |
| 19 | **Nhắc việc buổi sáng** cho từng người | Daily digest / My Tasks email | Asana (Daily summary), Todoist (Daily digest), ClickUp (Reminder) | 7h, T2–T7: trễ hạn, hạn hôm nay, hạn mai, việc 2 ngày chưa cập nhật, rồi các việc đang mở còn lại | `src/bot.js` (`morning`) |
| 20 | **Nhắc chiều** việc hạn hôm nay chưa xong | Due-today reminder | Todoist, Google Tasks | 14h, chỉ gửi người còn việc hạn hôm nay | `src/bot.js` (`afternoon`) |
| 21 | **Tóm tắt cả team mỗi sáng** cho trưởng phòng | Standup / team digest | Geekbot, Range, Slack standup bot | Trễ hạn, hạn hôm nay, hạn mai, chờ duyệt, delay, số việc mở từng người; tắt bằng `TG_TOMTAT=khong` | `src/bot.js` (`team`) |
| 22 | **Tổng kết tuần** chiều thứ Sáu | Weekly status update | Asana (Status update), Monday (Weekly report) | Mỗi người: xong bao nhiêu, đang mở, trễ | `src/bot.js` (`weekly`) |
| 23 | **Tham gia bằng link có mã** rồi chọn tên | Invite link | Slack/Telegram invite link, Notion share link | Chỉ chat riêng; tên đã có người chọn thì ẩn; `doiLinkThamGia` để đổi mã | `apps-script/Bot.gs` |
| 24 | **Việc giao miệng thêm tay** vào Sheet, bot tự nhận | Nhập việc từ form hoặc bảng | Airtable Form, Asana Forms | Dòng không có ID ở tab `Việc` được bot điền ID, nguồn "Tay" và báo cho người làm | `apps-script/Bot.gs` (`takeManualRows_`) |

---

## 2. Những gì cố ý **không** mượn

| Không làm | Có ở | Lý do |
|---|---|---|
| Màn hình theo dõi Telegram riêng cho trưởng phòng | ClickUp Inbox, Asana Inbox | Chủ dự án bỏ: tin tóm tắt buổi sáng (mục 21) đã đủ |
| Webhook thời gian thực | Slack app, Trello Power-Up | Web app chạy dưới quyền "Người dùng truy cập" nên không nhận webhook; dùng getUpdates mỗi phút, đủ nhanh cho team 8 người |
| Gantt chart | Monday, ClickUp, MS Project | Tab `Workplan` của team đã có dạng Gantt; dashboard chỉ đọc |
| Tính điểm, story point, sprint | Jira, Linear | Team Marketing làm theo tháng và theo hạn, không chạy sprint |
| Đọc các tab team điền (Content / Design Order / Workplan) | | Từ 10/12/2026 dashboard **chỉ tính việc từ Telegram** (tab `Việc`); bật lại bằng `NGUON=tat-ca` |

---

## 3. Luật khi dựng lại cho team khác

1. **Không sửa tab do nhân viên điền.** Chỉ đọc; mọi phần bổ sung ghi vào tab riêng.
2. **Nguồn không khớp thì hỏi lại chủ dự án**, không tự đoán. Ví dụ: hạn trên Tele khác hạn trên Sheet thì tin Tele và hỏi lại.
3. **Không đưa bí mật vào repo:** token Telegram, ID Sheet/Drive thật, email, tên bệnh nhân, ngân sách. Bí mật để trong Script Properties; demo dùng dữ liệu giả.
4. **Múi giờ file Sheet phải trùng múi giờ Apps Script** (Asia/Ho_Chi_Minh), nếu không ô ngày sẽ hiện lệch 1 ngày.
5. **Trước khi đẩy code:** `npm run build && npm test`.
6. Ghi mọi quyết định vào `GHI-NHO.md`.

## 4. Thứ tự dựng nhanh

1. Chép `phong-mkt`, đổi thành viên và vai trò (`KNOWN_PEOPLE`, `ROLES` trong `src/app.js`), nhóm Khoa / Thương hiệu và màu (`BRANDS` trong `src/ops.js`).
2. Viết parser cho đúng mẫu tab của team (`src/parser.js`) kèm test dữ liệu giả.
3. Gắn Apps Script, triển khai Web App (mục 1–6 trong `HUONG-DAN-CAI-DAT.md`).
4. Dán `TG_TOKEN`, chạy `caiDatBot`, gửi link tham gia trong nhóm nội bộ (mục 7).
5. Bật `batDongBoTuDong` để dashboard tự cập nhật mỗi giờ.
