# Auth UI — PathWise Frontend

Giao diện đăng nhập/đăng ký/khôi phục mật khẩu, khung app và màn Hồ sơ. Giao diện bám theo bản thiết kế (`Giao-diện-Pathwise`), còn dữ liệu nối với API auth của PathWise-BE (`PathWise-BE/docs/auth-module.md`).

## Chạy thử

```bash
cp .env.example .env              # VITE_API_BASE_URL=http://localhost:3000/api
npm ci
npm run dev                       # http://localhost:5173
```

Backend phải chạy ở cổng 3000. CORS của backend đã cho phép `http://localhost:5173`.

## Màn hình

| Route                                               | Màn                                                                | API                                                                                                 |
| :-------------------------------------------------- | :----------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| `/`                                                 | Landing (hero + skill graph minh họa, 4 bước, nguyên tắc, CTA)     | —                                                                                                   |
| `/login`                                            | Đăng nhập bằng email **hoặc** tên đăng nhập                        | `POST /auth/login`                                                                                  |
| `/register`                                         | Đăng ký, rồi chuyển sang nhập mã xác nhận email                    | `POST /auth/register`                                                                               |
| `/verify-email`                                     | Nhập mã 6 số gửi qua email, xong tự đăng nhập                      | `POST /auth/verify-email`, `POST /auth/resend-verification`                                         |
| `/forgot-password`                                  | Gửi mã đặt lại mật khẩu về email                                   | `POST /auth/forgot-password`                                                                        |
| `/reset-password`                                   | Nhập mã + mật khẩu mới                                             | `POST /auth/reset-password`                                                                         |
| `/profile`                                          | Thông tin tài khoản, đổi mật khẩu bằng mã gửi qua email, đăng xuất | `GET /auth/me`, `POST /auth/change-password/otp`, `POST /auth/change-password`, `POST /auth/logout` |
| `/roadmap`, `/progress`, `/result`                  | Trang chờ: backend chưa có API                                     | —                                                                                                   |
| `/admin/content`                                    | Bảng quản lý tài liệu: tìm, lọc, thêm, sửa, xóa, cảnh báo thiếu ô  | `GET/POST/PATCH/DELETE /admin/resources`, `GET /admin/resources/coverage-gaps`                      |
| `/admin/directions`, `/admin/graph`, `/admin/stats` | Trang chờ cho Admin                                                | —                                                                                                   |

Bốn màn đầu (đăng nhập, đăng ký, quên và đặt lại mật khẩu) dùng chung `AuthLayout` kiểu chia đôi: bên trái là khung ảnh (`src/assets/auth-desk.webp`, cắt vào chiếc màn hình) kèm câu giới thiệu, bên phải là form; ảnh bàn làm việc đó cũng là nền của cả trang. Dưới 900px khung ảnh được ẩn và form nằm trên nền ảnh. CSS ở `src/styles/auth-split.css` (các class `.as-*`). Ô mật khẩu có nút hiện/ẩn (`FormField`). Dòng "Chưa có tài khoản? Đăng ký" thay cho hai tab cũ; chưa có "Ghi nhớ đăng nhập" và đăng nhập bằng Google vì backend chưa hỗ trợ.

Khác bản thiết kế, có chủ đích:

- Ô "Họ và tên" thay bằng **Tên đăng nhập**, vì DB có `username` mà không có cột tên.
- Bỏ khung "tài khoản dùng thử", vì đó là phần riêng của prototype.
- Thiết kế chưa có màn quên/đặt lại mật khẩu, nên hai màn này được dựng cùng bố cục thẻ của màn đăng nhập.

## Cấu trúc

