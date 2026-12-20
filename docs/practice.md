# Luyện tập code (Practice)

Màn hình `/practice/:skillSlug` cho người học viết code (JavaScript/TypeScript) cho từng kỹ năng, nộp để backend chấm và xem kết quả từng test. Khi đạt hết bài của kỹ năng, backend tự đánh dấu mục lộ trình là xong.

Thiết kế: `docs/superpowers/specs/2026-12-12-practice-exercises-design.md`.

## Luồng

1. Ở `/roadmap`, mỗi mục có nút **Luyện tập** nếu kỹ năng có bài (`useHasExercises` gọi `GET /practice/skills/:slug/exercises`, nhớ kết quả theo kỹ năng trong phiên). Nút ẩn khi lộ trình đang bị khoá (đang tạo mới hoặc là lộ trình cũ).
2. Nút dẫn tới `/practice/<skillSlug>?item=<publicId của mục>`. Bài đang chọn nằm trên URL (`&exercise=<publicId>`); không có thì chọn bài đầu tiên chưa đạt.
3. Trang tải đề (`GET /practice/exercises/:publicId`) và lịch sử nộp (`GET .../submissions`). Trình soạn code bắt đầu từ code của lần nộp gần nhất, hoặc `starterCode`.
4. **Chạy và chấm** gửi `POST .../submissions` với `roadmapItemId` lấy từ `?item=` (không có thì không gửi). Request đồng bộ, 1–30 giây, timeout 45 giây; nút bị khoá khi đang chờ.
5. Kết quả: test mẫu hiện kết quả của bạn cạnh kết quả mong đợi, test ẩn chỉ hiện đạt/chưa đạt kèm verdict. `status: "ERROR"` là lỗi biên dịch.
6. Với bài nộp `FAILED`/`ERROR`, nút **Hỏi AI vì sao sai** gọi `POST /practice/submissions/:publicId/hint` (không body, timeout 60 giây, nút khoá khi đang chờ). Kết quả `{ diagnosis, hints[1-3], nextStep }` hiện thành đoạn chẩn đoán, danh sách gợi ý mở dần từng cái (càng sau càng cụ thể) và khung "Thử tiếp". Backend sinh gợi ý một lần rồi lưu: hỏi lại trả đúng gợi ý cũ, và `Submission.hint` trong lịch sử nộp đã có sẵn nên nạp lại bài nộp cũ hiện gợi ý ngay, không hiện nút. Lỗi: 400 (bài đã đạt), 404, 500 (AI lỗi, nút đổi thành "Thử lại"); xem `toHintMessage`.
7. Nếu `roadmapItemCompleted: true`, trang báo "Hoàn thành kỹ năng". `/roadmap` tải lại dữ liệu mỗi lần mở nên mục đã xong khi quay về; không cần gọi `PATCH /roadmap/items/:id/status`.

## Lỗi khi nộp bài (`shared/practiceErrors.ts`)

| Mã  | Ý nghĩa                                                         | Thông báo                                                 |
| --- | --------------------------------------------------------------- | --------------------------------------------------------- |
| 400 | code rỗng/quá 20000 ký tự, hoặc bài không thuộc kỹ năng của mục | báo theo từng trường / "Bài tập này không thuộc kỹ năng…" |
| 404 | không có bài hoặc mục lộ trình                                  | "Không tìm thấy bài tập hoặc mục lộ trình này."           |
| 429 | quá 10 lần nộp mỗi phút                                         | "Bạn nộp quá nhanh… chờ khoảng 1 phút"                    |
| 500 | máy chấm (Judge0) không chạy                                    | "Máy chấm bài đang không khả dụng…"                       |

Code của người học được giữ nguyên khi có lỗi.

## Chạy thử cục bộ

Backend (PathWise-BE) cần bản có module practice (PR #17, nội dung bài ở PR #18, có thể chưa merge):

```bash
git checkout feat/frontend-web-exercises
npx prisma migrate dev
npm run seed
docker compose -f docker-compose.judge0.yml up -d   # cần judge0.conf, xem docs/practice-module.md của backend
# đặt JUDGE0_URL trong .env của backend
```

Judge0 không chạy thì nộp bài trả 500 "The code runner is unavailable". Swagger: http://localhost:3000/docs (tag `practice`).

## Mã nguồn

- `services/practiceService.ts` (`askHint`), `types/practiceTypes`, `shared/practiceErrors.ts`
- `pages/practice/`: `PracticePage`, `ExercisePicker`, `ExerciseStatement`, `SubmissionResult`, `SubmissionHint`, `SubmissionHistory`
- `components/code/`: `CodeEditor` (CodeMirror 6) và `LazyCodeEditor`; trang và trình soạn code được tải theo yêu cầu nên các trang khác không nặng thêm
- `hooks/useHasExercises.ts`
- Style: phần `pr-` cuối `styles/dashboard.css`
