# Trang thống kê của admin

Màn hình `/admin/stats` (`pages/admin/AdminStatisticsPage.tsx`), chỉ đọc, dùng API `/api/admin/statistics/*` của PathWise-BE (định nghĩa từng số liệu nằm ở `docs/statistics-module.md` bên BE). Nằm sau `RequireAuth role="ADMIN"`; người dùng thường bị chặn.

## Bốn khối số liệu

| Khối                            | API                          | Hiển thị                                                                                                                                     |
| ------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Tổng quan                       | `GET /overview`              | Số người dùng, số lộ trình đã sinh (tính cả bản đã lưu trữ), số lộ trình đang hoạt động                                                      |
| Còn cập nhật tiến độ sau 2 tuần | `GET /retention`             | Một con số phần trăm, thanh tiến độ chuyển xanh khi đạt chỉ tiêu 50%, và ghi chú "x/y người đủ 14 ngày". Khi chưa ai đủ 14 ngày thì hiện "—" |
| Hướng học phổ biến              | `GET /directions`            | Thanh ngang theo số hồ sơ và tỉ lệ của từng hướng; hướng chưa ai chọn vẫn hiện 0%                                                            |
| Kỹ năng hay bị bỏ dở            | `GET /stuck-skills?limit=10` | Bảng: kỹ năng, số người được xếp học, số người bị trễ, thanh tỉ lệ bỏ dở                                                                     |

## Cách hoạt động

- Mỗi khối tải riêng bằng `useLoad`, nên một API lỗi chỉ làm khối đó báo lỗi và có nút "Thử lại", các khối khác vẫn hiện.
- Nút "Tải lại số liệu" ở đầu trang tải lại cả bốn khối.
- Thanh tỉ lệ là phần tử `role="progressbar"` có `aria-valuenow` và nhãn, nên trình đọc màn hình đọc được.
- Các số về lộ trình bằng 0 cho đến khi tính năng Roadmap tạo được lộ trình.
