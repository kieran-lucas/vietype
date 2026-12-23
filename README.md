# ViệtKý — Ứng dụng Đánh giá Tốc độ Gõ Tiếng Việt

**ViệtKý** là ứng dụng đo tốc độ gõ và phân tích hiệu suất cá nhân được thiết kế chuyên biệt cho tiếng Việt, tuân thủ nguyên tắc **Swiss Typography** (International Typographic Style), hỗ trợ trực tiếp các bộ gõ hệ điều hành (Telex, VNI) và hoạt động hoàn toàn cục bộ trên trình duyệt không cần backend.

---

## Tính năng chính

- **4 chế độ kiểm tra đầy đủ**:
  - **Theo thời gian**: 15s, 30s, 60s, 120s và thời lượng tùy chỉnh (5–600s). Đồng hồ chỉ bắt đầu khi nhập ký tự đầu tiên và chốt kết quả chính xác tại thời điểm hết giờ.
  - **Theo số từ**: 10, 25, 50, 100 từ và số từ tùy chỉnh (5–300 từ).
  - **Đoạn văn**: 24 đoạn văn tiếng Việt tự nhiên thuộc 8 chủ đề và 3 độ khó (Dễ, Vừa, Khó), hỗ trợ chọn bài cụ thể hoặc sinh ngẫu nhiên.
  - **Văn bản tự nhập**: Trình soạn thảo tách biệt với ô gõ kiểm tra, kiểm tra hợp lệ (rỗng, quá ngắn, quá dài > 3.000 ký tự, ký tự điều khiển không hợp lệ).
- **Thư viện nội dung tiếng Việt cục bộ**: 286 từ/cụm từ, 64 câu tự nhiên và 24 đoạn văn gốc trải đều 8 chủ đề (*Đời sống, Công nghệ, Khoa học, Thiên nhiên, Văn hóa, Du lịch, Giáo dục, Xã hội*), hỗ trợ bộ sinh giả ngẫu nhiên có seed (`Mulberry32`) và bật/tắt độc lập **Dấu câu**, **Chữ hoa**, **Chữ số**.
- **Tương thích bộ gõ tiếng Việt (Telex / VNI)**: Dùng `<textarea>` thực của trình duyệt làm nguồn dữ liệu duy nhất, chuẩn hóa **Unicode NFC**, tách cụm ký tự hiển thị bằng `Intl.Segmenter` (có fallback chuẩn regex dấu kết hợp), xử lý đầy đủ `compositionstart`/`compositionupdate`/`compositionend` và cả thay thế không phát sự kiện composition.
- **Kết quả & Phân tích cá nhân**: Biểu đồ SVG tương tác theo thời gian (WPM, Raw WPM, lỗi), trang **Thống kê** với bộ lọc thời gian/chế độ/độ khó/thời lượng, trang **Lịch sử** có sắp xếp, chi tiết bài, kỷ lục cá nhân độc lập theo từng cấu hình chuẩn, sao lưu & khôi phục JSON có kiểm tra lược đồ.
- **Thành tích & Mục tiêu tuần**: Hệ thống cột mốc dựa hoàn toàn trên kết quả thực tế cùng mục tiêu 7 ngày có thể tùy chỉnh.
- **Trải nghiệm gõ mượt mà & tập trung**: Con trỏ mượt gia tốc GPU (vạch dọc / khối trong suốt / gạch chân), chỉ re-render từng từ đang thay đổi (`React.memo` + tách sẵn grapheme), thanh tiến độ mảnh, tự động làm mờ thanh điều khiển khi đang gõ và lớp phủ rõ ràng khi tạm rời vùng nhập.
- **Luyện tập từ hay gõ sai**: Ghi nhận tự động các từ gõ sai sau mỗi bài và tổng hợp danh sách từ sai nhiều nhất trong trang **Thống kê**; nhấn **Luyện các từ này** để tạo ngay bài luyện tập lặp có xáo trộn.
- **Bền vững bộ nhớ cục bộ**: Tự động nén chuỗi mẫu biểu đồ và lược bỏ mẫu cũ nếu `localStorage` gần đầy (luôn giữ lại toàn bộ chỉ số tổng kết), hỗ trợ phân trang bảng lịch sử và xóa an toàn có xác nhận 2 bước.
- **Phím tắt**: `Tab` (hoặc `Esc`, `Alt+R`) làm lại bài ngay lập tức; chỉ cần bắt đầu gõ là ô nhập tự nhận tiêu điểm. `Tab` chỉ reset khi con trỏ ở vùng gõ, nên điều hướng bàn phím ở nơi khác vẫn hoạt động bình thường.
- **Ngoại tuyến hoàn toàn**: Phông chữ Be Vietnam Pro được đóng gói cục bộ (`@fontsource`), không gọi mạng; bản desktop áp dụng Content-Security-Policy chặt, chỉ cho phép một cửa sổ, tự động ghi nhớ kích thước/vị trí cửa sổ (kiểm tra màn hình hợp lệ), tránh nháy trắng lúc mở (`ready-to-show`), hỗ trợ `F11` (toàn màn hình) và `Ctrl +/-/0` (thu phóng).
- **Ghi nhớ cấu hình bài kiểm tra**: Thời lượng, số từ, chủ đề và các tùy chọn Dấu câu/Chữ hoa/Chữ số được lưu lại cho lần sau.
- **Thành tích đáng tin cậy**: Chỉ các bài tối thiểu 5 giây và 30 ký tự mới mở khóa cột mốc tốc độ/chính xác/ổn định.
- **Cài đặt & Cá nhân hóa**: Giao diện Sáng / Tối / Theo hệ thống, cỡ chữ, mật độ dòng, kiểu con trỏ (vạch dọc, khối, gạch chân), âm thanh Web Audio nhẹ (tắt mặc định), giảm chuyển động, chế độ & độ khó mặc định.

