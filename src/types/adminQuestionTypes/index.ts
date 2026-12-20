// Shapes of PathWise-BE /api/admin/questions (entry assessment questions).
// Each skill has at most one question per difficulty 2, 3 and 4.

export const QUESTION_DIFFICULTIES = [2, 3, 4] as const;
export type QuestionDifficulty = (typeof QUESTION_DIFFICULTIES)[number];

export const QUESTION_DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
  2: "Dễ",
  3: "Vừa",
  4: "Khó",
};

export const QUESTION_LIMITS = {
  content: 2000,
  option: 500,
  minOptions: 2,
  maxOptions: 6,
} as const;

export interface AdminQuestion {
  publicId: string;
  skillPublicId: string;
  skillSlug: string;
  content: string;
  options: string[];
  correctIndex: number;
  difficulty: number;
  /** Written by the AI after someone answers wrong; null until then. */
  explanation: string | null;
}

export interface CreateQuestionRequest {
  skillPublicId: string;
  content: string;
  options: string[];
  correctIndex: number;
  difficulty: QuestionDifficulty;
}

/**
 * Skill and difficulty cannot change. `options` and `correctIndex` are checked
 * together; sending only `correctIndex` picks another of the current options.
 */
export interface UpdateQuestionRequest {
  content?: string;
  options?: string[];
  correctIndex?: number;
}
