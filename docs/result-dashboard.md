# Sơ đồ học tập (`/result`) và khung ứng dụng

## Khung ứng dụng (`components/layout/AppShell.tsx`)

- Sidebar bên trái: logo, các màn hình (có icon); chân sidebar là tranh đồi sương, rừng thông và con đường (`SideLandscape.tsx`, SVG vẽ tay theo tông Forest), dòng "Cố lên nhé!" (chỉ người học) và tài khoản trên nền xanh đậm. Cửa sổ thấp hơn 860px thì tranh cắt bớt phần trời, thấp hơn 680px thì ẩn tranh. Vùng nội dung chiếm hết phần còn lại của cửa sổ; `.page`/`.page-wide` bên trong không còn bị giới hạn 1120/1320px. Trang dạng cài đặt (`.page-narrow`, ví dụ Hồ sơ) chia hai cột từ 1200px.
- Dưới 900px sidebar ẩn, thay bằng thanh trên cùng (logo, avatar, đăng xuất) và một hàng tab cuộn ngang.
- Người học: Lộ trình học, Sơ đồ học tập (`/result`), Tiến độ, Hồ sơ. Admin: Hướng học, Skill graph, Tài liệu & câu hỏi, Thống kê.
- CSS ở `src/styles/dashboard.css` (tiền tố `dsh-` cho khung, `xg-` cho đồ thị, `rd-` cho trang kết quả), chỉ dùng token nên theme Forest tự áp màu. Class `.topnav*` cũ trong `pathwise.css` không còn được dùng.

## Bố cục trang

Từ trên xuống: ô tìm kỹ năng và nút "Làm lại quiz"; tiêu đề "Sơ đồ học tập" (phía sau có dải đồi mờ, `HeadHills.tsx`) với ngày làm, số câu, số kỹ năng và nút chuyển Đồ thị/Danh sách; hàng chú giải có số lượng mỗi trạng thái, nút mở rộng/thu gọn tất cả và thu phóng; một khung chung gồm đồ thị (trái) và chi tiết kỹ năng (phải); cuối cùng là "Nên học tiếp".

Theo nguyên tắc hạn chế card của taste-skill: chỉ có **một khung** (đồ thị + chi tiết), không có hộp lồng hộp. Tiêu đề, chú giải và "Nên học tiếp" nằm thẳng trên nền; danh sách trong khung chi tiết và chế độ Danh sách dùng hàng kẻ 1px thay cho ô.

## Đồ thị mở dần

Logic thuần ở `src/shared/graphExplore.ts`, vẽ ở `src/components/graph/ExplorerGraph.tsx` (SVG).

- **Lúc đầu chỉ vẽ kỹ năng nền tảng** (không có tiên quyết). Bấm vào một kỹ năng thì chọn nó và vẽ tiếp các kỹ năng học sau nó; nút tròn `+N`/`−` ở mép phải chỉ mở hoặc thu gọn nhánh.
- **Thứ tự ưu tiên: đã nắm > nắm một phần > chưa nắm** (rồi chưa đánh giá). Áp cho cột đầu, cho các kỹ năng con của mỗi nhánh, và cho thứ tự hiện dần khi vẽ.
- Cột của một kỹ năng là đường dài nhất từ gốc trong phần đang vẽ, nên các cột liền nhau. Mỗi kỹ năng đặt gần ngang hàng với các kỹ năng cha đang vẽ, chồng lấn thì đẩy xuống.
- Một kỹ năng có nhiều tiên quyết chỉ nối đường từ những kỹ năng cha đã được mở; danh sách đủ tiên quyết nằm ở khung chi tiết.
- Tìm kiếm (không phân biệt dấu) hoặc bấm một kỹ năng trong khung chi tiết/"Nên học tiếp": mở một chuỗi tiên quyết từ gốc tới kỹ năng đó (`pathTo`), chọn nó và cuộn tới.
- Bàn phím: mỗi kỹ năng và mỗi nút `+N` là một nút (Enter/Space). Khi bật giảm chuyển động, node và đường nối hiện ngay, không vẽ dần.

## Khung chi tiết

Tên, chip trạng thái, mục tiêu, suy luận; ý nghĩa của trạng thái với lộ trình; độ khó (1-2 Dễ, 3 Trung bình, 4-5 Khó) và thời lượng từ skill graph; % câu đúng nếu kỹ năng được hỏi; danh sách "Cần học trước" và "Mở ra sau khi học xong" (bấm để nhảy tới); nút vẽ tiếp/thu gọn nhánh. Khi chưa chọn gì: hướng dẫn ngắn và các kỹ năng mục tiêu.

## Nên học tiếp

`nextSkills()`: kỹ năng chưa nắm (hoặc nắm một phần) mà mọi tiên quyết đều đã nắm. Ưu tiên kỹ năng dẫn tới kỹ năng mục tiêu, rồi kỹ năng nắm một phần (học khoảng nửa thời gian), rồi dễ hơn và ngắn hơn. Tối đa 4. Đây là gợi ý tính ở FE từ kết quả quiz, không phải lộ trình do BE sinh; nút "Xem toàn bộ lộ trình" dẫn tới `/roadmap`.

