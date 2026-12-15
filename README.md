# Eternal Love — Thiệp cưới trực tuyến

Tài liệu này mô tả các tính năng đang có trong phiên bản mã nguồn đi kèm, cách chỉnh nội dung thiệp, cách quản lý ảnh và nhạc, cũng như cách chạy thử và triển khai website.

> **Lưu ý về gói cập nhật:** ZIP này là gói cập nhật để ghép vào dự án hiện tại, không phải bản sao đầy đủ của toàn bộ repository. Hãy thay `index.html` và thêm/cập nhật các file được cung cấp; giữ lại những file khác của dự án như `api/`, `dashboard.html`, cấu hình Vercel hoặc các tài nguyên riêng mà ZIP không chứa.

---

## 1. Tổng quan

Website là thiệp cưới dạng một trang (single-page), ưu tiên thiết bị di động, có phong thư mở đầu, nội dung lễ cưới, album ảnh, bản đồ, lịch trình, trò chơi và trình phát nhạc. Nội dung chính được cấu hình ở đầu phần JavaScript trong `index.html` thông qua đối tượng `weddingConfig`.

Giao diện có hai chế độ màu:

- **Ban đêm:** nền đỏ rượu vang, chữ sáng và điểm nhấn vàng champagne.
- **Ban ngày:** nền trắng ngà kiểu villa, chữ nâu ấm và điểm nhấn vàng champagne.

Khách có thể đổi chế độ trong menu ba gạch ở góc dưới bên phải. Lựa chọn được lưu trong `localStorage` của trình duyệt đó, nên lần truy cập sau trên cùng trình duyệt sẽ giữ nguyên giao diện đã chọn. Dữ liệu này không đồng bộ giữa các thiết bị.

## 2. Danh sách tính năng

### 2.1. Phong thư mở thiệp

- Trang đầu hiển thị phong thư và tên cô dâu, chú rể.
- Khách có thể kéo lên, nhấn nút mở thiệp, cuộn hoặc dùng phím để mở.
- Phần nắp phong thư và tấm thiệp bên trong có chuyển động mở.
- Sau khi mở, nội dung thiệp xuất hiện, cánh hoa bắt đầu rơi, các nút điều khiển nổi được hiển thị.

### 2.2. Cá nhân hóa tên khách mời

Có thể truyền tên khách qua query string của URL:

```text
https://ten-mien-cua-ban.vercel.app/?khach=Nguyen%20Van%20A
```

Tên khách sẽ xuất hiện trên phong thư và ở phần đầu nội dung thiệp. Giá trị được giới hạn độ dài để tránh chuỗi quá dài làm hỏng bố cục.

### 2.3. Thông tin cô dâu, chú rể và hai gia đình

- Hiển thị tên cô dâu, chú rể và ảnh đại diện chính.
- Hiển thị thông tin nhà trai và nhà gái gồm tên cha, mẹ và địa chỉ nếu có.
- Ảnh chính được ưu tiên tải sớm; ảnh album được tải trễ khi cần để giảm thời gian tải ban đầu.

### 2.4. Thông báo lễ thành hôn và ngày cưới

- Hiển thị tên cô dâu, chú rể, nội dung thông báo, địa điểm/tên lễ theo cấu hình.
- Hiển thị giờ, thứ, ngày dương lịch và thông tin âm lịch.
- Thời gian được định dạng theo múi giờ `Asia/Ho_Chi_Minh`.

### 2.5. Đếm ngược và lịch tháng

