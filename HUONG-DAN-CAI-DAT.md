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
3. Tạo đủ 4 file, chép nội dung từ thư mục `apps-script/` của repo:

   | Tên file trong Apps Script | Chép từ |
   |---|---|
   | `Code.gs` | `apps-script/Code.gs` |
   | `Parser.gs` | `apps-script/Parser.gs` |
   | `Ops.gs` | `apps-script/Ops.gs` |
   | `Index.html` (chọn **+ → HTML**, gõ `Index`) | `apps-script/Index.html` |

4. Bật hiển thị file manifest: **Cài đặt dự án (bánh răng) → tick "Hiển thị tệp kê khai appsscript.json"**. Mở `appsscript.json` và chép nội dung từ `apps-script/appsscript.json` (múi giờ Việt Nam, quyền đọc/ghi Sheet).
5. Bấm **Lưu**.

`Parser.gs`, `Ops.gs`, `Index.html` được sinh tự động khi chạy `npm run build`. Sửa code thì sửa trong `src/`, build lại, rồi chép lại 3 file này.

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
| `API_TOKEN` | Chỉ khi mở dashboard từ trang ngoài (GitHub Pages) thay vì URL Web App. |
| `TG_TOKEN`, `TG_SECRET` | Bot Telegram (làm sau). Dán token **vào đây**, không dán vào chat hay code. |

## 6. Khi có tháng mới

Team tạo tab `Content MMYY` mới như mọi tháng. Trên dashboard bấm **Đồng bộ từ Sheet**: tháng mới tự xuất hiện. Không cần sửa code.

## Xử lý sự cố

- **Tên người lạ** (ví dụ "Chj Lợi" hiện thành người riêng): thêm vào cột **Bí danh** của tab `CẤU HÌNH - Thành viên`, cách nhau bằng dấu `;`.
- **Việc gắn sai khoa**: thêm từ khóa vào cột **Từ khóa** của tab `CẤU HÌNH - Khoa`.
- **Sửa cấu hình mà dashboard chưa đổi**: dữ liệu được nhớ đệm 10 phút. Chờ, hoặc chạy hàm `resetDashboardState` (lưu ý: hàm này xóa các trạng thái đã tick trên dashboard).