## Kiểm tra đã làm

- `npm run lint` và `npm run build` qua.
- Xem bằng Chrome headless với một tài khoản test có kết quả quiz (Backend Web) ở 1620x900, 1920x1080, 1024x768 và 390x844: mở dần từng nhánh, mở rộng tất cả, vừa khung, tìm "auth" (mở chuỗi tiên quyết và cuộn tới), chế độ Danh sách; không tràn ngang ở 390px. Trang Hồ sơ, Skill graph và Thống kê của admin trong khung mới.

## Còn lại

- Khi "Mở rộng tất cả", đồ thị đầy đủ vẫn nhiều đường chéo (giống bản cũ); luồng mở dần là cách xem chính.
- Chưa thử trên thiết bị thật và trình đọc màn hình.
- Màn quiz (`/assessment`) và onboarding vẫn là layout tập trung, cột hẹp, không nằm trong khung sidebar.

## Lộ trình học (`/roadmap`) và Tiến độ (`/progress`)

Hai màn tách nhau: **Lộ trình chỉ nói về lộ trình, Tiến độ nói về tiến độ.** Logic (sinh, tạo lại, tick, quota, lỗi) của Hạ giữ nguyên; chỉ phần hiển thị đổi. CSS tiền tố `rp-` (lộ trình) và `pg-` (tiến độ) trong `dashboard.css`.

**Lộ trình** (`RoadmapPage.tsx`): đầu trang `.rd-head` (icon, câu giải thích của lộ trình, dải đồi mờ, nút "Xem tiến độ" và "Lịch sử"), một dòng nút "Tạo lại lộ trình" kèm "Còn 2/3 lượt tạo hôm nay.", rồi một khung duy nhất:

- **Cột trái, con đường các tuần** (`RoadmapTimeline.tsx`, dính khi cuộn): mỗi tuần là một trạm (xong: nút xanh có tick, tuần này: có vòng sáng, chậm: nâu đất, sắp tới: viền xám); dưới tên tuần chỉ có % (và "Tuần này"/"Đang chậm" khi cần). Bàn phím: một điểm Tab, mũi tên, Home/End.
- **Cột phải**: tên tuần, ngày, trạng thái, % và tổng giờ, rồi từng mục học (ô tick tròn, tên, thời lượng, tối đa 3 tài liệu).
- Tuần hiện ra đầu tiên là tuần sớm nhất còn chậm, nếu không có thì tuần này. Dưới 900px các tuần thành một hàng cuộn ngang.
- Lộ trình cũ (`/roadmap/history/:id`) dùng cùng khung, chỉ xem.

**Tiến độ** (`pages/progress/`, dữ liệu từ `GET /roadmap/active` và `/roadmap/active/progress`, không cần sửa BE): % lớn kèm thanh và chip đúng hạn/chậm; bốn số (kỹ năng xong, tuần hiện tại, ngày dự kiến xong, hạn và còn bao nhiêu ngày); biểu đồ cột phần trăm từng tuần (xanh: xong, đen: tuần này, nâu: đang chậm); "Cần học tiếp" (mục chưa tick của các tuần đã đến, cũ nhất trước; nếu không trễ thì các mục sắp tới); "Kỹ năng" (đang học và đã xong). Ngày dự kiến xong = ngày kết thúc tuần cuối cộng số tuần đang chậm (ước tính, tính ở FE trong `progressStats.ts`). Chưa có lộ trình thì hiện lời mời đến `/roadmap`.

## Ít chữ, chữ to

Nguyên tắc cho mọi màn trong ứng dụng: mỗi màn một việc chính, bỏ câu giải thích mà tiêu đề hoặc số đã nói rồi, bỏ nhãn nhỏ phía trên tiêu đề (`PageHead` không còn hiện `eyebrow`), không có chữ dưới 15px (chip 14px, trong `dashboard.css`).

## Skill graph của admin (`/admin/graph`)

Không còn đồ thị chằng chịt và form hai ô chọn. Trang làm việc theo **tiêu điểm**: chọn một kỹ năng rồi sửa những gì nó cần và những gì nó mở ra.

