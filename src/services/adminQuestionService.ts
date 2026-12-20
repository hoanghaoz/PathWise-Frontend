import type {
  AdminQuestion,
  CreateQuestionRequest,
  UpdateQuestionRequest,
} from "../types/adminQuestionTypes";
import type { ApiSuccessResponse } from "../types/commonTypes";
import api from "./api";

export const adminQuestionService = {
  /** Sorted by difficulty. */
  async list(skillPublicId: string): Promise<AdminQuestion[]> {
    const { data } = await api.get<ApiSuccessResponse<AdminQuestion[]>>(
      "/admin/questions",
      { params: { skillPublicId } },
    );
    return data.data;
  },

  /** 409 when the skill already has a question at that difficulty. */
  async create(body: CreateQuestionRequest): Promise<AdminQuestion> {
    const { data } = await api.post<ApiSuccessResponse<AdminQuestion>>(
      "/admin/questions",
      body,
    );
    return data.data;
  },

  /** Changing the text or answers clears the stored `explanation`. */
  async update(
    publicId: string,
    body: UpdateQuestionRequest,
  ): Promise<AdminQuestion> {
    const { data } = await api.patch<ApiSuccessResponse<AdminQuestion>>(
      `/admin/questions/${publicId}`,
      body,
    );
    return data.data;
  },

  /** 409 when the question was already answered in an assessment. */
  async remove(publicId: string): Promise<void> {
    await api.delete(`/admin/questions/${publicId}`);
  },
};