```
src/
├── styles/pathwise.css       # CSS gốc của thiết kế, chép nguyên (đừng sửa tay)
├── styles/od-layout.css      # layout primitives (.od-stack, .od-row…) của thiết kế
├── index.css                 # Tailwind (không preflight) + 2 file trên + token
├── App.tsx                   # Toàn bộ route
├── services/
│   ├── tokenStorage.ts       # access/refresh token trong localStorage
│   ├── api.ts                # axios: gắn Bearer, tự refresh khi 401
│   └── authService.ts        # các hàm gọi /api/auth
├── contexts/
│   ├── ToastProvider.tsx     # toast theo style .toast của thiết kế
│   └── AuthProvider.tsx      # user hiện tại, login/logout/changePassword
├── hooks/
│   ├── useForm.ts            # state + validate form theo hành vi của thiết kế
│   ├── useCountdown.ts       # đếm ngược giây (gửi lại mã)
│   └── usePageTitle.ts       # đặt <title>, focus vào h1 khi đổi trang
├── shared/
│   ├── validators.ts         # rule khớp DTO của backend
│   ├── apiErrorMessages.ts   # dịch message của backend sang tiếng Việt
│   ├── handleApiError.ts     # AxiosError → { statusCode, code, message, fieldErrors }
│   ├── skillGraph.ts         # xếp tầng skill graph (port từ graphSVG)
│   ├── routes.ts             # đường dẫn + trang chủ theo role
│   └── cx.ts                 # ghép className (xem lưu ý bên dưới)
├── components/
│   ├── layout/               # AppShell (menu ngang), AuthLayout, SkipLink
│   ├── routing/              # RequireAuth (đúng role), GuestOnly
│   ├── form/                 # FormField, FormAlert, SubmitButton
│   ├── graph/                # SkillGraph (SVG), GraphLegend
│   └── Brand, Mascot, Icon, PageHead, EmptyState
└── pages/                    # landing, auth/*, profile, ComingSoonPage
```

## Các luồng

**Mở app / F5.** Nếu `localStorage` có token, `AuthProvider` gọi `GET /auth/me`. Trong lúc chờ, `RequireAuth` hiện "Đang tải phiên đăng nhập…".

- Thành công: lưu `user`.
- Thất bại: xóa token, trạng thái thành `guest`.

**Đăng nhập.** Các bước:

1. `useForm` validate phía client: một lỗi thì focus vào ô đó; từ 2 lỗi trở lên thì hiện hộp "Có N mục cần sửa".
2. `login()` lưu token và `user`.
3. `GuestOnly` thấy đã có user, chuyển về trang người dùng định vào trước đó, hoặc trang chủ theo role (`/roadmap` cho USER, `/admin/graph` cho ADMIN).

Lỗi từ server được dịch qua `toUserMessage`. Sau 5 lần đăng nhập trong 1 phút, backend trả 429 và form hiện "Bạn đã thử đăng nhập quá nhiều lần…".

**Đăng ký.** Các bước:

1. `POST /register`. Nếu email hoặc username đã có, lỗi hiện ngay dưới ô tương ứng.
2. Chuyển sang `/verify-email` (email truyền qua `location.state`). Backend đã gửi mã 6 số; nút "Gửi lại mã" đếm ngược 60 giây.
3. Nhập mã → `POST /verify-email`. Đúng thì `AuthProvider.verifyEmail` lưu token và đặt `user`, `GuestOnly` đưa vào app (trang nào cũng không tự `navigate` sau khi đăng nhập). Sai thì lỗi hiện ngay dưới ô mã.

**Đăng nhập khi chưa xác nhận email.** Mật khẩu đúng nhưng backend trả 403 `Email is not verified` (và gửi một mã mới) → `LoginPage` chuyển sang `/verify-email`. Đăng nhập bằng email thì email được điền sẵn; đăng nhập bằng username thì màn xác nhận hỏi thêm email. Đăng ký lại email chưa xác nhận là hợp lệ: backend thay username và mật khẩu rồi gửi mã mới.

**Access token hết hạn (15 phút).** Interceptor trong `api.ts` xử lý:

1. Request nhận 401 thì gọi `/auth/refresh` **một lần**. Mọi request đang lỗi cùng lúc dùng chung lượt refresh này, vì backend chỉ cho mỗi refresh token dùng một lần.
2. Lưu cặp token mới rồi gửi lại request ban đầu.
3. Nếu refresh cũng lỗi: xóa token và phát sự kiện `pathwise:session-expired`. `AuthProvider` nhận sự kiện, xóa user và hiện toast; `RequireAuth` đưa người dùng về `/login`.

**Quên mật khẩu.**

1. `/forgot-password` nhập email. Backend luôn trả 200, nên màn hình luôn chuyển sang `/reset-password` và không xác nhận tài khoản có tồn tại hay không.
2. `/reset-password` có ô mã 6 số, mật khẩu mới và nhập lại. Mở thẳng trang (không qua bước 1) thì có thêm ô email. "Gửi lại mã" gọi lại `forgot-password`. Mã sai hiện ngay dưới ô mã.
3. Đặt mật khẩu mới xong thì chuyển về `/login`. Link trong email đã bỏ; lúc dev (chưa có `BREVO_API_KEY`) mã nằm trong log backend.

