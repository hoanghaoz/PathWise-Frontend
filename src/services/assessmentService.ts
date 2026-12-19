import api from "./api";
import { handleApiError } from "../shared/handleApiError";
import type { ApiSuccessResponse } from "../types/commonTypes";
import type {
  AnswerOutcome,
  AssessmentResult,
  AssessmentReview,
  AssessmentStep,
  SubmitAnswerRequest,
} from "../types/assessmentTypes";

// Thin wrappers over PathWise-BE /api/assessment. The user comes from the
// token. Each returns the unwrapped `data` and throws AxiosError on failure.

export const assessmentService = {
  /** Starts the entry quiz, or resumes the running one (same session). */
  async start(): Promise<AssessmentStep> {
    const { data } =
      await api.post<ApiSuccessResponse<AssessmentStep>>("/assessment/start");
    return data.data;
  },

  /** 409: not the current question, or the session expired / finished. */
  async answer(
    sessionId: string,
    body: SubmitAnswerRequest,
  ): Promise<AnswerOutcome> {
    const { data } = await api.post<ApiSuccessResponse<AnswerOutcome>>(
      `/assessment/${sessionId}/answer`,
      body,
    );
    return data.data;
  },

  /** `null` when the user has not completed an assessment yet (404). */
  async getLatestResult(): Promise<AssessmentResult | null> {
    try {
      const { data } =
        await api.get<ApiSuccessResponse<AssessmentResult>>(
          "/assessment/latest",
        );
      return data.data;
    } catch (error) {
      if (handleApiError(error).statusCode === 404) return null;
      throw error;
    }
  },

  /**
   * Wrong answers of a finished quiz with the right option and why. 409 while
   * the quiz is not COMPLETED (never available mid-quiz, so it can't leak
   * answers). The first call takes a few seconds: the LLM writes explanations.
   */
  async getReview(sessionId: string): Promise<AssessmentReview> {
    const { data } = await api.get<ApiSuccessResponse<AssessmentReview>>(
      `/assessment/${sessionId}/review`,
    );
    return data.data;
  },
};