---

## Cài đặt & Lệnh phát triển

Yêu cầu: Node.js `>= 20` và npm `>= 10`.

```bash
# Cài đặt phụ thuộc
npm install

# Chạy máy chủ phát triển cục bộ (http://localhost:5173)
npm run dev

# Kiểm tra kiểu TypeScript (strict mode)
npm run typecheck

# Chạy toàn bộ kiểm thử tự động (Vitest + Testing Library)
npm test

# Biên dịch bản production web (thư mục dist/)
npm run build

# Xem trước bản production cục bộ
npm run preview

# Chạy ứng dụng desktop (Electron)
npm run desktop:start

# Build ứng dụng desktop Windows (.exe portable trong thư mục release/)
npm run desktop:build
```

### Triển khai tĩnh (Static Hosting)

Sau khi chạy `npm run build`, toàn bộ ứng dụng tĩnh nằm trong thư mục `dist/`. Bạn có thể triển khai trực tiếp lên Cloudflare Pages, Vercel, Netlify, GitHub Pages hoặc bất kỳ máy chủ tệp tĩnh nào mà không cần cấu hình backend hay biến môi trường.

---

## Kiến trúc dự án

```text
src/
├── types/          # Định nghĩa kiểu dữ liệu miền (typing, records, settings, goals)
├── engine/         # Lõi thuần TypeScript (không phụ thuộc React)
│   ├── unicode.ts           # Chuẩn hóa Unicode NFC & tách grapheme (Intl.Segmenter + fallback)
│   ├── alignment.ts         # Căn chỉnh cấp từ & Wagner-Fischer cấp grapheme
│   ├── scoring.ts           # Tính WPM, Raw WPM, CPM, Accuracy, Consistency, ComparabilityKey
│   ├── testStateMachine.ts  # Xác thực đầu vào, điều kiện hoàn thành, bộ đếm đơn điệu performance.now()
│   └── session.ts           # Máy trạng thái idle -> running -> completed & xử lý vòng đời IME
├── content/        # Thư viện từ, câu, đoạn văn tiếng Việt & bộ sinh có seed (prng.ts)
├── analytics/      # Tổng hợp thống kê, bộ lọc, kỷ lục cá nhân, thành tích & mục tiêu tuần
├── storage/        # Lưu trữ localStorage có phiên bản (v1), phục hồi lỗi, xuất/nhập JSON
├── audio/          # Tổng hợp âm thanh phím nhẹ qua Web Audio API (0 phụ thuộc mạng)
├── styles/         # Design tokens Swiss Typography (sáng/tối) & CSS hệ thống
└── components/     # Header, TypingView, ResultsView, AnalyticsView, HistoryView, AchievementsView, SettingsView, Charts
```

