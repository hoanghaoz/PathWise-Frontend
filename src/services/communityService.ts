import type {
  AdminAnswer,
  AdminQuestion,
  AdminQuestionListQuery,
  AttachableSubmission,
  Answer,
  ContentStatus,
  CreateQuestionRequest,
  Helper,
  HelperState,
  InboxBox,
  InboxQuery,
  Page,
  QuestionDetail,
  QuestionListQuery,
  QuestionSummary,
  SkillRef,
} from "../types/communityTypes";
import type { ApiSuccessResponse } from "../types/commonTypes";
import { handleApiError } from "../shared/handleApiError";
import api from "./api";

// Thin wrappers over PathWise-BE /api/community (learner) and
// /api/admin/community. Each returns the unwrapped `data` and throws
// AxiosError on failure (see handleApiError / communityErrors).

const skillPath = (skillSlug: string) =>
  `/community/skills/${encodeURIComponent(skillSlug)}`;
const questionPath = (id: string) =>
  `/community/questions/${encodeURIComponent(id)}`;

export const communityService = {
  async listQuestions(
    skillSlug: string,
    query: QuestionListQuery,
  ): Promise<Page<QuestionSummary>> {
    const { data } = await api.get<ApiSuccessResponse<Page<QuestionSummary>>>(
      `${skillPath(skillSlug)}/questions`,
      { params: query },
    );
    return data.data;
  },

  /** My questions, or the open ones on skills I have mastered. */
  async listInbox(
    box: InboxBox,
    query: InboxQuery,
  ): Promise<Page<QuestionSummary>> {
    const path = box === "mine" ? "questions" : "to-answer";
    const { data } = await api.get<ApiSuccessResponse<Page<QuestionSummary>>>(
      `/community/me/${path}`,
      { params: query },
    );
    return data.data;
  },

  /** The skills present in one of the two lists, for its filter. */
  async listInboxSkills(box: InboxBox): Promise<SkillRef[]> {
    const { data } = await api.get<ApiSuccessResponse<SkillRef[]>>(
      "/community/me/inbox-skills",
      { params: { box } },
    );
    return data.data;
  },

  /** 400 (validation or a bad attachment), 404 (skill), 429 (10 per hour). */
  async createQuestion(
    skillSlug: string,
    body: CreateQuestionRequest,
  ): Promise<QuestionDetail> {
    const { data } = await api.post<ApiSuccessResponse<QuestionDetail>>(
      `${skillPath(skillSlug)}/questions`,
      body,
    );
    return data.data;
  },

  /** Slug and name of the skill, for the page heading. */
  async getSkill(skillSlug: string): Promise<SkillRef> {
    const { data } = await api.get<ApiSuccessResponse<SkillRef>>(
      skillPath(skillSlug),
    );
    return data.data;
  },

  /** At most 5, best first. */
  async listHelpers(skillSlug: string): Promise<Helper[]> {
    const { data } = await api.get<ApiSuccessResponse<Helper[]>>(
      `${skillPath(skillSlug)}/helpers`,
    );
    return data.data;
  },

  /** Answered questions of the direct prerequisite skills, at most 5. */
  async listPrerequisiteQuestions(
    skillSlug: string,
  ): Promise<QuestionSummary[]> {
    const { data } = await api.get<ApiSuccessResponse<QuestionSummary[]>>(
      `${skillPath(skillSlug)}/prerequisite-questions`,
    );
    return data.data;
  },

  /** The caller's latest 20 non-PASSED submissions of the skill. */
  async listMySubmissions(skillSlug: string): Promise<AttachableSubmission[]> {
    const { data } = await api.get<ApiSuccessResponse<AttachableSubmission[]>>(
      `${skillPath(skillSlug)}/my-submissions`,
    );
    return data.data;
  },

  /** `null` when the question is missing or not visible (404). */
  async getQuestion(id: string): Promise<QuestionDetail | null> {
    try {
      const { data } = await api.get<ApiSuccessResponse<QuestionDetail>>(
        questionPath(id),
      );
      return data.data;
    } catch (error) {
      if (handleApiError(error).statusCode === 404) return null;
      throw error;
    }
  },

  /** Only the author (403 otherwise). Soft delete: 204. */
  async deleteQuestion(id: string): Promise<void> {
    await api.delete(questionPath(id));
  },

  /** 400 (validation), 404, 429 (30 per hour). */
  async createAnswer(id: string, body: string): Promise<Answer> {
    const { data } = await api.post<ApiSuccessResponse<Answer>>(
      `${questionPath(id)}/answers`,
      { body },
    );
    return data.data;
  },

  /** Only the asker, and not on their own answer (403). */
  async acceptAnswer(id: string, answerId: string): Promise<QuestionDetail> {
    const { data } = await api.put<ApiSuccessResponse<QuestionDetail>>(
      `${questionPath(id)}/accepted-answer`,
      { answerId },
    );
    return data.data;
  },

  async unacceptAnswer(id: string): Promise<QuestionDetail> {
    const { data } = await api.delete<ApiSuccessResponse<QuestionDetail>>(
      `${questionPath(id)}/accepted-answer`,
    );
    return data.data;
  },

  /** Only the author (403 otherwise). Soft delete: 204. */
  async deleteAnswer(id: string): Promise<void> {
    await api.delete(`/community/answers/${encodeURIComponent(id)}`);
  },

  async getHelperState(): Promise<HelperState> {
    const { data } = await api.get<ApiSuccessResponse<HelperState>>(
      "/community/me/helper",
    );
    return data.data;
  },

  async setHelperState(enabled: boolean): Promise<HelperState> {
    const { data } = await api.put<ApiSuccessResponse<HelperState>>(
      "/community/me/helper",
      { enabled },
    );
    return data.data;
  },

  // --- ADMIN ---

  async adminListQuestions(
    query: AdminQuestionListQuery,
  ): Promise<Page<AdminQuestion>> {
    const { data } = await api.get<ApiSuccessResponse<Page<AdminQuestion>>>(
      "/admin/community/questions",
      { params: query },
    );
    return data.data;
  },

  /** Answers of every status. */
  async adminListAnswers(questionId: string): Promise<AdminAnswer[]> {
    const { data } = await api.get<ApiSuccessResponse<AdminAnswer[]>>(
      `/admin/community/questions/${encodeURIComponent(questionId)}/answers`,
    );
    return data.data;
  },

  async adminSetQuestionStatus(
    id: string,
    status: ContentStatus,
  ): Promise<AdminQuestion> {
    const { data } = await api.patch<ApiSuccessResponse<AdminQuestion>>(
      `/admin/community/questions/${encodeURIComponent(id)}`,
      { status },
    );
    return data.data;
  },

  async adminSetAnswerStatus(
    id: string,
    status: ContentStatus,
  ): Promise<AdminAnswer> {
    const { data } = await api.patch<ApiSuccessResponse<AdminAnswer>>(
      `/admin/community/answers/${encodeURIComponent(id)}`,
      { status },
    );
    return data.data;
  },
};
