import api from "./api";
import type { ApiSuccessResponse } from "../types/commonTypes";
import type {
  AdminDirection,
  AdminSkill,
  AdminSkillListQuery,
  AdminSkillPage,
  CreateDirectionRequest,
  CreateSkillRequest,
  UpdateDirectionRequest,
  UpdateSkillRequest,
} from "../types/catalogTypes";

// Thin wrappers over PathWise-BE /api/admin/directions and /api/admin/skills
// (ADMIN only). Each returns the unwrapped `data` and throws AxiosError on
// failure (see handleApiError). 409 messages are safe to show as they are.

export const catalogService = {
  async listDirections(): Promise<AdminDirection[]> {
    const { data } =
      await api.get<ApiSuccessResponse<AdminDirection[]>>("/admin/directions");
    return data.data;
  },

  async createDirection(body: CreateDirectionRequest): Promise<AdminDirection> {
    const { data } = await api.post<ApiSuccessResponse<AdminDirection>>(
      "/admin/directions",
      body,
    );
    return data.data;
  },

  async updateDirection(
    publicId: string,
    body: UpdateDirectionRequest,
  ): Promise<AdminDirection> {
    const { data } = await api.patch<ApiSuccessResponse<AdminDirection>>(
      `/admin/directions/${publicId}`,
      body,
    );
    return data.data;
  },

  /** 204; 409 while the direction still has skills or learning profiles. */
  async removeDirection(publicId: string): Promise<void> {
    await api.delete(`/admin/directions/${publicId}`);
  },

  async listSkills(query: AdminSkillListQuery): Promise<AdminSkillPage> {
    const { data } = await api.get<ApiSuccessResponse<AdminSkillPage>>(
      "/admin/skills",
      { params: query },
    );
    return data.data;
  },

  async createSkill(body: CreateSkillRequest): Promise<AdminSkill> {
    const { data } = await api.post<ApiSuccessResponse<AdminSkill>>(
      "/admin/skills",
      body,
    );
    return data.data;
  },

  async updateSkill(
    publicId: string,
    body: UpdateSkillRequest,
  ): Promise<AdminSkill> {
    const { data } = await api.patch<ApiSuccessResponse<AdminSkill>>(
      `/admin/skills/${publicId}`,
      body,
    );
    return data.data;
  },

  /** 204; 409 while resources, questions, edges, profiles etc. use the skill. */
  async removeSkill(publicId: string): Promise<void> {
    await api.delete(`/admin/skills/${publicId}`);
  },
};
