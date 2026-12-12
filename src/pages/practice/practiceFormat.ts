import type { Verdict } from "../../types/practiceTypes";

export const VERDICT_LABELS: Record<Verdict, string> = {
  ACCEPTED: "Đúng",
  WRONG_ANSWER: "Sai kết quả",
  TIME_LIMIT: "Quá thời gian",
  RUNTIME_ERROR: "Lỗi khi chạy",
  COMPILE_ERROR: "Lỗi biên dịch",
};

const DIFFICULTY_NAMES = ["Rất dễ", "Dễ", "Vừa", "Khó", "Rất khó"];

/** "Dễ (2/5)" for a 1-5 difficulty. */
export const difficultyLabel = (difficulty: number): string => {
  const name = DIFFICULTY_NAMES[difficulty - 1] ?? "Chưa rõ";
  return `${name} (${difficulty}/5)`;
};