- **Hướng học** là một hàng nút (thay cho ô chọn). Bên trái là danh sách kỹ năng của hướng chia theo tầng (Nền tảng, Cấp 2, Cấp 3…), có ô tìm không phân biệt dấu; mỗi dòng ghi số kỹ năng cần học trước và số kỹ năng mở ra, kỹ năng chưa có quan hệ nào được đánh dấu "trống".
- **Sửa quan hệ**: kỹ năng được chọn nằm giữa; bên trái là các kỹ năng cần học trước, bên phải là các kỹ năng nó mở ra, nối bằng đường cong có mũi tên. Dấu × bên mỗi kỹ năng bỏ quan hệ ngay; ô "+ Thêm" ở mỗi bên thêm ngay khi chọn. Bấm vào tên một kỹ năng bên cạnh để chuyển tiêu điểm sang nó.
- **Chặn vòng lặp ngay trong danh sách chọn** (`graph/graphEdit.ts`): không đưa ra chính kỹ năng, kỹ năng đã có quan hệ, hay kỹ năng mà thêm vào sẽ tạo vòng. BE vẫn kiểm tra và lỗi 409/400/404 vẫn có thông báo như cũ.
- Chưa chọn gì: ba số (kỹ năng, quan hệ, chưa có quan hệ) và danh sách "Nên xem trước" là các kỹ năng chưa có quan hệ nào.
- **Toàn cảnh**: toàn bộ graph của hướng, vẽ bằng cùng đồ thị mở dần của trang Sơ đồ học tập (không có dấu trạng thái), có thu phóng. Bấm một kỹ năng thì **đường đi của nó nổi lên** (mọi kỹ năng nó cần và mọi kỹ năng cần nó, nét đậm, viền đậm) còn phần còn lại mờ đi (node 28%, đường 22%); nhánh đó cũng được mở ra nếu đang thu gọn. Bấm "Sửa quan hệ" để sang chế độ sửa kỹ năng đang chọn.
- Dưới 760px ba cột xếp dọc, ẩn đường nối.
- Đã thử trên DB thật: thêm một quan hệ rồi xóa lại (8 → 9 → 8 kỹ năng quanh NestJS), danh sách chọn không đưa ra kỹ năng đi sau (Authentication) cho mục "cần học trước".

## Chế độ sáng / tối

- **Mặt trời trong tranh núi ở chân sidebar là nút bật/tắt**: ban ngày là mặt trời vàng có quầng sáng và các tia nắng toả ra (chậm xoay, nhấp nháy nhẹ); bấm vào thì mặt trời lặn, hiện trăng lưỡi liềm và sao, cả app chuyển sang giao diện tối. Bấm lại để về sáng. Trên điện thoại (không có tranh) có nút mặt trời/mặt trăng cạnh avatar ở thanh trên. Mặt trời/trăng là nút có `aria-pressed` và nhãn "Chuyển sang chế độ tối/sáng", dùng được bằng Enter/Space.
- **Lưu lựa chọn** trong `localStorage` (khoá `pathwise-theme`, mặc định sáng) qua `src/shared/theme.ts` và hook `useTheme`. Khi chuyển, màu chuyển mượt trong 0,4 giây (tắt nếu bật giảm chuyển động).
- **Phạm vi**: `ThemeScope` đặt `data-theme="dark"` lên `<html>` ở mọi màn hình có chế độ tối: khung ứng dụng (`AppShell`), quiz, onboarding, trang chủ và các trang đăng nhập/đăng ký/quên mật khẩu. Trang không có sidebar thì có nút `ThemeToggle` tròn (mặt trời/trăng): ở thanh menu của trang chủ (trên điện thoại nằm trong menu bên), và cạnh "Về trang chủ" ở trang đăng nhập. `theme-color` của trình duyệt đổi theo.
- **Trang chủ** có token riêng `--pwl-*`, được khai báo lại dưới `html[data-theme="dark"] .pwl`; khung hero, avatar và nút chính có bản tối riêng. **Trang đăng nhập**: ảnh bàn làm việc được phủ lớp tối (biến `--as-bg-image`), khung trắng thành khung xanh đêm; cách căn khung với khe giữa cốc bút và đồng hồ không đổi.
- **Bảng màu tối** ở `src/styles/theme-dark.css` (nền #0f1713, bề mặt #16211b, primary xanh sage nhạt #d9e7d2 chữ tối, nâu đất sáng #c8a583 cho "nắm một phần"): khai báo lại cùng các token của theme Forest, rồi vá những màu mà CSS cũ viết cứng (chip, cảnh báo, nền modal, toast, chữ trắng trên nền primary). Màu của tranh núi là biến `--ls-*` trên `.dsh-foot` để dùng chung một bản vẽ cho cả hai chế độ.
- Đã xem ở chế độ tối: Sơ đồ học tập (đồ thị, chi tiết, danh sách), Lộ trình (và hộp thoại tạo lại), Hồ sơ, quiz, admin (Hướng học, Kỹ năng, Skill graph, Tài liệu, Thống kê), điện thoại 390px.

## Trang Kỹ năng của admin: sắp xếp (`/admin/skills`)

Bấm tiêu đề cột **Kỹ năng**, **Hướng học**, **Độ khó** hoặc **Giờ** để sắp xếp: lần đầu tăng dần (A-Z, thấp đến cao), bấm lại thì giảm dần (Z-A, cao đến thấp), cột đang sắp xếp có mũi tên và `aria-sort`. Cùng giá trị thì xếp theo tên. BE chỉ trả 20 dòng một trang và không có tham số sắp xếp, nên trang tải toàn bộ kết quả của bộ lọc (100 dòng một lần gọi) rồi sắp xếp và chia trang ở FE; nhờ vậy sắp xếp đúng trên mọi trang, không chỉ trang đang xem. Tìm kiếm và lọc theo hướng vẫn do BE làm. Đã thử trên 100 kỹ năng thật: độ khó tăng dần từ 1 ở trang 1 đến 5 ở trang 5, giảm dần thì ngược lại.