- Đồng hồ đếm ngược gồm ngày, giờ, phút và giây.
- Lịch tháng tự dựng theo tháng/năm của ngày cưới và dùng múi giờ `Asia/Ho_Chi_Minh` để xác định ngày hiện tại.
- Những ngày trong tháng đã qua được phủ dấu `×`; ngày hiện tại được khoanh tròn; ngày cưới được đánh dấu bằng hình trái tim.
- Lịch tự cập nhật khi sang ngày mới, kể cả khi khách vẫn để trang mở.
- Từ 00:00 ngày cưới theo giờ Việt Nam, đồng hồ và lịch tháng được ẩn, thay bằng thông báo **“Đang diễn ra. . .”**.
- Từ ngày tiếp theo, khu vực này hiển thị **“Vậy là đã qua n ngày...”**. Khi số ngày đã qua đạt ít nhất 365 ngày, nội dung chuyển thành **“Vậy là đã qua n năm...”** (mỗi năm được tính theo quy ước 365 ngày).
- Sau ngày cưới, nút thêm sự kiện vào lịch cũng được ẩn cùng phần đếm ngược để khu vực chỉ còn thông báo trạng thái.
- Nếu ngày cưới chưa hợp lệ, khu vực ngày và đếm ngược hiển thị nội dung chờ thay vì làm hỏng trang.

### 2.6. Thêm ngày cưới vào lịch cá nhân

Khu vực **Thêm vào lịch** cung cấp:

- Tệp `.ics` để nhập vào Apple Calendar, iPhone, Android hoặc ứng dụng lịch tương thích.
- Liên kết tạo sự kiện trên Outlook.
- Liên kết tạo sự kiện trên Google Calendar.

Các liên kết được tạo dựa trên ngày, giờ, tên cô dâu chú rể và địa điểm trong `weddingConfig`.

### 2.7. Hai địa điểm: Lễ vu quy và tiệc cưới

Khu vực **Địa điểm tổ chức** có bộ chuyển đổi dạng thanh trượt gồm hai lựa chọn **Nhà trai** và **Nhà gái**. Khách có thể:

- Chạm một trong hai nút để chọn nhanh.
- Vuốt thanh chọn sang trái để chuyển sang Nhà gái hoặc sang phải để trở về Nhà trai.
- Dùng phím mũi tên trái/phải khi thanh chọn đang được focus.

Mỗi lựa chọn cập nhật đồng bộ tên sự kiện, thời gian, ngày dương lịch, ngày âm lịch, địa chỉ, bản đồ Google Maps và nút chỉ đường.

Thông tin đang được cấu hình trong bản này:

| Lựa chọn | Sự kiện | Thời gian | Địa điểm |
|---|---|---|---|
| Nhà trai | Tiệc cưới | 10 giờ 00 phút, Chủ nhật 27/12/2026 | Thôn Hang Đùng, Xã Minh Hòa, Tỉnh Phú Thọ |
| Nhà gái | Lễ vu quy | 07 giờ 00 phút, Chủ nhật 27/12/2026 | Thôn Phúc Lộc, Xã Thượng Phúc, Thành phố Hà Nội |

Cả hai đều hiển thị ngày âm lịch **19 tháng 11 năm Bính Ngọ**. Bản đồ được tạo từ tọa độ/từ khóa địa điểm tương ứng; nút **Chỉ đường trên Google Maps** mở tuyến đường đến lựa chọn hiện tại. Bản đồ nhúng dùng `loading="lazy"` để hạn chế tải sớm.

> **Độ chính xác bản đồ:** địa điểm Nhà trai đang dùng tọa độ đã có trong cấu hình cũ. Địa điểm Nhà gái hiện dùng tọa độ Google Maps `20.85119785523258,105.84644359658338` cho bản đồ nhúng và nút chỉ đường. Địa chỉ chữ hiển thị trên thiệp vẫn giữ nguyên: **Thôn Phúc Lộc, Xã Thượng Phúc, Thành phố Hà Nội**.

### 2.8. Lịch trình ngày cưới

- Lịch trình được hiển thị theo danh sách thời gian và hoạt động.
- Có thể khai báo trực tiếp trong `weddingConfig.schedule`.
- Trang cũng thử lấy dữ liệu từ endpoint `/api/schedule` ở chế độ nền. Việc gọi API không chặn dựng nội dung chính; nếu API không có hoặc không phản hồi, trang tiếp tục dùng dữ liệu cấu hình tại chỗ.

