import type { NormalizedApiError } from "../types/commonTypes";
import { toUserMessage } from "./apiErrorMessages";

/** Vietnamese sentence for a failed practice request (mostly submitting). */
export const toPracticeMessage = (error: NormalizedApiError): string => {
  if (error.statusCode === 429) {
    return "Bạn nộp quá nhanh (tối đa 10 lần mỗi phút). Hãy chờ khoảng 1 phút rồi thử lại.";
  }
  if (
    error.statusCode >= 500 ||
    error.message === "The code runner is unavailable"
  ) {
    return "Máy chấm bài đang không khả dụng. Hãy thử lại sau ít phút.";
  }
  if (
    error.statusCode === 400 &&
    error.message === "exercise does not belong to the roadmap item skill"
  ) {
    return "Bài tập này không thuộc kỹ năng của mục lộ trình đã chọn.";
  }
  if (error.statusCode === 404) {
    return "Không tìm thấy bài tập hoặc mục lộ trình này.";
  }
  return toUserMessage(error);
};

/** Vietnamese sentence for a failed "ask the AI why it failed" request. */
export const toHintMessage = (error: NormalizedApiError): string => {
  if (error.statusCode === 400) {
    return "Bài nộp này đã đạt hết test, không cần gợi ý.";
  }
  if (error.statusCode === 404) return "Không tìm thấy bài nộp này.";
  if (error.statusCode >= 500) {
    return "Trợ lý AI đang không khả dụng. Hãy thử lại sau ít phút.";
  }
  return toUserMessage(error);
};
