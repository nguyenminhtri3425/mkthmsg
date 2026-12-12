# Nhật ký ghi nhớ

Quy tắc và quyết định đã thống nhất với chủ dự án (Trí). Ai sửa dashboard hoặc Google Sheet (kể cả Claude) đọc file này trước.
Repo có thể để public: không ghi link bài, số liệu, email, ID file Drive/Sheet hay thông tin nội bộ vào đây.

## Quy tắc cố định

1. **Không sửa các tab team điền**: `Content MMYY`, `Design Order`, `Workplan `, `Overall`, `PR Tracking`. Dashboard chỉ đọc. Không điền hộ, không sửa tiêu đề, kể cả khi thấy sai hay trống. Chỗ sai thì báo chủ dự án để nhắc người phụ trách.
2. **Mọi bổ sung ghi vào tab riêng**: `CẤU HÌNH - …`, `ĐẦU RA - …`, `HƯỚNG DẪN DASHBOARD`. Trạng thái tick trên dashboard nằm ở tab ẩn `_dashboard_state`.
3. **Cái nào không khớp giữa các nguồn thì hỏi lại chủ dự án**, không tự đoán. Gom câu hỏi, đánh số.
4. Không đưa dữ liệu thật vào repo hay bản demo công khai. `data/snapshot.json` nằm trong .gitignore. Demo dùng dữ liệu giả (`scripts/make-demo.mjs`).
5. Token, API key, email, chat_id Telegram: chỉ để trong **Script Properties** hoặc trên Sheet, không đưa vào code hay repo.
6. Trước khi đẩy code: `npm run build && npm test`.

## Đội ngũ & khoa

| Người | Vai trò | Khoa |
|---|---|---|
| Linh | Trưởng phòng, giao việc, duyệt | Chung |
| Trí | MKT + Digital (số liệu, plan, FB, Zalo ZNS, YouTube, TikTok) | Tim mạch, Nội thần kinh, Dinh dưỡng |
| Tiên | MKT, booking KOL | CTCH, Ngoại tổng hợp, Nội tổng hợp, Tai mũi họng, Ung bướu |
| Hương | MKT, CLB / lớp tiền sản hằng tháng, booking KOL | Sản |
| Lợi | MKT, sự kiện lớn (Hội nghị khoa học toàn viện, Hội nghị NTK – Đột quỵ) | Tiêu hóa |
| Ngọc | MKT, PR / báo chí / truyền hình | Cấp cứu |
| Diệu | Thiết kế, chụp hình, gắn màn hình BV | — |
| Bảo | Video editor, thuê agency cho dự án lớn | — |

Khoa Dược: chưa đưa vào dashboard, chủ dự án sẽ thêm sau (việc liên quan tạm tính vào "Bệnh viện (chung)").

**Giờ làm việc: 7:00–16:00.** Bot nhắc việc (làm sau) chỉ gửi trong khung giờ này.

**Người đã nghỉ việc**: khai báo trong tab `CẤU HÌNH - Thành viên` với cột "Còn làm việc" = **Không** (không ghi tên vào code/repo). Dashboard bỏ việc của họ; việc có người phối hợp còn trong team thì chuyển cho người đó (`SheetParser.dropPeople`). Tên họ cũng bị xóa khỏi danh sách phối hợp.

Khoa nhận diện theo thứ tự ưu tiên cố định trong code (vd "ung thư gan" → Ung bướu, không phải Tiêu hóa), dù tab CẤU HÌNH - Khoa xếp dòng thế nào.

Danh sách, bí danh, khoa, màu, từ khóa sửa ở các tab `CẤU HÌNH - Thành viên` / `CẤU HÌNH - Khoa`; code chỉ giữ bản mặc định.

## Cách đọc Google Sheet (đã chốt)

- **Tab `Content MMYY`** (cả "Content Calendar - 0126"; "PT Content …" không phải lịch):
  - *OVERALL CALENDAR* (lưới tuần Monday–Sunday) = **kế hoạch**. Dòng ngày dạng `10 - Lớp tiền sản`: chữ sau dấu gạch là **sự kiện trong ngày** (★ trên lịch). Ô dòng `Content` dạng `[Tên] nội dung` → việc của người đó; `[Tiên/Hương]` → Tiên làm, Hương phối hợp. Ghi chú sau `>>` ("để sau", "hoãn") → Chờ.
  - *DETAIL CALENDAR* = **bài đã đăng** (link, kênh, Reach/Engagement/View/Click). Mỗi dòng được ghép vào việc trong lịch tổng: cùng người (hoặc việc chưa ghi tên), lệch ≤ 4 ngày, nội dung giống nhau. Không khớp → việc mới có nhãn **"Ngoài lịch tổng"**.
