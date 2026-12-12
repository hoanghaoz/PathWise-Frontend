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

/** LLM-written comments on a finished quiz. Always present (never null). */
export interface AssessmentFeedback {
  summary: string;
  /** At most 5. */
  strengths: string[];
  /** At most 5, root skills first. */
  weaknesses: string[];
  advice: string;
}

export interface AssessmentResult {
  sessionId: string;
  completedAt: string;
  questionsAsked: number;
  summary: { mastered: number; partial: number; notMastered: number };
  skills: SkillResult[];
  feedback: AssessmentFeedback;
}

/** One wrong answer of a finished quiz, with the right one revealed. */
export interface ReviewedAnswer {
  question: AssessmentQuestion;
  /** Index into `question.options` the learner picked. */
  selectedIndex: number;
  /** Index into `question.options` of the right answer. */
  correctIndex: number;
  /** Why the right answer is right; `null` when the LLM wrote nothing. */
  explanation: string | null;
}

export interface AssessmentReview {
  sessionId: string;
  /** In the order asked; empty when every answer was right. */
  wrongAnswers: ReviewedAnswer[];
}
