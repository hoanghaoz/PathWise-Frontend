// Shapes of PathWise-BE /api/assessment endpoints.
import type { ResultSource, SkillStatus } from "../../shared/skillGraph";

export type AssessmentStatus = "IN_PROGRESS" | "COMPLETED" | "EXPIRED";

/** The correct answer is never sent: the server checks it. */
export interface AssessmentQuestion {
  publicId: string;
  content: string;
  options: string[];
  skill: { publicId: string; slug: string; name: string };
}

export interface AssessmentStep {
  sessionId: string;
  status: AssessmentStatus;
  expiresAt: string;
  /** Questions answered so far. */
  answered: number;
  /** Upper bound only: most quizzes end earlier. */
  maxQuestions: number;
  /** `null` once the quiz is finished. */
  question: AssessmentQuestion | null;
}

export interface SubmitAnswerRequest {
  questionId: string;
  /** Index into the question's `options`. */
  selectedIndex: number;
}

export interface AnswerOutcome {
  correct: boolean;
  step: AssessmentStep;
}

export interface SkillResult {
  skillPublicId: string;
  slug: string;
  name: string;
  status: SkillStatus;
  /** INFERRED = worked out from the graph, the learner was not asked. */
  source: ResultSource;
  /** Share of right answers for the skill (0-100); null when not asked. */
  score: number | null;
}

export interface AssessmentResult {
  sessionId: string;
  completedAt: string;
  questionsAsked: number;
  summary: { mastered: number; partial: number; notMastered: number };
  skills: SkillResult[];
}
