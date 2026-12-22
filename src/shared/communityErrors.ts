import type { NormalizedApiError } from "../types/commonTypes";
import { toUserMessage } from "./apiErrorMessages";

export type CommunityAction = "ask" | "answer" | "other";

/** `details.retryAfterSeconds` of a 429, when the backend sent a sane one. */
const retryAfterSeconds = (error: NormalizedApiError): number | null => {
  const details = error.details;
  if (typeof details !== "object" || details === null) return null;
  const value = (details as { retryAfterSeconds?: unknown }).retryAfterSeconds;
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
};

const waitText = (seconds: number | null): string => {
  if (seconds === null) return "sau ít phút";
  const minutes = Math.ceil(seconds / 60);
  return minutes <= 1 ? "sau khoảng 1 phút" : `sau khoảng ${minutes} phút`;
};

/** Vietnamese sentence for a failed community request. */
export const toCommunityMessage = (
  error: NormalizedApiError,
  action: CommunityAction = "other",
): string => {
  if (error.statusCode === 429) {
    const limit =
      action === "ask"
        ? "Bạn đã đặt tối đa 10 câu hỏi trong một giờ."
        : action === "answer"
          ? "Bạn đã trả lời tối đa 30 lần trong một giờ."
          : "Bạn thao tác quá nhanh.";
    return `${limit} Hãy thử lại ${waitText(retryAfterSeconds(error))}.`;
  }
  if (
    error.statusCode === 400 &&
    /submission|attachment/i.test(error.message)
  ) {
    return "Bài nộp đính kèm phải là bài chưa đạt của bạn, thuộc đúng kỹ năng này.";
  }
  if (error.statusCode === 403) {
    return "Bạn không có quyền thực hiện thao tác này.";
  }
  if (error.statusCode === 404) {
    return "Không tìm thấy nội dung này, có thể nó đã bị xóa hoặc ẩn.";
  }
  return toUserMessage(error);
};
