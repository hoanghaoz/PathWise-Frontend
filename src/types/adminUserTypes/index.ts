// Shapes of PathWise-BE /api/admin/users. The backend never returns a password
// hash on these routes.

import type { UserRole } from "../authTypes";

export interface AdminUser {
  publicId: string;
  email: string;
  username: string;
  role: UserRole;
  createdAt: string;
}

export interface AdminUserListQuery {
  /** Matches the email or the username. */
  search?: string;
  role?: UserRole;
  page: number;
  /** Max 100. */
  pageSize: number;
}

export interface AdminUserPage {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  USER: "Học viên",
  ADMIN: "Quản trị viên",
};
