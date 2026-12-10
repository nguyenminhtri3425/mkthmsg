# Hướng dẫn cho Claude

Đọc `GHI-NHO.md` trước khi sửa dashboard hoặc Google Sheet: không sửa các tab team điền (Content MMYY, Design Order, Workplan), chỗ nào không khớp thì hỏi lại chủ dự án, cách đọc từng tab.

- Kiểm tra trước khi đẩy code: `npm run build && npm test`.
- Test và demo chỉ dùng dữ liệu giả. Không đưa ID Sheet/Drive thật, email, token, link bài thật vào repo.
- Kiểm tra Code.gs với dữ liệu thật (ngoài repo): `node scripts/gas-local.mjs <grids.json> [config.json] --out data/snapshot.json`.
- Cài đặt Apps Script: `HUONG-DAN-CAI-DAT.md`.
