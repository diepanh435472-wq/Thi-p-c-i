THƯ MỤC NHẠC THIỆP CƯỚI

1. Chép file MP3 trực tiếp vào thư mục musics/ (cùng cấp với index.html).
2. Đặt tên theo mẫu số.tên bài.mp3, ví dụ:
   1.một đời.mp3
   2.tình yêu.mp3
   3.ngày chung đôi.mp3
   4.tình yêu.mp3
3. Chạy script tại thư mục gốc dự án:
   Linux/macOS: python3 generate-music-manifest.py
   Windows:     py generate-music-manifest.py
4. Commit/push file MP3 cùng musics/manifest.json lên GitHub để Vercel deploy.

Website tĩnh không thể tự liệt kê file trên máy chủ, do đó manifest.json là danh
sách nhạc mà trình phát đọc. Script sẽ tự cập nhật manifest sau khi thêm, xóa,
hoặc đổi tên file.

Cách hoạt động:
- Chọn một bài trong danh sách: bài đó phát lặp liên tục.
- Bật Tự động phát: phát lần lượt theo số đầu tên file.
- Bật Xáo trộn: phát ngẫu nhiên, mỗi bài chỉ xuất hiện một lần trong mỗi vòng.
- Bật Lặp lại: khi hết vòng, bắt đầu một vòng mới; tắt thì dừng ở bài cuối.
- Trình duyệt chỉ phát nhạc sau thao tác chủ động của khách, không tự bật âm thanh
  ngay khi họ vừa mở thiệp.
