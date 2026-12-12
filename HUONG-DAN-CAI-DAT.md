# Hướng dẫn cài đặt dashboard (Google Sheet + Apps Script)

Làm một lần, khoảng 10 phút. Không cần cài gì trên máy.

## 1. Chuẩn bị Google Sheet

Dùng file Google Sheet dữ liệu của phòng (bản chuyển từ file Excel "MKT Detailed Activities"). File phải có:

- Các tab lịch tháng: `Content 0126` … `Content 1226` (team tự điền, dashboard **chỉ đọc**).
- Tab `Design Order` và `Workplan ` (chỉ đọc).
- Các tab cấu hình (đã tạo sẵn, sửa được): `CẤU HÌNH - Thành viên`, `CẤU HÌNH - Khoa`, `CẤU HÌNH - Quy trình`, `CẤU HÌNH - KPI tháng`, và tab `HƯỚNG DẪN DASHBOARD`.

Chia sẻ file cho cả team với quyền **Người chỉnh sửa**. Dashboard chạy dưới tài khoản của người đang mở, nên ai không có quyền sửa file thì không mở được dashboard.

## 2. Dán code vào Apps Script

1. Mở Google Sheet → **Tiện ích mở rộng → Apps Script**.
2. Xóa nội dung file `Code.gs` mặc định.
3. Tạo đủ các file, chép nội dung từ thư mục `apps-script/` của repo:

   | Tên file trong Apps Script | Chép từ |
   |---|---|
   | `Code.gs` | `apps-script/Code.gs` |
   | `Parser.gs` | `apps-script/Parser.gs` |
   | `Ops.gs` | `apps-script/Ops.gs` |
   | `Index.html` (chọn **+ → HTML**, gõ `Index`) | `apps-script/Index.html` |
   | `BotCore.gs` (bot Telegram) | `apps-script/BotCore.gs` |
   | `Bot.gs` (bot Telegram) | `apps-script/Bot.gs` |

4. Bật hiển thị file manifest: **Cài đặt dự án (bánh răng) → tick "Hiển thị tệp kê khai appsscript.json"**. Mở `appsscript.json` và chép nội dung từ `apps-script/appsscript.json` (múi giờ Việt Nam, quyền đọc/ghi Sheet).
5. Bấm **Lưu**.

`Parser.gs`, `Ops.gs`, `BotCore.gs`, `Index.html` được sinh tự động khi chạy `npm run build`. Sửa code thì sửa trong `src/`, build lại, rồi chép lại 3 file này.

## 3. Chạy thử

1. Trong Apps Script, chọn hàm `debugParseAll` ở thanh trên → **Chạy**.
2. Lần đầu Google hỏi quyền: chọn tài khoản → **Nâng cao → Đi tới … (không an toàn)** → **Cho phép**. (Script của chính mình nên Google cảnh báo như vậy.)
3. Xem **Nhật ký thực thi**: mỗi tháng hiện một dòng kiểu `2026-12: 28 việc, 0 dòng DETAIL, 15 sự kiện`, cuối cùng là `Design Order + Workplan: … việc`.

## 4. Triển khai Web App

