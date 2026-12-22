// Shapes of PathWise-BE /api/practice endpoints (learner side).

export type ExerciseLanguage = "JAVASCRIPT" | "TYPESCRIPT" | "SQL";

export type Verdict =
  | "ACCEPTED"
  | "WRONG_ANSWER"
  | "TIME_LIMIT"
  | "RUNTIME_ERROR"
  | "COMPILE_ERROR";

/** `ERROR` means the code did not compile. */
export type SubmissionStatus = "PASSED" | "FAILED" | "ERROR";

/** One row of GET /practice/skills/:skillSlug/exercises. */
export interface ExerciseSummary {
  publicId: string;
  slug: string;
  title: string;
  /** 1-5 */
  difficulty: number;
  language: ExerciseLanguage;
  /** The learner has a PASSED submission for it. */
  passed: boolean;
}

export interface VisibleCase {
  position: number;
  input: string;
  expectedOutput: string;
}

/** GET /practice/exercises/:publicId. Hidden cases are never returned. */
export interface ExerciseDetail {
  publicId: string;
  skillPublicId: string;
  skillSlug: string;
  slug: string;
  title: string;
  /** Markdown, Vietnamese. */
  statement: string;
  difficulty: number;
  language: ExerciseLanguage;
  starterCode: string;
  timeLimitSeconds: number;
  memoryLimitKb: number;
  visibleCases: VisibleCase[];
  /** Visible and hidden cases together. */
  totalCases: number;
}

/**
 * For a hidden case `actualOutput` is always null, and `message` is null
 * except on COMPILE_ERROR.
 */
export interface CaseResult {
  position: number;
  isHidden: boolean;
  verdict: Verdict;
  timeSeconds: number | null;
  memoryKb: number | null;
  actualOutput: string | null;
  message: string | null;
}

/** AI explanation of a failed submission. Vietnamese, light Markdown. */
export interface SubmissionHint {
  diagnosis: string;
  /** 1-3 items, from vaguer to more specific. */
  hints: string[];
  nextStep: string;
}

export interface Submission {
  publicId: string;
  exercisePublicId: string;
  status: SubmissionStatus;
  passedCount: number;
  totalCount: number;
  code: string;
  /** ISO timestamp. */
  createdAt: string;
  results: CaseResult[];
  /** `null` until the learner asks (always `null` right after submitting). */
  hint: SubmissionHint | null;
}

export interface SubmitOutcome {
  submission: Submission;
  /** The backend ticked the roadmap item DONE itself. */
  roadmapItemCompleted: boolean;
}

/** Backend limit on the length of submitted code. */
export const MAX_CODE_LENGTH = 20000;
