import type { UserRole } from "../types/authTypes";

export const ROUTES = {
  landing: "/",
  login: "/login",
  register: "/register",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  // Learner app
  onboarding: "/onboarding",
  assessment: "/assessment",
  roadmap: "/roadmap",
  roadmapHistory: "/roadmap/history",
  roadmapHistoryDetail: "/roadmap/history/:publicId",
  progress: "/progress",
  practice: "/practice/:skillSlug",
  community: "/community",
  communitySkill: "/community/skills/:skillSlug",
  communityQuestion: "/community/questions/:id",
  result: "/result",
  profile: "/profile",
  // Admin app
  adminDirections: "/admin/directions",
  adminSkills: "/admin/skills",
  adminGraph: "/admin/graph",
  adminContent: "/admin/content",
  adminStats: "/admin/stats",
  adminExercises: "/admin/exercises",
  adminQuestions: "/admin/questions",
  adminUsers: "/admin/users",
  adminCommunity: "/admin/community",
} as const;

/** Where a user lands after logging in (same as the design). */
export const homePathFor = (role: UserRole): string =>
  role === "ADMIN" ? ROUTES.adminGraph : ROUTES.roadmap;

/** Read-only view of one past roadmap. */
export const roadmapHistoryPath = (publicId: string): string =>
  `${ROUTES.roadmapHistory}/${encodeURIComponent(publicId)}`;

/**
 * Practice screen of one skill. `itemId` is the roadmap item it was opened
 * from (a pass then ticks it); `exerciseId` preselects an exercise.
 */
export const practicePath = (
  skillSlug: string,
  itemId?: string,
  exerciseId?: string,
): string => {
  const query = new URLSearchParams();
  if (itemId) query.set("item", itemId);
  if (exerciseId) query.set("exercise", exerciseId);
  const search = query.toString();
  return `/practice/${encodeURIComponent(skillSlug)}${search ? `?${search}` : ""}`;
};

/** Q&A page of one skill. */
export const communitySkillPath = (skillSlug: string): string =>
  `/community/skills/${encodeURIComponent(skillSlug)}`;

/** One community question, addressed by its public id. */
export const communityQuestionPath = (id: string): string =>
  `/community/questions/${encodeURIComponent(id)}`;