1. **Triển khai → Tùy chọn triển khai mới → Loại: Ứng dụng web**.
2. **Thực thi với tư cách:** *Người dùng truy cập ứng dụng web*.
3. **Người có quyền truy cập:** *Bất kỳ ai có Tài khoản Google*.
4. Bấm **Triển khai**, chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/…/exec`). Gửi URL này cho team qua nhóm chat nội bộ; không đưa vào repo.

Lần đầu mở URL, dashboard đọc toàn bộ tab Content + Design Order + Workplan và tạo tab ẩn `_dashboard_state` để lưu trạng thái tick trên dashboard. Các tab team điền không bị sửa.

Sửa code xong: **Triển khai → Quản lý các bản triển khai → Chỉnh sửa (bút chì) → Phiên bản: Mới → Triển khai**. URL giữ nguyên.

## 5. Thuộc tính tập lệnh (tùy chọn)

**Cài đặt dự án → Thuộc tính tập lệnh**:

| Tên | Khi nào cần |
|---|---|
| `YEAR` | Năm khi ô ngày không ghi năm. Mặc định 2026. |
| `WORKING_MONTHS` | Chỉ muốn đọc vài tháng, ví dụ `2026-11,2026-12`. Để trống = đọc tất cả. |
| `NGUON` | Để trống = dashboard **chỉ tính việc ở tab `Việc`** (giao qua Telegram + thêm tay). Ghi `tat-ca` để đọc thêm Content / Design Order / Workplan. |
| `API_TOKEN` | Chỉ khi mở dashboard từ trang ngoài (GitHub Pages) thay vì URL Web App. |
| `TG_TOKEN` | Bot Telegram nhắc việc (mục 7). Dán token **vào đây**, không dán vào chat hay code. |
| `TG_BOSS`, `TG_DAYS`, `TG_HOURS`, `TG_STALE`, `TG_TOMTAT` | Tùy chỉnh bot (mục 7). |

## 5b. Tự cập nhật (không cần bấm làm mới)

- Dashboard đang mở tự kiểm tra thay đổi mỗi 45 giây, và kiểm tra ngay khi quay lại tab. Việc giao / bấm nút trên Telegram hiện lên trong vòng 45 giây.
- **Tự đồng bộ từ Sheet mỗi giờ**: trong Apps Script chọn hàm `batDongBoTuDong` → **Chạy** (một lần). Từ đó việc ghi tay ở tab `Việc` (và Content / Design Order / Workplan nếu `NGUON` = `tat-ca`) tự lên dashboard mỗi giờ, 7:00–16:00, T2–T7 (dùng chung `TG_HOURS`, `TG_DAYS`). Tắt: chạy `tatDongBoTuDong`.

## 6. Khi có tháng mới

Team tạo tab `Content MMYY` mới như mọi tháng. Trên dashboard bấm **Đồng bộ từ Sheet**: tháng mới tự xuất hiện. Không cần sửa code.

## 7. Bot Telegram nhắc việc

Bot dùng để **giao việc và nhắc việc**. Mọi việc giao qua bot nằm ở tab `Việc` trên Sheet và hiện trên dashboard.

### Cài một lần (Trí làm, khoảng 10 phút)

1. **Tạo bot**: trên Telegram nhắn `@BotFather` → gõ `/newbot` → đặt tên (vd "HMSG MKT nhắc việc") và username (phải kết thúc bằng `bot`). BotFather gửi lại token dạng `123456789:AAH…`.
2. **Dán token**: Apps Script → bánh răng **Cài đặt dự án** → **Thuộc tính tập lệnh** → thêm `TG_TOKEN` = token → **Lưu**. Không gửi token qua chat, email hay ghi vào Sheet.
3. **Chép code**: thêm 2 file `BotCore.gs` và `Bot.gs` (mục 2), chép lại `Code.gs`, `Parser.gs`, `Ops.gs`, `Index.html`, `appsscript.json` bản mới.
4. **Chạy cài đặt**: chọn hàm `caiDatBot` → **Chạy**. Google hỏi thêm quyền "kết nối dịch vụ bên ngoài" (gọi Telegram) và "chạy khi bạn vắng mặt" (lịch nhắc): bấm **Cho phép**.
5. Xem **Nhật ký thực thi**: có dòng link dạng `https://t.me/<tên_bot>?start=…`. Gửi link này vào **nhóm nội bộ của team**.
6. **Triển khai lại web app** (Triển khai → Quản lý → sửa → Phiên bản mới) để dashboard dùng code mới. Mỗi người mở dashboard lần đầu sau đó sẽ được hỏi cấp quyền thêm một lần.

`caiDatBot` tự tạo tab `Việc`, tab `CẤU HÌNH - Telegram`, và 2 lịch chạy: hỏi tin mới mỗi phút (`botPoll`), nhắc việc mỗi giờ (`botNhac`).

