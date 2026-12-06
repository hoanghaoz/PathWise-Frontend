import api from "./api";
import type { ApiSuccessResponse } from "../types/commonTypes";
import type {
  DirectionStats,
  RetentionStat,
  StatisticsOverview,
  StuckSkills,
} from "../types/statisticsTypes";

// Thin wrappers over PathWise-BE /api/admin/statistics (ADMIN only, read
// only). Each returns the unwrapped `data` and throws AxiosError on failure.

export const statisticsService = {
  async overview(): Promise<StatisticsOverview> {
    const { data } = await api.get<ApiSuccessResponse<StatisticsOverview>>(
      "/admin/statistics/overview",
    );
    return data.data;
  },

  async directions(): Promise<DirectionStats> {
    const { data } = await api.get<ApiSuccessResponse<DirectionStats>>(
      "/admin/statistics/directions",
    );
    return data.data;
  },

  /** `limit` is 1-50 (the backend defaults to 10). */
  async stuckSkills(limit = 10): Promise<StuckSkills> {
    const { data } = await api.get<ApiSuccessResponse<StuckSkills>>(
      "/admin/statistics/stuck-skills",
      { params: { limit } },
    );
    return data.data;
  },

  async retention(): Promise<RetentionStat> {
    const { data } = await api.get<ApiSuccessResponse<RetentionStat>>(
      "/admin/statistics/retention",
    );
    return data.data;
  },
};
