# Thiệp cưới Eternal Love

Website tĩnh (HTML, CSS, JavaScript thuần) triển khai trên Vercel.

| File | Vai trò |
|---|---|
| `index.html` | Thiệp cưới. Toàn bộ thông tin nằm trong `weddingConfig` ở đầu phần `<script>` |
| `dashboard.html` | Trang quản lý lịch trình, mở bằng `/dashboard` |
| `api/schedule.js` | Vercel Function đọc/ghi lịch trình trong Upstash Redis |
| `lich-cuoi.ics` | Tệp lịch cho iPhone / Android / Outlook |
| `vercel.json` | Đường dẫn `/dashboard` và header |

## Thêm ảnh và mã QR (không cần sửa code)
- Mã QR nhà trai: đặt file `qr-nhatrai.png` cạnh `index.html`; nhà gái: `qr-nhagai.png`.
- Ảnh cô dâu, chú rể và album: đặt file ảnh cạnh `index.html` (hoặc trong thư mục `assets/images/`) rồi điền đường dẫn vào `groomPhoto`, `bridePhoto`, `photos` (tối đa 3 ảnh), `albumUrl` trong `weddingConfig`.

## Khi đổi ngày giờ cưới
Sửa `date` trong `weddingConfig`, và cập nhật `DTSTART`, `DTEND` trong `lich-cuoi.ics` (đang ghi cứng giờ UTC: 10:00 giờ Việt Nam = 03:00Z).

## Biến môi trường trên Vercel
`ADMIN_PASSWORD` (mật khẩu trang quản lý) và các biến Upstash Redis do Vercel tự thêm khi nối kho dữ liệu.