**Đổi mật khẩu (Hồ sơ).** Bấm "Gửi mã" (`POST /change-password/otp`, mã gửi tới email của tài khoản; nút đếm ngược theo `details.retryAfterSeconds` nếu backend trả 429), nhập mã cùng mật khẩu hiện tại và mật khẩu mới. Backend thu hồi mọi phiên khác và trả cặp token mới; FE lưu cặp đó nên thiết bị đang dùng vẫn giữ phiên.

**Mã xác nhận (chung cho 3 luồng).** Ô mã dùng `inputMode="numeric"`, `autoComplete="one-time-code"`, tối đa 6 ký tự, class `.input-otp`. `ResendCodeButton` (kèm `useCountdown`) lo việc đếm ngược và thông báo lỗi. Mã hết hạn sau 10 phút và chỉ được thử 5 lần; chi tiết ở `PathWise-BE/docs/auth-module.md` mục 4.9.

**Đăng xuất.** Xóa token trên máy trước, rồi gọi `POST /auth/logout` để thu hồi refresh token. Nếu lời gọi này lỗi thì bỏ qua.

## Lưu ý khi code tiếp

- Dùng class của thiết kế (`.btn`, `.field`, `.card`, `.page`…) cho UI; Tailwind chỉ dùng cho vài chỉnh nhỏ. Tailwind được nạp **không có preflight** để không phá CSS gốc.
- **Không** viết ``className={`a${cond ? " b" : ""}`}``. Plugin `prettier-plugin-tailwindcss` sẽ cắt mất dấu cách và dính hai class vào nhau. Hãy dùng `cx("a", cond && "b")`.
- Token nằm trong `localStorage`, nên đừng render HTML không tin cậy (`dangerouslySetInnerHTML`).
- Thêm màn mới có API: tạo `services/xxxService.ts`, dùng `handleApiError` + `toUserMessage`, rồi thay `ComingSoonPage` trong `App.tsx`.

## Tinh chỉnh giao diện (UI polish)

- Mọi chỉnh sửa hình thức nằm trong `src/styles/pathwise-polish.css`, nạp **sau** `pathwise.css` (cùng độ ưu tiên, file sau thắng). Không sửa `pathwise.css`: đó là bản chép nguyên từ thiết kế.
- Thêm bề nổi (`.card-raised`, `--shadow-1/2`) cho thứ có thể thao tác hoặc là trọng tâm màn hình; chuyển động chỉ bằng CSS và nằm trong `prefers-reduced-motion: no-preference`.
- Skill graph ở hero landing hiện dần theo tầng một lần (`SkillGraph reveal`). Chỉ animate `opacity`, vì `transform` của node đang dùng để đặt vị trí.
- `SkillGraph` còn có `selected` / `onSelect` (chọn node, làm mờ phần không liên quan, bàn phím Enter/Space) và `naturalSize` (vẽ đúng cỡ pixel, cuộn ngang) cho trang admin.
- Trạng thái đang tải dùng `components/Skeleton.tsx` thay cho chữ "Đang tải…".

### Chuyển động

- **Vào trang:** `AppShell` bọc nội dung bằng `<div key={pathname} className="route-enter">`, nên mỗi lần đổi route các khối của `.page` trồi lên lần lượt. Trang không nằm trong `AppShell` (auth, onboarding, landing) tự có hiệu ứng vào bằng CSS.
- **Thanh gạch dưới menu:** `AppShell` đo link đang chọn và ghi `--ink-x` / `--ink-w` lên `<nav>`; CSS (`.tn-ink`) trượt thanh này giữa các link. Không dùng React state.
- **Bấm nút:** `.btn` co nhẹ khi bấm và bật lại có độ nảy; vệt mực tròn lan ra từ chỗ chạm. `shared/pressOrigin.ts` (gọi ở `main.tsx`) ghi `--px` / `--py` để vệt mực xuất phát đúng vị trí con trỏ. Vệt mực dùng `@property --r` để chỉ animate bán kính, tâm không bị nội suy.
- **Chọn:** thẻ hướng học và ô kỹ năng "nảy" một lần khi được chọn; toast có animation thoát (`.leaving`).
- Toàn bộ chuyển động nằm trong `prefers-reduced-motion: no-preference`; khi giảm chuyển động chỉ còn đổi màu/viền.
