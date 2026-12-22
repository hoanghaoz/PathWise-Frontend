// Shapes of PathWise-BE /api/admin/exercises (CRUD, dry-run, export, import).
// Exercises hang off a skill; the learner side is in `practiceTypes`.

import type { SubmissionStatus, Verdict } from "../practiceTypes";

export const ADMIN_EXERCISE_LANGUAGES = [
  "JAVASCRIPT",
  "TYPESCRIPT",
  "PYTHON",
  "JAVA",
  "C",
  "CPP",
  "CSHARP",
  "GO",
  "RUST",
  "PHP",
  "SQL",
] as const;
export type AdminExerciseLanguage = (typeof ADMIN_EXERCISE_LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<AdminExerciseLanguage, string> = {
  JAVASCRIPT: "JavaScript",
  TYPESCRIPT: "TypeScript",
  PYTHON: "Python",
  JAVA: "Java",
  C: "C",
  CPP: "C++",
  CSHARP: "C#",
  GO: "Go",
  RUST: "Rust",
  PHP: "PHP",
  SQL: "SQL",
};

/** Limits of the backend DTOs. */
export const EXERCISE_LIMITS = {
  title: 255,
  maxTestCases: 50,
  /** Per test case input / expected output and the statement. */
  text: 100_000,
  starterCode: 20_000,
  dryRunCode: 20_000,
  timeSeconds: { min: 1, max: 10 },
  memoryKb: { min: 16_384, max: 4_194_304 },
  difficulty: { min: 1, max: 5 },
  importBatch: { min: 1, max: 200 },
} as const;

export interface AdminTestCase {
  /** Integer id, used to delete a test case. */
  id: number;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  position: number;
}

export interface AdminExercise {
  publicId: string;
  skillPublicId: string;
  skillSlug: string;
  slug: string;
  title: string;
  /** Markdown. */
  statement: string;
  difficulty: number;
  language: AdminExerciseLanguage;
  starterCode: string;
  timeLimitSeconds: number;
  memoryLimitKb: number;
  position: number;
  isPublished: boolean;
  /** Hidden cases included. The list route may leave this out. */
  testCases?: AdminTestCase[];
}

export interface TestCaseInput {
  input: string;
  expectedOutput: string;
  /** Backend default is true. */
  isHidden?: boolean;
  position?: number;
}

export interface CreateExerciseRequest {
  skillPublicId: string;
  /** kebab-case. */
  slug: string;
  title: string;
  statement: string;
  difficulty: number;
  language: AdminExerciseLanguage;
  starterCode?: string;
  timeLimitSeconds?: number;
  memoryLimitKb?: number;
  position?: number;
  isPublished?: boolean;
  testCases?: TestCaseInput[];
}

/** No `skillPublicId` and no `testCases`: the skill cannot change. */
export type UpdateExerciseRequest = Partial<
  Omit<CreateExerciseRequest, "skillPublicId" | "testCases">
>;

export interface DryRunCase {
  position: number;
  isHidden: boolean;
  verdict: Verdict;
  timeSeconds: number | null;
  memoryKb: number | null;
  input: string;
  expectedOutput: string;
  actualOutput: string | null;
  message: string | null;
}

export interface DryRunResult {
  status: SubmissionStatus;
  passedCount: number;
  totalCount: number;
  results: DryRunCase[];
}

/** One exercise in an export or import file. The skill is named by slug. */
export interface ExerciseSeed {
  skillSlug: string;
  slug: string;
  title: string;
  statement: string;
  difficulty: number;
  language: AdminExerciseLanguage;
  starterCode: string;
  timeLimitSeconds?: number;
  memoryLimitKb?: number;
  position?: number;
  isPublished: boolean;
  testCases: { input: string; expectedOutput: string; isHidden: boolean }[];
}

/** Export scope: exactly one of the two. */
export type ExportScope =
  { skillPublicId: string } | { directionPublicId: string };

export interface ImportReport {
  created: number;
  updated: number;
  dryRun: boolean;
}