Ví dụ:

```js
schedule: [
  ["14:00", "Đón khách"],
  ["16:00", "Lễ gia tiên"],
  ["18:30", "Nghi thức thành hôn"]
],
```

### 2.9. Album ảnh

- Hiển thị tối đa 3 ảnh trong khu vực album.
- Tự nhận biết ảnh dọc/ngang sau khi tải để chọn khung phù hợp.
- Ảnh album dùng lazy loading và giải mã bất đồng bộ.
- Nút **Xem thêm** chỉ hiện khi `albumUrl` được khai báo.
- Các ảnh WebP trong `images/optimized/` là bản nhẹ dành cho website; nên tiếp tục dùng ảnh đã tối ưu thay vì ảnh gốc có dung lượng lớn.

### 2.10. Trò chơi lật hình

- Trò chơi tìm các cặp hình giống nhau.
- Theo dõi số lượt và thời gian hoàn thành.
- Ghi nhớ kỷ lục ít lượt nhất trong `localStorage` của trình duyệt bằng khóa `memoBest`.
- Có nút **Chơi lại** để xáo lại bàn chơi.

### 2.11. Cánh hoa rơi

- Cánh hoa rơi trên toàn chiều dài trang, không chỉ giới hạn trong vùng màn hình đang nhìn.
- Mỗi cánh có tốc độ, vị trí, độ lắc ngang và góc xoay khác nhau.
- Có thể tắt bằng `petals: false`.
- Tự tắt khi thiết bị bật tùy chọn giảm chuyển động (`prefers-reduced-motion`).

### 2.12. Menu điều hướng

Menu ba gạch nằm ở góc dưới bên phải. Bấm nút để mở bảng lựa chọn bật ra từ nút. Menu gồm:

| Ký hiệu | Danh mục | Tác dụng |
|---|---|---|
| `⌖` | Địa điểm | Cuộn đến địa điểm tiệc cưới |
| `◇` | Ngày cưới | Cuộn đến khu vực hiển thị ngày cưới |
| `◷` | Lịch | Cuộn đến đếm ngược và lịch tháng |
| `≋` | Lịch trình | Cuộn đến lịch trình ngày cưới |
| `▧` | Ảnh | Cuộn đến album ảnh |
| `✧` | Lễ thành hôn | Cuộn đến phần thông báo lễ thành hôn |
| `❖` | Hai họ | Cuộn đến thông tin nhà trai và nhà gái |
| `◇` | Cô dâu chú rể | Cuộn về phần ảnh và tên cặp đôi |
| `♧` | Trò chơi | Cuộn đến trò chơi lật hình |
| `☾` / `☼` | Giao diện | Chuyển giữa Ban đêm và Ban ngày |
| `↻` | Tự động cuộn | Bắt đầu cuộn trang tự động |

Khi đang tự động cuộn, menu điều hướng tạm ẩn để không che nội dung. Khách chạm, kéo hoặc cuộn trang thì chế độ tự động cuộn dừng và menu xuất hiện lại. Tốc độ được chỉnh bằng `autoScrollSpeed`.

### 2.13. Hai giao diện Ban đêm / Ban ngày

- **Ban đêm (`dark`):** đỏ rượu vang, đỏ hồng dịu, vàng champagne và chữ màu kem.
- **Ban ngày (`light`):** nền trắng ngà kiểu villa, sắc nâu ấm và vàng champagne.
- Chọn **Giao diện · Ban đêm** hoặc **Giao diện · Ban ngày** trong menu để đổi ngay.
- Ký hiệu thay đổi theo chế độ: `☾` cho Ban đêm và `☼` cho Ban ngày.
- Giao diện được lưu trong trình duyệt bằng khóa `eternal-love-theme`.
- Chế độ mặc định của bản này là **Ban đêm** nếu khách chưa từng chọn giao diện.

