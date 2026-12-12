# Màn hình luyện tập code (Practice) — thiết kế

Ngày: 2026-12-12. Trạng thái: chờ duyệt.

## Mục đích

Người học đang đi theo lộ trình (roadmap). Với mỗi kỹ năng frontend có bài tập, họ cần luyện bằng cách viết code, nộp, và xem code chạy đúng hay sai ở từng test. Khi đã đạt hết bài của một kỹ năng, backend tự tick mục lộ trình đó là DONE. Màn hình này là phần giao diện cho API `practice` của PathWise-BE (PR #17, #18; chưa merge).

## Mục tiêu

- Từ lộ trình, bấm "Luyện tập" ở một kỹ năng để vào trang luyện tập.
- Chọn bài (mặc định bài đầu tiên chưa đạt), đọc đề (Markdown, tiếng Việt), thấy test mẫu.
- Viết code trong trình soạn code (CodeMirror 6, tô màu JS/TS), nộp và xem kết quả từng test.
- Xem lại 20 lần nộp gần nhất, khôi phục code của một lần nộp.
- Khi backend trả `roadmapItemCompleted: true`, báo "Hoàn thành kỹ năng"; quay lại lộ trình thì mục đã DONE.

## Không làm (non-goals)

- Màn hình admin quản lý bài tập (`/api/admin/exercises`) — để sau.
- Gọi `PATCH /roadmap/items/:id/status` khi nộp bài (backend tự làm).
- Chạy code ngay trên trình duyệt; mọi việc chấm bài do backend/Judge0.
- Hỗ trợ ngôn ngữ ngoài JAVASCRIPT/TYPESCRIPT.
- Kho state chung giữa lộ trình và luyện tập.

## Ràng buộc

- Backend chưa merge; không test được end to end cho tới khi PR #17/#18 merge và Judge0 chạy. Dựng theo hợp đồng API, xử lý sẵn lỗi 500 "The code runner is unavailable".
- Nộp bài đồng bộ, 1–30 s: request timeout ≥ 40 s, khoá nút Chạy khi đang chờ.
- Giới hạn 10 lần nộp/phút: lỗi 429 hiện đếm ngược/thông báo chờ.
- Test ẩn không có input/expected: chỉ hiện "Test ẩn #n: đạt/chưa đạt + verdict".
- Quy ước repo (CLAUDE.md): UI tiếng Việt, `import type`, không enum, `cx()` cho className, màu qua token (chạy được cả dark mode), restyle chỉ trong `pathwise-polish.css`/`dashboard.css`/`theme-forest.css`, không sửa `pathwise.css`, motion trong `prefers-reduced-motion: no-preference`, ít card, form qua `useForm` nếu cần.
- Tailwind không có preflight; dùng class design system (`.btn`, `.chip`…) là chính.

## Các hướng đã cân nhắc

- **A. Trang riêng `/practice/:skillSlug` (chọn).** Đủ chỗ cho đề, editor, kết quả; gần như không đụng `RoadmapPage`. Đổi lại người học rời trang lộ trình. Lộ trình dùng `useLoad("roadmap")` nên tự tải lại khi mở lại → mục DONE hiện đúng, không cần state chung.
- B. Cửa sổ nổi trên trang lộ trình: quá chật, kém trên điện thoại.
- C. Trang riêng + kho state chung: nhiều sửa đổi cho lợi ích nhỏ.

## Thiết kế

**Route:** `ROUTES.practice = "/practice/:skillSlug"`, helper `practicePath(skillSlug, roadmapItemId?)` (item qua query `?item=<publicId>`). Nằm trong `AppShell`, sau `RequireAuth role="USER"` và `RequireProfile`. Bài đang chọn nằm trên URL: `&exercise=<publicId>`.

**Điểm vào:** `RoadmapItemRow` thêm nút "Luyện tập" cho mỗi mục. Chỉ hiện khi danh sách bài của skill không rỗng; kiểm tra bằng `GET /practice/skills/:slug/exercises` (nạp lười, cache theo slug trong phiên để không gọi lặp). Hàng đã DONE vẫn cho luyện lại.

**Dịch vụ & kiểu:** `services/practiceService.ts` (4 endpoint, dùng `api`, `timeout: 45000` riêng cho submit), `types/practiceTypes` (theo hợp đồng: `ExerciseSummary`, `ExerciseDetail`, `Submission`, `CaseResult`, `Verdict`, `SubmitOutcome`). Lỗi qua `handleApiError` + `toUserMessage`; thêm bản dịch cho "exercise does not belong to the roadmap item skill", "The code runner is unavailable" và 429 riêng cho nộp bài.

**Trang `PracticePage`:**

- Đầu trang: tên kỹ năng, checklist "2/3 bài đạt", chọn bài (danh sách bài kèm độ khó và dấu đạt).
- Trái: đề bài (`react-markdown`, không cho HTML thô), test mẫu (input/expected), số test ẩn (`totalCases - visibleCases.length`).
- Phải: `CodeEditor` + nút "Chạy và chấm" + khu kết quả; tab "Lịch sử" liệt kê lần nộp, bấm để nạp lại code vào editor.
- Trên màn hẹp: xếp một cột (đề → editor → kết quả).
- Editor khởi tạo bằng code của lần nộp gần nhất nếu có, không thì `starterCode`. Nút "Đặt lại về mẫu".
- Khoá nút khi đang chờ, hiện trạng thái chờ ("Đang chấm, có thể mất tới 30 giây…").

**Kết quả:** tóm tắt `passedCount/totalCount` theo `status` (PASSED/FAILED/ERROR=lỗi biên dịch). Test hiển thị: test mẫu có output thực tế cạnh expected + `message` trong khối code; test ẩn chỉ đạt/chưa đạt + verdict (nhãn tiếng Việt cho 5 verdict). Thời gian/bộ nhớ nếu có.

**Hoàn thành:** nếu `roadmapItemCompleted` → thông báo "Hoàn thành kỹ năng" kèm nút về lộ trình; cập nhật dấu đạt của bài trong danh sách tại chỗ.

**Trình soạn code:** CodeMirror 6 (`@codemirror/*`, `@lezer`), JS hoặc TS theo `language`, nạp lười (`React.lazy`) cùng route nên các trang khác không nặng thêm; theme theo `data-theme` sáng/tối; Tab thụt lề; có nhãn truy cập (aria-label) và hướng dẫn thoát focus bằng bàn phím.

**Lỗi:** 404 (kỹ năng/bài không có) → trạng thái trống có nút quay lại; 400 → thông báo theo `fieldErrors` (ví dụ code quá 20000 ký tự, kiểm tra phía client trước); 429 → khoá nút kèm thông báo chờ ~1 phút; 500 → "Máy chấm bài đang không khả dụng" + nút thử lại; mất mạng → thông báo chung.

**Tài liệu:** thêm `docs/practice.md` (tiếng Việt) mô tả luồng, API, cách test cục bộ (Judge0).

## Việc để người dựng quyết định

- Tên class CSS (`pr-` prefix) và bố cục chi tiết, theo style của `dashboard.css`.
- Thư viện Markdown cụ thể (`react-markdown` đã chọn; plugin tối thiểu).
- Cách cache danh sách bài theo slug (gợi ý: module-level `Map` hoặc hook nhỏ).
- Có thêm unit test hay không: repo không có test runner, nên kiểm bằng `npm run lint`, `npm run build` và chạy thử bằng tay khi backend sẵn sàng.

## Các lựa chọn mình tự quyết (để bạn kiểm)

1. Trang nằm trong `AppShell` (có thanh bên) thay vì toàn màn hình như bài đánh giá.
2. Bài chọn và item lộ trình nằm trên URL (query), để F5 và chia sẻ link vẫn đúng.
3. Nút "Luyện tập" ẩn khi skill không có bài; kiểm tra bằng một request mỗi skill, cache theo phiên.
4. Dùng `react-markdown` cho đề bài.
5. Timeout nộp bài 45 s (hợp đồng yêu cầu ≥ 40 s).