### Mỗi người trong team (1 phút)

Bấm link tham gia → **Start** → chọn đúng tên mình. Xong. Ai chọn nhầm tên: Trí xóa dòng đó ở tab `CẤU HÌNH - Telegram` rồi người đó bấm link lại.

### Cách dùng

| Việc | Cách làm |
|---|---|
| Giao việc | `/giao Diệu thiết kế banner CLB tiền sản hạn 15/12` · nhiều người: `/giao Tiên, Diệu …` · hạn: `15/12`, `hôm nay`, `mai`, `t6` |
| Xem việc của mình | `/viec` → bấm nút **Đang làm / Gửi duyệt / Delay** (việc tự giao cho mình thì có nút **Xong**) |
| Duyệt việc mình giao | `/dagiao` → **Duyệt** hoặc **Trả lại** |
| Gửi link kết quả / ghi chú | Trả lời (reply) vào tin nhắn của việc đó |
| Việc giao miệng | Thêm dòng vào tab `Việc` trên Sheet, **để trống cột ID**. Trong vòng 1 giờ (giờ làm) bot điền ID và nhắn người làm. |

- Người giao việc duyệt; trưởng phòng (`TG_BOSS`, mặc định Linh) duyệt được mọi việc.
- Bấm nút trên Telegram có thể chờ tới ~1 phút mới thấy cập nhật (bot hỏi tin mới mỗi phút).
- Đổi trạng thái việc của tab `Việc` trên dashboard thì tab `Việc` và Telegram cũng được cập nhật.

### Lịch nhắc (chỉ trong giờ làm)

| Lúc | Nhắc gì |
|---|---|
| 7:00 | Mỗi người có việc đang mở: việc trễ, hạn hôm nay, hạn mai, việc ≥ 2 ngày chưa cập nhật, và danh sách việc đang mở còn lại. Người giao: việc đang chờ duyệt, việc đang trễ. Trưởng phòng: **tóm tắt cả team** (trễ hạn, hạn hôm nay, hạn mai, chờ duyệt, delay, số việc đang mở của từng người). |
| 14:00 | Việc hạn hôm nay chưa xong. |
| Thứ Sáu 15:00 | Tổng kết tuần gửi trưởng phòng. |

Nhắc từ thứ Hai đến thứ Bảy.

Dashboard **chỉ tính việc ở tab `Việc`** (giao qua bot + thêm tay). Các tab Content / Design Order / Workplan vẫn để nguyên trên Sheet nhưng dashboard không đọc (đổi bằng `NGUON` = `tat-ca`).

Tùy chỉnh trong Thuộc tính tập lệnh: `TG_DAYS` (ngày nhắc, mặc định `1-6` = T2–T7; `1-5` = bỏ thứ Bảy), `TG_HOURS` (mặc định `7-16`), `TG_STALE` (số ngày chưa cập nhật thì hỏi lại, mặc định 2), `TG_BOSS`, `TG_TOMTAT` (`khong` = tắt tóm tắt cả team buổi sáng).

### Khi cần

- **Lỡ gửi link tham gia ra ngoài**: chạy `doiLinkThamGia`, gửi link mới cho team. Người đã kết nối không bị ảnh hưởng.
- **Lộ token**: nhắn `@BotFather` → `/revoke`, dán token mới vào `TG_TOKEN`.
- **Tắt bot**: chạy `tatBot`.

## Xử lý sự cố

- **Tên người lạ** (ví dụ "Chj Lợi" hiện thành người riêng): thêm vào cột **Bí danh** của tab `CẤU HÌNH - Thành viên`, cách nhau bằng dấu `;`.
- **Việc gắn sai khoa**: thêm từ khóa vào cột **Từ khóa** của tab `CẤU HÌNH - Khoa`.
- **Sửa cấu hình mà dashboard chưa đổi**: dữ liệu được nhớ đệm 10 phút. Chờ, hoặc chạy hàm `resetDashboardState` (lưu ý: hàm này xóa các trạng thái đã tick trên dashboard).
