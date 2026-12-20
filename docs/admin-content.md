# Quản trị nội dung (Bài tập, Câu hỏi, Người dùng)

Ba màn trong khu admin (`RequireAuth role="ADMIN"` + `AppShell`), nối với API `/api/admin/exercises`, `/api/admin/questions` và `/api/admin/users` của PathWise-BE. Theo mẫu các màn admin cũ: bảng, `Modal` cho form và xác nhận, toast cho kết quả. Về giao diện chung xem [`color-palette.md`](color-palette.md); về luyện tập của học viên xem [`practice.md`](practice.md).

| Màn        | Đường dẫn          | Nav             |
| ---------- | ------------------ | --------------- |
| Bài tập    | `/admin/exercises` | Bài tập         |
| Câu hỏi    | `/admin/questions` | Câu hỏi đầu vào |
| Người dùng | `/admin/users`     | Người dùng      |

Bài tập và câu hỏi gắn vào **kỹ năng**, không gắn thẳng vào hướng học. Cả hai màn bắt đầu bằng bộ chọn hướng học → kỹ năng (`components/admin/SkillPicker.tsx`, dùng `catalogService`).

## Bài tập

- **Danh sách** theo kỹ năng, gồm cả bản nháp: chip Nháp / Đã publish, độ khó, ngôn ngữ. Hàng có Sửa, Publish / Bỏ publish, Chạy thử, Xóa.
- **Form tạo/sửa** (`ExerciseFormModal`): tiêu đề, slug (kebab-case), đề bài Markdown có tab **Xem trước** (`react-markdown`, không bật HTML thô, không có bảng vì chưa cài `remark-gfm`), độ khó 1–5, ngôn ngữ (10 ngôn ngữ), code khởi tạo (`CodeEditor`), giới hạn thời gian / bộ nhớ, vị trí, Publish.
- **Test case** (`TestCaseEditor`): thêm, xóa, ẩn/hiện (mặc định ẩn), tối đa 50, mỗi trường tối đa 100000 ký tự. BE không có route sửa test case nên test đã lưu chỉ đọc (muốn đổi thì xóa rồi thêm lại). Khi sửa, các thay đổi test case được gửi lúc bấm Lưu theo thứ tự: thêm → cập nhật bài → xóa, để không có lúc nào bài đã publish thiếu test hiển thị.
- **Luật publish:** bài đã publish cần ít nhất một test case **hiển thị** (không ẩn). Ô Publish bị khóa khi chưa có test hiển thị, và Lưu bị chặn nếu bài đang publish mà (sau các thay đổi trong cùng lần lưu) không còn test hiển thị. Test mới thêm mặc định là ẩn nên nhớ bỏ chọn "Test ẩn".
- Không đổi được kỹ năng của bài tập đã tạo.

### Chạy thử (dry-run)

Nút **Chạy thử** mở `DryRunModal`: nhập lời giải mẫu (≤ 20000 ký tự), chạy qua **mọi** test case, kể cả test ẩn, không lưu bài nộp, chạy được cả bài nháp. Kết quả từng test có nhãn "Test ẩn", verdict, thời gian, bộ nhớ và input / mong đợi / thực tế. Gọi đồng bộ, có thể mất tới khoảng 30 giây (timeout dùng chung `SUBMIT_TIMEOUT_MS` của `practiceService`).

### Xuất / Nhập JSON

- **Xuất JSON (kỹ năng)** hoặc **(cả hướng học)** tải về mảng `ExerciseSeed` (`GET /admin/exercises/export`).
- **Nhập JSON** (`ImportExercisesModal`):
  1. Chọn tệp `.json` (mảng 1–200 phần tử; chấp nhận cả `{ "exercises": [...] }`).
  2. FE tự gọi `POST /admin/exercises/import?dryRun=true`: hiện "tạo mới X, cập nhật Y", hoặc danh sách lỗi `details.problems` (tối đa 100, chưa ghi gì).
  3. Nút **Xác nhận nhập** chỉ bật khi dry-run sạch; bấm thì gọi lại với `dryRun=false`. Chọn tệp khác sẽ chạy lại bước 2.
  - Upsert theo `slug`; test case của slug đã có bị **thay hết** bằng test case trong tệp. Kỹ năng nhận diện bằng `skillSlug`, bài đã publish cần ít nhất một test hiển thị.

## Câu hỏi đầu vào