### 2.14. Trình phát nhạc

Nút đĩa than nằm ở góc dưới bên trái. Khi nhạc đang phát, đĩa than xoay; khi tạm dừng, đĩa dừng xoay.

Các điều khiển:

- **Danh sách nhạc:** hiển thị số thứ tự, tên bài và tác giả.
- **Chọn một bài:** phát bài đó và lặp riêng bài đó liên tục.
- **Tự động phát:** mặc định bật; phát danh sách theo thứ tự số 1, 2, 3, 4…
- **Xáo trộn:** mỗi bài chỉ phát một lần trong một vòng xáo trộn; không phát trùng cho đến khi vòng hiện tại kết thúc.
- **Lặp lại:** bật để bắt đầu vòng mới khi danh sách kết thúc; tắt để dừng ở bài cuối.
- **Phát/Tạm dừng:** điều khiển bài hiện tại.

#### Quy tắc đặt tên file nhạc

Định dạng chính xác:

```text
<stt>.<tên bài hát> - <tên tác giả>.mp3
```

Ví dụ:

```text
musics/
├── manifest.json
├── 1.một đời - Ứng Hoàng Phúc.mp3
├── 2.tình yêu - Mỹ Tâm.mp3
├── 3.ngày chung đôi - Văn Mai Hương.mp3
└── 4.anh sẽ về - Hà Anh Tuấn.mp3
```

Tên bài và tên tác giả có thể chứa dấu tiếng Việt, dấu cách và dấu câu. Giữ dấu phân cách ` - ` (một khoảng trắng ở hai bên). Số ở đầu tên file quyết định thứ tự phát tuần tự. Chỉ các file MP3 đặt trực tiếp trong thư mục `musics/` mới được script đưa vào manifest.

#### Cập nhật playlist

Sau khi thêm, xóa hoặc đổi tên file MP3, mở Terminal tại thư mục gốc và chạy:

```bash
python3 generate-music-manifest.py
```

Trên Windows có thể chạy:

```powershell
py generate-music-manifest.py
```

Script tạo lại `musics/manifest.json`, tự trích xuất số thứ tự, tên bài và tác giả. Sau đó commit/push cả file MP3 và `musics/manifest.json` lên GitHub để Vercel deploy.

Website tĩnh không thể tự liệt kê file trên máy chủ, vì vậy trình phát đọc danh sách từ `musics/manifest.json`. Nếu bạn đổi tên file nhưng không tạo lại manifest, playlist có thể vẫn trỏ đến tên file cũ.

#### Lưu ý về tự động phát

Trang sẽ thử phát nhạc khi khách mở phong thư. Tuy nhiên, Chrome, Safari và các trình duyệt khác có thể chặn âm thanh tự phát có tiếng nếu chính sách của trình duyệt yêu cầu tương tác. Website không thể cưỡng ép trình duyệt bỏ qua giới hạn này. Khi bị chặn, trình phát sẽ báo trạng thái và thử lại khi khách tương tác với trang hoặc bấm **Phát**.

Thiết lập tự động phát được bật mặc định mỗi lần tải trang. Các trạng thái xáo trộn/lặp lại và bài đang nghe là trạng thái trong phiên hiện tại; bản này không đồng bộ các trạng thái đó giữa các lần truy cập.

---

## 3. Cấu hình nội dung thiệp

Mở `index.html`, tìm khu vực:

```js
const weddingConfig = {
  // ...
};
```

Các trường cấu hình chính:

| Trường | Ý nghĩa |
|---|---|
| `groom` | Tên chú rể |
| `bride` | Tên cô dâu |
| `groomFamily.father` / `mother` | Tên cha, mẹ nhà trai |
| `groomFamily.address` | Địa chỉ nhà trai |
| `brideFamily.father` / `mother` | Tên cha, mẹ nhà gái |
| `brideFamily.address` | Địa chỉ nhà gái |
| `groomPhoto` | Ảnh chính; nếu để trống, trang thử dùng `bridePhoto` |
| `bridePhoto` | Ảnh dự phòng cho ảnh chính |
| `albumUrl` | Liên kết album đầy đủ; để trống thì nút Xem thêm bị ẩn |
| `ceremonyAt` | Nội dung nơi/nhà tổ chức ghi trong câu thông báo lễ |
| `date` | Ngày giờ cưới theo ISO 8601, nên ghi rõ `+07:00` |
| `lunar` | Ngày âm lịch dạng văn bản |
| `venue` | Tên địa điểm tiệc cưới |
| `address` | Địa chỉ tiệc cưới |
| `mapQuery` | Từ khóa/tọa độ để tìm địa điểm trên Google Maps |
| `mapEmbed` | URL nhúng Google Maps tùy chỉnh; để trống để tự tạo từ `mapQuery`/địa chỉ |
| `embedMap` | `true` để hiển thị bản đồ nhúng; `false` để giữ bản đồ minh họa |
| `mapUrl` | URL chỉ đường tùy chỉnh cũ; để trống thì trang tự tạo URL Google Maps |
| `venueLocations.groom` | Cấu hình sự kiện Nhà trai: tên sự kiện, thời gian, ngày, âm lịch, địa chỉ, từ khóa/tọa độ bản đồ |
| `venueLocations.bride` | Cấu hình sự kiện Nhà gái với các trường tương tự Nhà trai |
| `venueLocations.*.mapQuery` | Địa chỉ hoặc tọa độ tìm kiếm Google Maps cho từng địa điểm |
| `venueLocations.*.mapEmbed` | URL iframe Google Maps riêng cho từng địa điểm; để trống thì tự tạo từ `mapQuery` |
| `venueLocations.*.mapUrl` | URL chỉ đường riêng cho từng địa điểm; để trống thì tự tạo từ `mapQuery` |
| `photos` | Danh sách tối đa 3 ảnh album |
| `schedule` | Mảng các cặp `["giờ", "hoạt động"]` |
| `autoScrollSpeed` | Tốc độ cuộn tự động tính bằng pixel/giây; `0` để tắt |
| `petals` | `true` bật cánh hoa; `false` tắt |

Ví dụ cấu hình tối giản:

> Trong bản thiệp hiện tại, `date` ở cấp cao nhất vẫn là giờ tiệc cưới 10:00 để giữ nguyên đồng hồ đếm ngược và liên kết thêm vào lịch. Thời gian hiển thị trong bộ chuyển địa điểm lấy từ `venueLocations.groom.time` và `venueLocations.bride.time`.