- **Tab `Design Order`**: người làm = *Người thiết kế*; *Người đặt* = người giao. Hạng mục gốc giữ trong ghi chú; loại việc là Thiết kế (hoặc Video nếu có chữ video/clip/quay/dựng). Trạng thái "Gấp" → ưu tiên cao. Dòng không có ngày nào bị bỏ.
- **Tab `Workplan `**: người làm = *Phụ trách (Owner)*, *Phối hợp* = người cùng làm; START–END trong cùng tháng thì rải các ngày. Ô END đôi khi là link → lấy làm link.
- **Ngày**: Apps Script đọc ô ngày dạng giá trị (không phụ thuộc định dạng hiển thị m/d của Sheet). Ngày gõ tay hiểu là ngày/tháng; nếu mơ hồ thì chọn cách gần tháng của tab.
- **Loại việc**: theo hạng mục + tên; chưa rõ thì theo cột Format (Video, Photo post, Báo …) rồi tới kênh đăng (ZNS → Digital, Reel/TikTok/YouTube → Video, Website → Bài viết, Facebook/Zalo → Facebook & Zalo, PR → PR).
- **Khoa**: cột khoa (Design Order) thắng từ khóa; không có thì nhận diện theo từ khóa trong tab `CẤU HÌNH - Khoa`; không trúng → "Bệnh viện (chung)".

## Quyết định giao diện

- Bảng màu xanh y tế (#0b5cab), điểm nhấn xanh ngọc; tiêu đề và nội dung đều dùng Be Vietnam Pro.
- Trang "Thương hiệu" của bản gốc đổi thành **"Khoa"**. Bỏ hoa hồng, đơn hàng, bảng giá.
- Ảnh thành viên: cột "Ảnh đại diện (link Drive)" trong `CẤU HÌNH - Thành viên`. Ảnh thật chỉ nằm trên Drive, demo dùng hình minh họa.

## Việc để sau

- **Bot Telegram giao việc + Google Calendar**: chủ dự án dặn làm sau. Nhắc việc trong giờ làm 7:00–16:00.
  - Bot **chỉ đẩy số liệu về dashboard** (nhân viên bấm Đang làm / Xong / gửi link → đổi trạng thái task trên dashboard). **Không** làm màn hình theo dõi Telegram riêng cho trưởng phòng (chủ dự án đã bỏ ý này). Token sẽ dán vào Script Properties `TG_TOKEN` / `TG_SECRET`.
  - Luồng: giao việc trên Tele → bot nhắc (7:00–16:00) → người làm bấm nút đổi trạng thái → ghi vào tab riêng → dashboard đọc.
  - **Ai trong team cũng được giao việc** qua bot (không chỉ trưởng phòng).
  - **Mục đích chính của bot là nhắc việc**, dashboard là phụ (chủ dự án chốt).
  - Team giao việc **trên Tele**; bot ghi task vào một tab việc riêng trên Google Sheet, dashboard đọc từ đó.
  - Việc giao miệng (không qua Tele): ai đó thêm dòng tay vào tab việc đó trên Drive; bot cũng nhắc những dòng này.
  - Đã làm: `src/bot.js` (logic, test được) + `apps-script/Bot.gs`. Bot hỏi tin mới mỗi phút (getUpdates), không mở web app cho người lạ, nên dashboard vẫn chạy dưới tài khoản người mở. Tham gia bằng link có mã (`TG_JOIN`), chỉ chat riêng.
  - Tab `Việc` là nguồn trạng thái của việc giao qua bot; dashboard đổi trạng thái thì ghi ngược lại tab `Việc` (tab này không phải tab team điền theo mẫu cũ).
  - Nhắc **T2–T7** (`TG_DAYS` mặc định `1-6`), giờ 7:00–16:00.
  - Dashboard đọc **cả** tab `Việc` lẫn Content / Design Order / Workplan (chủ dự án chốt). Việc đã có trong Content thì không giao lại trên bot để tránh trùng.
- **Khoa Dược**: thêm sau khi chủ dự án báo.
- **Tự cập nhật dashboard**: trang đang mở kiểm tra mỗi 45 giây và ngay khi quay lại tab; trigger `dongBoTuDong` (bật bằng `batDongBoTuDong`) đồng bộ từ Sheet mỗi giờ trong giờ làm, T2–T7.
- **10/12/2026 (chủ dự án chốt lại): dashboard chỉ tính việc từ Telegram** (tab `Việc`: giao qua bot + thêm tay việc giao miệng). Không đọc Content / Design Order / Workplan / ĐẦU RA nữa; "Đồng bộ từ Sheet" bỏ các việc cũ lấy từ các tab đó (giữ việc thêm trên dashboard). Các tab team vẫn để nguyên trên Sheet. Muốn đọc lại như cũ: Script Property `NGUON` = `tat-ca`.
- **11/12/2026: mỗi sáng gửi trưởng phòng (`TG_BOSS`, Linh) một tin tóm tắt cả team** (chủ dự án yêu cầu): trễ hạn, hạn hôm nay, hạn mai, chờ duyệt, delay, số việc đang mở của từng người. Tin này thay tin "việc đã giao" của trưởng phòng; các bạn khác vẫn chỉ nhận nhắc việc của mình. Tắt bằng `TG_TOMTAT` = `khong`.
- **Múi giờ file Sheet dữ liệu phải là Asia/Ho_Chi_Minh** (cùng múi với Apps Script). Nếu file để múi giờ khác, ô Hạn bot ghi sẽ hiện lệch ngày trên Sheet. Ngày 11/12/2026 đã đổi múi giờ và ghi lại 3 ô Hạn theo hạn trên Tele (hạn trên Tele là đúng).
- **12/12/2026: tin nhắc sáng gửi mỗi ngày cho mọi người có việc đang mở**, kể cả khi không có việc trễ hay tới hạn (kèm danh sách việc đang mở, sắp theo hạn). Trước đây không có gì gấp thì bot im lặng, team tưởng bot không chạy.
