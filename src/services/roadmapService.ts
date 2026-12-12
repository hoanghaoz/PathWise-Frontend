import api from "./api";
import { handleApiError } from "../shared/handleApiError";
import type { ApiSuccessResponse } from "../types/commonTypes";
import type {
  ItemStatus,
  ItemStatusResult,
  Roadmap,
  RoadmapHistoryEntry,
  RoadmapProgress,
  RoadmapQuota,
} from "../types/roadmapTypes";

// Thin wrappers over PathWise-BE /api/roadmap. The user comes from the token.
// Each returns the unwrapped `data` and throws AxiosError on failure.

export const roadmapService = {
  /**
   * Builds a new roadmap and archives the previous one. Slow (LLM, one retry).
   * Errors: 400 (no target / no assessment / nothing to learn), 404 (no
   * profile), 422 INSUFFICIENT_TIME (with `details`), 429 (daily limit),
   * 409 (concurrent generation).
   */
  async generate(): Promise<Roadmap> {
    const { data } =
      await api.post<ApiSuccessResponse<Roadmap>>("/roadmap/generate");
    return data.data;
  },

  /** `null` when the user has no ACTIVE roadmap (404). */
  async getActive(): Promise<Roadmap | null> {
    try {
      const { data } =
        await api.get<ApiSuccessResponse<Roadmap>>("/roadmap/active");
      return data.data;
    } catch (error) {
      if (handleApiError(error).statusCode === 404) return null;
      throw error;
    }
  },

  /**
   * The user's roadmaps without their weeks (ACTIVE and ARCHIVED, newest
   * first, at most 50). A user with none gets an empty array, not a 404.
   */
  async listHistory(): Promise<RoadmapHistoryEntry[]> {
    const { data } =
      await api.get<ApiSuccessResponse<RoadmapHistoryEntry[]>>("/roadmap");
    return data.data;
  },

  /** One of the user's roadmaps, ACTIVE or ARCHIVED; `null` on 404. */
  async getById(publicId: string): Promise<Roadmap | null> {
    try {
      const { data } = await api.get<ApiSuccessResponse<Roadmap>>(
        `/roadmap/${publicId}`,
      );
      return data.data;
    } catch (error) {
      if (handleApiError(error).statusCode === 404) return null;
      throw error;
    }
  },

  async getQuota(): Promise<RoadmapQuota> {
    const { data } =
      await api.get<ApiSuccessResponse<RoadmapQuota>>("/roadmap/quota");
    return data.data;
  },

  /** `null` when the user has no ACTIVE roadmap (404). */
  async getProgress(): Promise<RoadmapProgress | null> {
    try {
      const { data } = await api.get<ApiSuccessResponse<RoadmapProgress>>(
        "/roadmap/active/progress",
      );
      return data.data;
    } catch (error) {
      if (handleApiError(error).statusCode === 404) return null;
      throw error;
    }
  },

  /** `itemId` is the item's publicId. 409: the roadmap was archived. */
  async setItemStatus(
    itemId: string,
    status: ItemStatus,
  ): Promise<ItemStatusResult> {
    const { data } = await api.patch<ApiSuccessResponse<ItemStatusResult>>(
      `/roadmap/items/${itemId}/status`,
      { status },
    );
    return data.data;
  },
};