```js
const weddingConfig = {
  groom: "TÊN CHÚ RỂ",
  bride: "TÊN CÔ DÂU",
  groomFamily: {
    father: "TÊN CHA NHÀ TRAI",
    mother: "TÊN MẸ NHÀ TRAI",
    address: "ĐỊA CHỈ NHÀ TRAI"
  },
  brideFamily: {
    father: "TÊN CHA NHÀ GÁI",
    mother: "TÊN MẸ NHÀ GÁI",
    address: "ĐỊA CHỈ NHÀ GÁI"
  },
  groomPhoto: "images/optimized/ten-anh-hero.webp",
  bridePhoto: "",
  albumUrl: "",
  ceremonyAt: "Nhà Trai",
  date: "2027-03-20T11:00:00+07:00",
  lunar: "Tức ngày ... tháng ... năm ...",
  venue: "TÊN ĐỊA ĐIỂM",
  address: "ĐỊA CHỈ TIỆC CƯỚI",
  mapQuery: "ĐỊA CHỈ HOẶC TỌA ĐỘ",
  mapEmbed: "",
  embedMap: true,
  mapUrl: "",
  venueLocations: {
    groom: {
      event: "Tiệc cưới",
      side: "Nhà trai",
      time: "Vào lúc 10 giờ 00 phút",
      date: "Chủ nhật | ngày 27 tháng 12 năm 2026",
      lunar: "Tức ngày 19 tháng 11 năm Bính Ngọ",
      venue: "Nhà trai",
      address: "Thôn Hang Đùng, Xã Minh Hòa, Tỉnh Phú Thọ",
      mapQuery: "21.260889,105.083194",
      mapEmbed: "",
      mapUrl: ""
    },
    bride: {
      event: "Lễ vu quy",
      side: "Nhà gái",
      time: "Vào lúc 07 giờ 00 phút",
      date: "Chủ nhật | ngày 27 tháng 12 năm 2026",
      lunar: "Tức ngày 19 tháng 11 năm Bính Ngọ",
      venue: "Nhà gái",
      address: "Thôn Phúc Lộc, Xã Thượng Phúc, Thành phố Hà Nội",
      mapQuery: "20.85119785523258,105.84644359658338",
      mapUrl: "https://www.google.com/maps/dir/?api=1&destination=20.85119785523258%2C105.84644359658338",
      mapEmbed: ""
    }
  },
  photos: [
    "images/optimized/anh-1-thumb.webp",
    "images/optimized/anh-2-thumb.webp",
    "images/optimized/anh-3-thumb.webp"
  ],
  schedule: [
    ["14:00", "Đón khách"],
    ["16:00", "Lễ gia tiên"]
  ],
  autoScrollSpeed: 40,
  petals: true
};
```

Hãy thay toàn bộ tên file ảnh trong ví dụ bằng đường dẫn có thật trong dự án. Đừng để đường dẫn ảnh trỏ đến file không tồn tại.

---

## 4. Cấu trúc thư mục liên quan

```text
project-root/
├── index.html
├── README.md
├── generate-music-manifest.py
├── musics/
│   ├── README.md
│   ├── manifest.json
│   └── *.mp3
├── images/
│   └── optimized/
│       ├── *-hero.webp
│       └── *-thumb.webp
└── api/                         # nếu dự án hiện tại đang dùng API lịch trình
    └── schedule.js              # endpoint tùy chọn: /api/schedule
```

Trong gói cập nhật này:

- `index.html`: trang thiệp và toàn bộ giao diện/chức năng phía trình duyệt.
- `README.md`: tài liệu hướng dẫn này.
- `generate-music-manifest.py`: tạo playlist JSON từ tên file MP3.
- `musics/manifest.json`: danh sách bài hát mà trình phát đọc.
- `musics/README.md`: hướng dẫn riêng cho thư mục nhạc.
- `images/optimized/`: các phiên bản WebP nhẹ dùng trên website.

Thư mục `api/` và những phần riêng còn lại của repository có thể không nằm trong gói cập nhật; hãy giữ chúng nếu dự án hiện tại đang sử dụng.

---

## 5. Chạy thử tại máy

Có thể chạy website bằng một HTTP server tĩnh từ thư mục gốc dự án:

```bash
python3 -m http.server 8000
```

Mở trình duyệt tại:

```text
http://localhost:8000
```

Không nên mở `index.html` trực tiếp bằng đường dẫn `file://`, vì trình duyệt có thể chặn `fetch()` đến `musics/manifest.json` hoặc các tài nguyên khác.

Nếu kiểm tra nhạc, hãy thêm file MP3 thật vào `musics/`, chạy script tạo manifest rồi tải lại trang. API `/api/schedule` thường chỉ có khi chạy trên môi trường có cấu hình API tương ứng; website vẫn có thể dùng `weddingConfig.schedule` khi API không khả dụng.

## 6. Triển khai lên GitHub và Vercel

