/* Cấu hình phía trình duyệt. KHÔNG đặt mật khẩu / API key ở đây.
 *
 * - Khi mở dashboard qua URL của Google Apps Script Web App: không cần sửa gì,
 *   trang tự dùng google.script.run để đọc/ghi Google Sheet.
 * - Khi mở bản tĩnh (GitHub Pages): nếu điền API_URL (URL /exec của Web App),
 *   trang sẽ đọc/ghi qua HTTP. Mã truy cập (nếu Web App yêu cầu) được nhập trong
 *   phần Cài đặt và chỉ lưu trong trình duyệt của từng người.
 * - Để trống API_URL: chạy chế độ demo, dữ liệu lưu trong localStorage.
 */
window.MKT_CONFIG = Object.assign({
  API_URL: '',
  DEMO_DATA_URL: 'data/demo.json',
  SHEET_URL: 'https://docs.google.com/spreadsheets/d/1PoKT22c3Wr5B3P9Lj0EbGLCba_S-OazhnAe16rqUQlM/edit',
  POLL_SECONDS: 45
}, window.MKT_CONFIG || {});
