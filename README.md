# HMSG · Dashboard tiến độ Phòng Marketing

Bảng theo dõi **tiến độ công việc, lịch nội dung và KPI** cho Phòng Marketing Bệnh viện Hoàn Mỹ Sài Gòn. Dữ liệu đọc thẳng từ Google Sheet của phòng (các tab `Content MMYY`, `Design Order`, `Workplan`), **chỉ đọc**: dashboard không sửa tab nào team điền. Trạng thái tick trên dashboard lưu ở tab ẩn `_dashboard_state`, nên cả phòng mở là thấy cùng một kết quả.

8 người: Linh (trưởng phòng), Trí, Tiên, Hương, Lợi, Ngọc (MKT phụ trách khoa), Diệu (thiết kế, chụp hình, màn hình BV), Bảo (video). Mỗi người có không gian làm việc riêng.

![Tổng quan](docs/tong-quan.png)

> Ảnh chụp và bản demo dùng **dữ liệu giả**. Dữ liệu thật chỉ hiện khi mở qua Google Apps Script bằng tài khoản có quyền vào Sheet.

## Tính năng chính

| Khu vực | Có gì |
|---|---|
| **Tổng quan** | % hoàn thành, tổng việc, đang làm, trễ hạn · tiến độ theo ngày · việc theo người · KPI · hoạt động gần đây |
| **Không gian theo người** | Thẻ vai trò, việc hôm nay, việc theo khoa, mẫu quy trình hay dùng |
| **Khoa** | Tim mạch, Nội thần kinh, CTCH, Ngoại tổng hợp, Sản, Tiêu hóa, Cấp cứu, Bệnh viện (chung): tiến độ, ai làm, loại việc |
| **Loại việc** | Bài viết & ca bệnh, Facebook & Zalo, Video, Sự kiện & Hội nghị, Booking KOL, Digital & Ads, PR, Thiết kế, Chụp hình, Màn hình BV |
| **Lịch nội dung** | Lịch tháng theo OVERALL CALENDAR, sự kiện trong ngày (★), bài đã đăng có link và số liệu từ DETAIL CALENDAR, nhãn "Ngoài lịch tổng" cho bài không có trong kế hoạch |
| **Checklist / Kanban** | Đổi trạng thái, kéo thả, lọc, tìm kiếm, xuất CSV |
| **Quy trình** | Bài ca bệnh, Video khoa, Booking KOL, Lớp tiền sản, Hội nghị, Ads, Zalo ZNS, Báo cáo Digital, Thiết kế, Chụp hình, Màn hình BV, Agency, PR |

Phím tắt: `/` tìm kiếm · `N` thêm việc · `Ctrl/⌘ + Z` hoàn tác.

## Demo màn hình theo dõi Telegram

`demo/telegram/` gồm `index.html` (khung trang), `style.css` (giao diện), `app.js` (xử lý) — mở `index.html` bằng trình duyệt, dữ liệu giả: nhân viên bấm nút trong bot Telegram (Đang làm, Xong, Gửi duyệt, Xin dời, Gửi link) → màn hình trưởng phòng cập nhật ngay; trưởng phòng duyệt / đồng ý dời / giao việc thì bot nhắn lại cho nhân viên. Bot nhắc việc 7:30 và 15:30, trong giờ làm 7:00–16:00. Cấu trúc sự kiện cho bot thật ghi ở đầu `app.js`.

## Cài đặt

Xem **[HUONG-DAN-CAI-DAT.md](HUONG-DAN-CAI-DAT.md)**: dán 4 file trong `apps-script/` vào Apps Script của Google Sheet, rồi triển khai Web App.

## Phát triển

```bash
npm run build   # sinh dist/ và apps-script/{Index.html, Parser.gs, Ops.gs}
npm test        # test parser và logic (dữ liệu giả)
node scripts/make-demo.mjs   # tạo lại data/demo.json (dữ liệu giả)
```

| Thư mục | Nội dung |
|---|---|
| `src/parser.js` | Đọc tab Content / Design Order / Workplan / CẤU HÌNH (dùng chung Node và Apps Script) |
| `src/ops.js` | Khoa, loại việc, ghép đầu ra, thao tác trạng thái |
| `src/app.js`, `src/styles.css` | Giao diện |
| `apps-script/Code.gs` | Máy chủ Apps Script (sửa tay) |
| `scripts/gas-local.mjs` | Chạy Code.gs trong Node với Sheet giả lập để kiểm tra |

Quy tắc và quyết định của dự án: **[GHI-NHO.md](GHI-NHO.md)**.