1. Sao lưu dự án đang chạy.
2. Ghép các file trong gói cập nhật vào thư mục gốc dự án.
3. Thay `index.html` bằng phiên bản mới.
4. Giữ lại `api/`, dashboard, cấu hình build/deploy và những tài nguyên khác không có trong ZIP.
5. Thêm nhạc vào `musics/` và chạy lại `python3 generate-music-manifest.py` nếu playlist thay đổi.
6. Kiểm tra các đường dẫn ảnh và nhạc có đúng chữ hoa/thường; môi trường Linux/Vercel phân biệt chữ hoa và chữ thường.
7. Commit và push lên GitHub; chờ Vercel deploy hoàn tất.
8. Mở website bằng cửa sổ riêng tư hoặc xóa cache để kiểm tra bản mới.

### Những phụ thuộc bên ngoài

- Google Fonts được tải từ `fonts.googleapis.com`; nếu khách ngoại tuyến, trình duyệt sẽ dùng font dự phòng.
- Bản đồ nhúng và liên kết chỉ đường cần kết nối Internet.
- Tính năng nhạc cần các file MP3 và `musics/manifest.json` được deploy cùng website.

## 7. Lưu trữ dữ liệu phía trình duyệt

| Khóa | Nội dung |
|---|---|
| `eternal-love-theme` | Chế độ Ban đêm/Ban ngày khách đã chọn trên trình duyệt |
| `memoBest` | Kỷ lục trò chơi lật hình của trình duyệt |

Đây là dữ liệu cục bộ theo trình duyệt/thiết bị, không phải dữ liệu tài khoản và không tự đồng bộ giữa các thiết bị.

## 8. Khắc phục sự cố thường gặp

**Không thấy bài hát trong playlist**

- Kiểm tra file có nằm trực tiếp trong `musics/` hay không.
- Kiểm tra tên file theo mẫu `số.tên bài - tên tác giả.mp3`.
- Chạy lại `python3 generate-music-manifest.py`.
- Kiểm tra `musics/manifest.json` đã được commit và deploy.

**Playlist có bài nhưng không phát được**

- Kiểm tra tên file trong manifest khớp chính xác với file MP3 (bao gồm dấu tiếng Việt và chữ hoa/thường).
- Kiểm tra file MP3 có phát bình thường trên máy.
- Thử mở website bằng HTTPS và tương tác với trang hoặc nhấn nút Phát nếu trình duyệt chặn autoplay.

**Ảnh bị lỗi hoặc không hiển thị**

- Kiểm tra đường dẫn trong `weddingConfig`.
- Kiểm tra tên file có phân biệt chữ hoa/chữ thường giống hệt đường dẫn hay không.
- Đảm bảo thư mục `images/optimized/` đã được đưa lên GitHub.

**Không thấy thay đổi giao diện sau khi deploy**

- Kiểm tra Vercel đã deploy commit mới nhất.
- Tải lại cứng trang hoặc mở cửa sổ riêng tư.
- Thử chọn lại mục Giao diện trong menu; lựa chọn được ghi nhớ riêng trong `localStorage` của từng trình duyệt.

**Không thấy dữ liệu lịch trình từ API**

- Xác nhận endpoint `/api/schedule` có tồn tại và trả về JSON dạng mảng, ví dụ `[["14:00", "Đón khách"]]`.
- Nếu API không dùng, điền lịch trực tiếp vào `weddingConfig.schedule`.

---

## 9. Ghi chú về kiểm thử

Các thay đổi giao diện và chức năng phía trình duyệt trong bản cập nhật này cần được kiểm tra lại trên website đã deploy, đặc biệt là phát nhạc thực tế trên điện thoại, chính sách autoplay của từng trình duyệt, bản đồ nhúng và API lịch trình. Những chức năng cần dịch vụ ngoài hoặc dữ liệu thật không thể xác nhận hoàn toàn chỉ bằng việc kiểm tra cú pháp tại máy.
