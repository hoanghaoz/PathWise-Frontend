import type { NormalizedApiError } from "../types/commonTypes";
import { toUserMessage } from "./apiErrorMessages";

/**
 * Backend wording (PathWise-BE practice, question and user modules) -> the
 * Vietnamese copy of the admin screens. The text must match the backend
 * exactly; anything not listed falls back to `toUserMessage`.
 */
const MESSAGES: Record<string, string> = {
  // Users
  "You can not change your own role": "Bạn không thể tự đổi quyền của mình.",
  "User not found": "Không tìm thấy người dùng này.",
  // Exercises
  "An exercise with this slug already exists":
    "Slug này đã được bài tập khác dùng.",
  "This exercise has submissions and can not be deleted":
    "Bài tập đã có bài nộp nên không xóa được. Hãy bỏ publish để ẩn nó.",
  "An exercise needs at least one test case before it can be published":
    "Cần ít nhất một test case trước khi publish bài tập.",
  "A published exercise needs at least one test case; unpublish it first":
    "Không xóa được test case cuối của bài đã publish. Hãy bỏ publish trước.",
  "An exercise needs at least one visible (not hidden) test case before it can be published":
    "Cần ít nhất một test case hiển thị (không ẩn) trước khi publish bài tập.",
  "A published exercise needs at least one visible test case; unpublish it first":
    "Không xóa được test case hiển thị cuối cùng của bài đã publish. Hãy thêm test hiển thị khác hoặc bỏ publish trước.",
  "Add at least one test case before trying the exercise":
    "Bài tập chưa có test case nào để chạy thử.",
  "The code runner is unavailable, please try again":
    "Máy chấm bài đang không khả dụng. Hãy kiểm tra Judge0 rồi thử lại.",
  "Exercise not found": "Không tìm thấy bài tập này.",
  "Test case not found": "Không tìm thấy test case này.",
  "Skill not found": "Không tìm thấy kỹ năng này.",
  "Direction not found": "Không tìm thấy hướng học này.",
  "Pass exactly one of skillPublicId and directionPublicId":
    "Hãy chọn một kỹ năng hoặc một hướng học để xuất.",
  // Questions
  "This skill already has a question at this difficulty":
    "Kỹ năng này đã có câu hỏi ở độ khó này.",
  "This question has been answered in assessments and can not be deleted":
    "Câu hỏi đã có người trả lời trong bài đánh giá nên không xóa được.",
  "Question not found": "Không tìm thấy câu hỏi này.",
  "Options must be different": "Các đáp án phải khác nhau.",
  "correctIndex must point at one of the options":
    "Đáp án đúng phải là một trong các đáp án.",
};

/** Message for a failed admin call, in Vietnamese. */
export const toAdminMessage = (error: NormalizedApiError): string => {
  if (Object.hasOwn(MESSAGES, error.message)) return MESSAGES[error.message];
  return toUserMessage(error);
};
