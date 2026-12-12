# Quiz đầu vào và kết quả đánh giá

Hai màn hình dùng API `/api/assessment` của PathWise-BE (xem `docs/assessment-module.md` bên BE).

## Màn hình

| Đường dẫn     | File                                        | Nội dung                                         |
| ------------- | ------------------------------------------- | ------------------------------------------------ |
| `/assessment` | `pages/assessment/AssessmentPage.tsx`       | Làm quiz, layout tập trung (không có thanh menu) |
| `/result`     | `pages/assessment/AssessmentResultPage.tsx` | Sơ đồ học tập: kết quả của lần làm gần nhất      |

Cả hai nằm sau `RequireAuth role="USER"` và `RequireProfile`: cần có hồ sơ học tập trước.

## Luồng làm quiz

1. Vào `/assessment` thì gọi `POST /assessment/start`. Nếu đang có phiên chưa xong và hồ sơ không đổi, BE trả lại đúng phiên đó với câu hỏi hiện tại, nên thoát ra rồi quay lại vẫn làm tiếp được (trong 24 giờ).
2. Mỗi câu gửi `POST /assessment/:id/answer` với `questionId` và `selectedIndex`. BE chọn câu kế tiếp và quyết định khi nào dừng, vì vậy FE chỉ biết "tối đa 30 câu", không biết tổng số câu thật.
3. Khi BE trả `status: COMPLETED` thì chuyển sang `/result`.
4. Câu trả lời đúng hay sai không được hiện ra cho người học; BE cũng không gửi đáp án đúng.
5. Lỗi `409` (phiên hết hạn, hoặc hồ sơ vừa đổi giữa chừng) hiện thông báo và nút "Làm lại quiz", bấm vào thì gọi `start` lại để mở phiên mới.

## Màn kết quả (Sơ đồ học tập)

- Lấy từ `GET /assessment/latest`; `404` nghĩa là chưa làm quiz, màn hình hiện lời mời làm quiz.
- Bố cục dashboard, đồ thị mở dần và gợi ý "Nên học tiếp": xem `docs/result-dashboard.md`.
- Chế độ "Danh sách" liệt kê kỹ năng theo trạng thái, kèm % câu đúng hoặc nhãn "Suy luận, không hỏi".
- Nút "Làm lại quiz" mở phiên mới.

Trang Lộ trình (vẫn là màn "đang xây dựng") có nút "Làm quiz đầu vào" để người dùng mới biết bước tiếp theo.
