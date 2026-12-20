import api from "./api";
import { handleApiError } from "../shared/handleApiError";
import type { ApiSuccessResponse } from "../types/commonTypes";
import type {
  ExerciseDetail,
  ExerciseSummary,
  Submission,
  SubmissionHint,
  SubmitOutcome,
} from "../types/practiceTypes";

// Thin wrappers over PathWise-BE /api/practice (learner). The user comes from
// the token. Each returns the unwrapped `data` and throws AxiosError on failure.

/** Judging is synchronous (1-30 s, TypeScript compiles first). */
export const SUBMIT_TIMEOUT_MS = 45_000;

/** The first hint of a submission is an LLM call (it retries once). */
export const HINT_TIMEOUT_MS = 60_000;

export const practiceService = {
  /** Empty array when the skill has no exercises (or is unknown: 404). */
  async listExercises(skillSlug: string): Promise<ExerciseSummary[]> {
    try {
      const { data } = await api.get<ApiSuccessResponse<ExerciseSummary[]>>(
        `/practice/skills/${encodeURIComponent(skillSlug)}/exercises`,
      );
      return data.data;
    } catch (error) {
      if (handleApiError(error).statusCode === 404) return [];
      throw error;
    }
  },

  /** `null` when the exercise does not exist or is unpublished (404). */
  async getExercise(publicId: string): Promise<ExerciseDetail | null> {
    try {
      const { data } = await api.get<ApiSuccessResponse<ExerciseDetail>>(
        `/practice/exercises/${encodeURIComponent(publicId)}`,
      );
      return data.data;
    } catch (error) {
      if (handleApiError(error).statusCode === 404) return null;
      throw error;
    }
  },

  /**
   * Errors: 400 (validation, or the exercise is not of the item's skill),
   * 404 (exercise or item), 429 (10 per minute), 500 (judge unavailable).
   */
  async submit(
    publicId: string,
    code: string,
    roadmapItemId?: string,
  ): Promise<SubmitOutcome> {
    const { data } = await api.post<ApiSuccessResponse<SubmitOutcome>>(
      `/practice/exercises/${encodeURIComponent(publicId)}/submissions`,
      roadmapItemId ? { code, roadmapItemId } : { code },
      { timeout: SUBMIT_TIMEOUT_MS },
    );
    return data.data;
  },

  /** The caller's latest 20 submissions for the exercise, newest first. */
  async listSubmissions(publicId: string): Promise<Submission[]> {
    const { data } = await api.get<ApiSuccessResponse<Submission[]>>(
      `/practice/exercises/${encodeURIComponent(publicId)}/submissions`,
    );
    return data.data;
  },

  /**
   * AI hint for a FAILED/ERROR submission; generated once, then stored (asking
   * again returns the same hint). Errors: 400 (submission PASSED), 404, 500
   * (the AI helper failed: retry).
   */
  async askHint(submissionPublicId: string): Promise<SubmissionHint> {
    const { data } = await api.post<ApiSuccessResponse<SubmissionHint>>(
      `/practice/submissions/${encodeURIComponent(submissionPublicId)}/hint`,
      undefined,
      { timeout: HINT_TIMEOUT_MS },
    );
    return data.data;
  },
};
