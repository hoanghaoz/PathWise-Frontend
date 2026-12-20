# PathWise Frontend

Giao diện web của PathWise, nền tảng gợi ý lộ trình học lập trình cá nhân hoá. Người học làm quiz đầu vào, nhận lộ trình theo hướng học đã chọn, luyện code cho từng kỹ năng và theo dõi tiến độ. Quản trị viên quản lý hướng học, kỹ năng, câu hỏi, bài tập và người dùng. Toàn bộ nội dung giao diện bằng tiếng Việt.

Dữ liệu lấy từ backend **PathWise-BE** (REST API, mặc định `http://localhost:3000/api`).

## Công nghệ

- React 19, TypeScript (strict), Vite
- react-router-dom v7
- axios (token Bearer, tự làm mới khi gặp 401)
- CodeMirror 6 cho trình soạn code ở màn luyện tập
- CSS thuần theo design system của dự án; Tailwind v4 chỉ để chỉnh nhỏ

## Chạy cục bộ

Cần Node 24 trở lên và backend PathWise-BE đang chạy ở cổng 3000.

```bash
cp .env.example .env     # VITE_API_BASE_URL=http://localhost:3000/api
npm ci
npm run dev              # http://localhost:5173
```

Cổng dev được cố định là `5173` (`strictPort`) vì CORS của backend chỉ cho phép `http://localhost:5173`; nếu cổng bận thì lệnh sẽ báo lỗi thay vì đổi cổng.

Các biến `VITE_*` được đóng gói vào bundle lúc build, không đọc lúc chạy. Đổi môi trường thì phải build lại.

## Lệnh

| Lệnh              | Tác dụng                                  |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Chạy server phát triển                    |
| `npm run build`   | Kiểm tra kiểu (`tsc -b`) rồi `vite build` |
| `npm run preview` | Xem bản build                             |
| `npm run lint`    | ESLint                                    |

Dự án chưa có test runner. CI (`.github/workflows/ci.yml`) chạy `npm ci`, `lint` và `build` trên Node 24.

## Các màn hình

| Đường dẫn                                                    | Mô tả                                                                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `/`                                                          | Trang chủ                                                                    |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Đăng nhập, đăng ký, khôi phục mật khẩu                                       |
| `/onboarding`                                                | Tạo hồ sơ học tập (chọn hướng và kỹ năng mục tiêu)                           |
| `/assessment`                                                | Quiz đầu vào                                                                 |
| `/roadmap`, `/roadmap/history`                               | Lộ trình hiện tại và các lộ trình cũ                                         |
| `/practice/:skillSlug`                                       | Luyện code, nộp bài chấm tự động, hỏi AI khi sai                             |
| `/progress`, `/result`                                       | Tiến độ và sơ đồ học tập                                                     |
| `/profile`                                                   | Hồ sơ cá nhân                                                                |
| `/admin/*`                                                   | Hướng học, kỹ năng, đồ thị, nội dung, thống kê, bài tập, câu hỏi, người dùng |

Mọi đường dẫn nằm trong `src/shared/routes.ts`; các route được khai báo ở `src/App.tsx`. Màn nào backend chưa có API thì hiện `ComingSoonPage`.

## Cấu trúc thư mục

```
src/
  components/   thành phần dùng chung (khung ứng dụng, soạn code, modal, toast…)
  contexts/     AuthProvider, LearningProfileProvider
  hooks/        useLoad, useForm, usePageTitle…
  pages/        mỗi thư mục là một nhóm màn hình
  services/     gọi API (api.ts là axios dùng chung)
  shared/       routes, xử lý lỗi, validator, tiện ích
  styles/       CSS (pathwise.css giữ nguyên bản gốc, chỉnh trong theme-forest.css, dashboard.css)
  types/        kiểu dữ liệu theo từng API
docs/           tài liệu từng tính năng (tiếng Việt)
```

## Tài liệu

- [`docs/auth-ui.md`](docs/auth-ui.md): đăng nhập, phiên đăng nhập, khung ứng dụng
- [`docs/learning-profile.md`](docs/learning-profile.md): hồ sơ học tập và skill graph
- [`docs/assessment.md`](docs/assessment.md): quiz đầu vào và kết quả
- [`docs/practice.md`](docs/practice.md): luyện tập code và gợi ý từ AI
- [`docs/result-dashboard.md`](docs/result-dashboard.md): sơ đồ học tập `/result`
- [`docs/admin-content.md`](docs/admin-content.md), [`docs/statistics.md`](docs/statistics.md): khu quản trị
- [`docs/landing.md`](docs/landing.md): trang chủ
- [`docs/color-palette.md`](docs/color-palette.md): bảng màu và quy ước giao diện

## Quy trình Git

- Nhánh có tiền tố `feature/`, `fix/`, `docs/` hoặc `chore/`; không push thẳng vào `main`, đi qua Pull Request.
- Commit theo Conventional Commits: `<type>: <mô tả>` với type là `feat|fix|docs|style|refactor|perf|test|chore`, mô tả từ 10 ký tự (hook `commit-msg` của commitlint kiểm tra).
- Hook `pre-commit` chạy eslint `--fix` và prettier trên các file đã stage.

Hướng dẫn chi tiết cho Claude Code nằm trong [`CLAUDE.md`](CLAUDE.md).
