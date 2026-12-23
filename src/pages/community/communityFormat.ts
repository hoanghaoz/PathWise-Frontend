import type { Verdict } from "../../types/practiceTypes";
import { VERDICT_LABELS } from "../practice/practiceFormat";

/** 0.8 -> "80%". */
export const percent = (ratio: number): string =>
  `${Math.round(Math.min(Math.max(ratio, 0), 1) * 100)}%`;

/** Verdict labels of practice; an unknown verdict is shown as sent. */
export const verdictLabel = (verdict: string): string =>
  Object.hasOwn(VERDICT_LABELS, verdict)
    ? VERDICT_LABELS[verdict as Verdict]
    : verdict;

const STATUS_NAMES: Record<string, string> = {
  PASSED: "Đạt",
  FAILED: "Chưa đạt",
  ERROR: "Lỗi biên dịch",
};

/** Submission status in Vietnamese; unknown values are shown as sent. */
export const submissionStatusLabel = (status: string): string =>
  Object.hasOwn(STATUS_NAMES, status) ? STATUS_NAMES[status] : status;