Mỗi kỹ năng có tối đa **một câu hỏi cho mỗi độ khó 2 (dễ), 3 (vừa), 4 (khó)**. Màn hiện ba ô cố định: ô có câu thì hiện nội dung, các đáp án (đáp án đúng có chip "Đáp án đúng") và giải thích AI (chỉ đọc), kèm Sửa / Xóa; ô trống có nút Thêm.

- Form: nội dung ≤ 2000 ký tự, 2–6 đáp án khác nhau, không rỗng, mỗi đáp án ≤ 500 ký tự, chọn đáp án đúng bằng radio. Không đổi được kỹ năng và độ khó.
- Sửa gửi `PATCH` chỉ với trường đổi; `options` và `correctIndex` luôn đi cùng nhau. Sửa nội dung hoặc đáp án **xóa phần giải thích**, AI viết lại khi có người trả lời sai.

## Người dùng

Bảng có ô tìm (email hoặc tên người dùng), lọc theo quyền, phân trang 20 dòng. **Thăng quyền / Hạ quyền** mở hộp xác nhận. Nút của chính mình bị vô hiệu (so `publicId` với `useAuth().user`; BE vẫn trả 409 nếu bị lách).

Sau khi đổi quyền, BE thu hồi refresh token của người đó nên họ phải đăng nhập lại; access token cũ giữ quyền cũ tối đa 15 phút. Hộp xác nhận có ghi chú này.

## Lỗi

`shared/adminErrors.ts` (`toAdminMessage`) dịch các message BE đã biết, còn lại rơi về `toUserMessage`:

| Tình huống                                           | Mã  | Thông báo                               |
| ---------------------------------------------------- | --- | --------------------------------------- |
| Slug bài tập đã tồn tại                              | 409 | Hiện ở ô Slug                           |
| Xóa bài đã có bài nộp                                | 409 | Gợi ý bỏ publish                        |
| Xóa test case cuối của bài đã publish                | 409 | Gợi ý bỏ publish                        |
| Publish / chạy thử khi chưa có test case             | 400 | Cần ≥ 1 test case                       |
| Publish khi chưa có test hiển thị                    | 400 | Cần ≥ 1 test hiển thị                   |
| Xóa test hiển thị cuối của bài đã publish            | 409 | Thêm test hiển thị khác hoặc bỏ publish |
| Judge0 chưa chạy (`The code runner is unavailable…`) | 500 | Máy chấm không khả dụng                 |
| Câu hỏi trùng độ khó / đã có người trả lời khi xóa   | 409 | Thông báo tiếng Việt                    |
| Admin tự đổi quyền của mình                          | 409 | Không thể tự đổi quyền                  |

## Chạy thử cục bộ

Chạy BE từ nhánh `feat/frontend-web-exercises` (cho tới khi được merge), `npm run seed`, rồi `npm run dev` ở FE và đăng nhập tài khoản admin seed. Chạy thử bài tập cần Judge0; nếu chưa bật, màn Chạy thử báo "Máy chấm bài đang không khả dụng". Swagger của BE: `http://localhost:3000/docs`.

## Mã nguồn

- Trang: `pages/admin/AdminExercisesPage.tsx` (+ `ExerciseFormModal`, `DryRunModal`, `ImportExercisesModal`), `AdminQuestionsPage.tsx` (+ `QuestionFormModal`), `AdminUsersPage.tsx`. Trang Bài tập được `lazy` trong `App.tsx` vì kéo theo CodeMirror và bộ render Markdown.
- Dùng chung: `components/admin/SkillPicker.tsx`, `components/admin/TestCaseEditor.tsx`, `shared/adminErrors.ts`, các validator `kebabSlug`, `maxLength`, `optionalIntInRange` trong `shared/validators.ts`.
- Service + kiểu: `services/admin{Exercise,Question,User}Service.ts`, `types/admin{Exercise,Question,User}Types`.
- `CodeEditor` nhận cả 10 ngôn ngữ và tô màu theo ngôn ngữ (`components/code/languageSupport.ts`). JavaScript / TypeScript đi kèm sẵn; Python, Java, C/C++, Rust, PHP, Go và C# (`@codemirror/legacy-modes`) được nạp bằng dynamic import, chỉ tải khi chọn ngôn ngữ đó. Nạp lỗi thì editor vẫn dùng được như văn bản thường. Màn luyện tập của học viên dùng chung nên cũng được tô màu.
- CSS thêm cuối `styles/dashboard.css`, tiền tố `ac-` (chỉ dùng token nên dark mode chạy).
