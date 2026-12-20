import type { ApiSuccessResponse } from "../types/commonTypes";
import type { UserRole } from "../types/authTypes";
import type {
  AdminUser,
  AdminUserListQuery,
  AdminUserPage,
} from "../types/adminUserTypes";
import api from "./api";

export const adminUserService = {
  async list(query: AdminUserListQuery): Promise<AdminUserPage> {
    const { data } = await api.get<ApiSuccessResponse<AdminUserPage>>(
      "/admin/users",
      { params: query },
    );
    return data.data;
  },

  /**
   * 404 when the user is gone; 409 when an admin changes their own role. The
   * backend revokes the user's refresh tokens, so they must log in again.
   */
  async changeRole(publicId: string, role: UserRole): Promise<AdminUser> {
    const { data } = await api.patch<ApiSuccessResponse<AdminUser>>(
      `/admin/users/${publicId}/role`,
      { role },
    );
    return data.data;
  },
};