---

## Quy chuẩn tính điểm chính xác

Mọi phép đo sử dụng số **cụm ký tự hiển thị (grapheme)** sau khi chuẩn hóa **Unicode NFC**, với quy ước chuẩn 5 ký tự = 1 từ:

- $T$: Thời gian hoạt động thực tế tính bằng phút (đo bằng `performance.now()`, tránh trôi đồng hồ từ `setInterval`).
- $C$: Số cụm ký tự khớp chính xác trong vùng văn bản đã thực hiện.
- $R$: Tổng số cụm ký tự trong văn bản cuối cùng đã gõ (không phải số lần nhấn phím vật lý).
- $E$: Tổng số lỗi (thay thế + thừa + thiếu) tính bằng căn chỉnh theo từng từ để một lỗi thừa/thiếu không làm lệch các từ tiếp theo.

Công thức:
- **WPM** $= \frac{C}{5 \times T}$
- **Raw WPM** $= \frac{R}{5 \times T}$
- **CPM** $= \frac{C}{T}$
- **Độ chính xác (%)** $= \frac{C}{C + E} \times 100$
- **Độ ổn định (%)** $= \text{clamp}((1 - CV) \times 100,\; 0,\; 100)$, trong đó $CV = \sigma / \mu$ là hệ số biến thiên của tốc độ từng giây (trả về `—` khi có ít hơn 3 giây dữ liệu).

**Quy tắc biên & lỗi:**
- Không phạt các từ tương lai chưa gõ khi hết giờ.
- Từ cuối cùng chưa gõ xong khi hết giờ chỉ được đánh giá trên phần đã gõ.
- Ký tự thiếu trong các từ đã chốt (đã qua khoảng trắng) được tính là lỗi thiếu.
- Khi hết giờ, kết quả được đóng băng ngay lập tức; văn bản phát sinh sau mốc hết giờ (kể cả `compositionend` muộn) không làm thay đổi kết quả đã chốt.

---

## Tương thích bộ gõ tiếng Việt

- Không chặn phím Latin, không tự tái tạo bộ gõ Telex/VNI bên trong ứng dụng.
- Sử dụng `<textarea>` thật để bộ gõ hệ điều hành (Windows Vietnamese Telex/VNI, UniKey, EVKey, macOS Telex/VNI, IBus/Fcitx trên Linux) hoạt động nguyên bản.
- Từ đang gõ được giữ ở trạng thái **tạm thời (provisional)** để cho phép thay thế ký tự và đổi dấu mà không ghi nhận lỗi sai tạm thời hay kết thúc bài sớm.
- Đã kiểm thử tự động với cả dạng Unicode dựng sẵn (NFC) và tổ hợp (NFD) cho các cụm từ: *tiếng Việt, trường đại học, người Việt Nam, Nguyễn, những, tưởng tượng, nghiên cứu, chuyển đổi, quốc tế, Trần Anh Đức*, cùng các tổ hợp chữ hoa, dấu câu, chữ số và phím Backspace.

---

## Giới hạn đã biết & Các bước kiểm tra thủ công cần thiết

1. **Kiểm tra trên bộ gõ hệ điều hành thực tế**: Các bài kiểm thử tự động mô phỏng sự kiện `composition*` và thay thế chuỗi trực tiếp, nhưng không thể thay thế hoàn toàn việc gõ thực tế bằng Windows Telex/VNI, UniKey, EVKey và macOS Telex/VNI trên Chrome/Edge/Firefox/Safari.
2. **Kiểm tra trực quan trình duyệt**: Môi trường chạy hiện tại không có Chrome remote debugging (`DevToolsActivePort`) nên chưa chụp/kiểm tra trực quan trực tiếp trên Chrome; khuyến nghị chạy `npm run dev` và xác minh thủ công trên các khung hình Desktop (1440px), Tablet (820px) và Mobile (390px).
3. **Lỗi đã sửa trong cùng một từ chưa chốt**: Vì ứng dụng không theo dõi phím vật lý thô (để tránh xung đột bộ gõ tiếng Việt), những lỗi người dùng gõ sai rồi xóa ngay bằng Backspace bên trong từ đang gõ trước khi sang từ mới sẽ không được tính vào tổng số lỗi cuối cùng.
