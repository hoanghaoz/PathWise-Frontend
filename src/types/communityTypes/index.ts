// Shapes of PathWise-BE /api/community (learner) and /api/admin/community.
// Questions and answers are addressed by `id` (their publicId), skills by slug.

export type ContentStatus = "VISIBLE" | "HIDDEN" | "DELETED";

export type InboxBox = "mine" | "to-answer";
export type InboxSort = "new" | "skill";

export interface InboxQuery {
  skill?: string;
  q?: string;
  sort: InboxSort;
  page: number;
  pageSize: number;
}

export type QuestionFilter = "all" | "unanswered" | "accepted";
export type QuestionSort = "new" | "answers";

/** Limits of the backend DTOs. */
export const COMMUNITY_LIMITS = {
  title: 200,
  body: 10_000,
} as const;

export const PAGE_SIZE = 20;

export const FILTER_LABELS: Record<QuestionFilter, string> = {
  all: "Tất cả",
  unanswered: "Chưa có trả lời",
  accepted: "Đã có đáp án",
};

export const SORT_LABELS: Record<QuestionSort, string> = {
  new: "Mới nhất",
  answers: "Nhiều trả lời",
};

export const STATUS_LABELS: Record<ContentStatus, string> = {
  VISIBLE: "Đang hiện",
  HIDDEN: "Đã ẩn",
  DELETED: "Đã xóa",
};

export interface SkillRef {
  slug: string;
  name: string;
}

export interface QuestionSummary {
  id: string;
  title: string;
  /** First 200 characters of the body, Markdown stripped. */
  excerpt: string;
  skill: SkillRef;
  author: { username: string };
  answerCount: number;
  hasAcceptedAnswer: boolean;
  hasAttachment: boolean;
  isMine: boolean;
  status: ContentStatus;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

/** A failed submission shown with a question. Hidden cases are only counted. */
export interface Attachment {
  submissionId: string;
  exercise: { id: string; title: string };
  language: "JAVASCRIPT" | "TYPESCRIPT" | "PYTHON" | "SQL";
  code: string;
  /** SubmissionStatus */
  status: string;
  passedCount: number;
  totalCount: number;
  visibleCases: { position: number; verdict: string }[];
  hiddenCaseCount: number;
}

export interface Answer {
  id: string;
  body: string;
  author: { username: string };
  isAccepted: boolean;
  isMine: boolean;
  /** Not VISIBLE only for the author's own hidden answer. */
  status: ContentStatus;
  createdAt: string;
}

export interface QuestionDetail extends QuestionSummary {
  /** Markdown. */
  body: string;
  attachment: Attachment | null;
  acceptedAnswerId: string | null;
  /** Accepted first, then oldest first. */
  answers: Answer[];
}

export interface Helper {
  username: string;
  /** 0..1 */
  mastery: number;
  /** Accepted answers on this skill. */
  acceptedAnswers: number;
  score: number;
}

/** One of the caller's latest 20 non-PASSED submissions of a skill. */
export interface AttachableSubmission {
  id: string;
  exercise: { id: string; title: string };
  language: string;
  status: string;
  passedCount: number;
  totalCount: number;
  createdAt: string;
}

export interface QuestionListQuery {
  filter: QuestionFilter;
  sort: QuestionSort;
  page: number;
  pageSize: number;
}

export interface CreateQuestionRequest {
  title: string;
  body: string;
  submissionId?: string;
}

export interface HelperState {
  enabled: boolean;
}

// --- Admin ---

export interface AdminQuestion extends QuestionSummary {
  body: string;
}

export interface AdminAnswer extends Answer {
  questionId: string;
  status: ContentStatus;
}

export interface AdminQuestionListQuery {
  status?: ContentStatus;
  /** Skill slug. */
  skill?: string;
  q?: string;
  page: number;
  pageSize: number;
}
