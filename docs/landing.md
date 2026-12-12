# Trang chủ (landing)

Trang `/` cho khách và người đã đăng nhập. Thiết kế riêng (nền be, xanh rêu, nâu đất; font Mona Sans), tách khỏi design system navy/mint của các màn hình trong ứng dụng.

## Cấu trúc

| File                                    | Vai trò                                                                                      |
| --------------------------------------- | -------------------------------------------------------------------------------------------- |
| `src/pages/landing/LandingPage.tsx`     | Khung trang: header, 5 section, footer, thanh hành động trên điện thoại                      |
| `src/pages/landing/landingContent.ts`   | Toàn bộ chữ và dữ liệu minh họa (tuần, câu hỏi quiz, node của graph, FAQ)                    |
| `src/pages/landing/RoadmapWindow.tsx`   | Cửa sổ lộ trình ở hero: tick hoàn thành, thanh tiến độ, chip "Đúng hạn" chạy một lần khi tải |
| `src/pages/landing/QuizFrame.tsx`       | Danh sách kỹ năng cạnh câu hỏi đang trả lời; đáp án được chọn khi cuộn tới                   |
| `src/pages/landing/LandingGraph.tsx`    | Skill graph minh họa tới mục tiêu Authentication & JWT                                       |
| `src/pages/landing/LettersAssemble.tsx` | Câu "AI không chọn kỹ năng": các chữ bay vào khi cuộn                                        |
| `src/styles/landing.css`                | CSS của trang, mọi selector nằm dưới `.pwl`                                                  |

Các section: hero (`#lo-trinh`), quiz (`#danh-gia`), skill graph (`#graph`), nguyên tắc (`#nguyen-tac`), hỏi đáp (`#hoi-dap`), cuối trang (`#contact`).

## Quy ước

- **Dữ liệu minh họa, không lấy từ API.** Tên kỹ năng, số giờ, tài liệu và câu hỏi là dòng thật của nội dung Backend Web đã seed, hiển thị như một người học mẫu. Đổi nội dung ở `landingContent.ts`, không sửa trong JSX.
- **CSS riêng, có phạm vi.** `landing.css` không đụng tới `pathwise.css` hay `pathwise-polish.css`. Mọi rule bắt đầu bằng `.pwl`; khi một class cần ghi đè `.pwl h2`, `.pwl p`... hãy viết `.pwl .tên-class` để đủ độ ưu tiên.
- **Chuyển động** dùng framer-motion và chỉ chạy một lần (không lặp vô hạn). Khi người dùng bật giảm chuyển động (`prefers-reduced-motion`), mọi hình hiện ngay ở trạng thái hoàn chỉnh, chữ trong `LettersAssemble` là tiêu đề thường.
- **Font** Mona Sans và Geist Mono tải từ Google Fonts bằng `@import` đầu `landing.css`.
- **Nút hành động chính** đọc `useAuth`: khách thấy "Bắt đầu miễn phí" (tới `/register`), người đã đăng nhập thấy "Mở lộ trình của tôi" / "Vào ứng dụng" (tới `homePathFor(role)`). Trên điện thoại, thanh hành động cố định ở chân trang chỉ hiện khi nút ở hero đã cuộn khỏi màn hình và nút cuối trang chưa hiện.

## Kiểm tra đã làm

- `npm run lint` và `npm run build` qua.
- Xem trên Chrome ở 1440px: tất cả section, menu thả xuống, cuộn tới section (focus vào tiêu đề), 4 nút CTA tới `/register`, không có lỗi console của ứng dụng.
- Xem ở 390px bằng ảnh chụp từng màn hình: không tràn ngang, danh sách kỹ năng của quiz ẩn, graph dùng bố cục dọc.

## Còn lại

- Chưa xem trên thiết bị thật; chưa kiểm tra menu bên (sheet) trên điện thoại bằng thao tác thật.
- CSS cũ của trang chủ (`.lp-*`, `.hero`, `.steps-rail`... trong `pathwise.css`) và `heroGraph.ts` không còn được dùng bởi trang này; chưa xóa để tránh xung đột với nhánh khác cùng sửa trang chủ.
- framer-motion lần đầu được đưa vào ứng dụng (bundle JS khoảng +47 kB gzip). Có thể tách trang chủ bằng `React.lazy` nếu cần giảm bundle của các màn hình khác.
