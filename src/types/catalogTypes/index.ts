// Shapes of PathWise-BE /api/admin/directions and /api/admin/skills
// (PathWise-BE/src/modules/catalog, docs/catalog-module.md).

export const DIRECTION_MATURITIES = ["FULL", "PILOT"] as const;
export type DirectionMaturity = (typeof DIRECTION_MATURITIES)[number];

export const MATURITY_LABELS: Record<DirectionMaturity, string> = {
  FULL: "Đầy đủ",
  PILOT: "Thử nghiệm",
};

export interface AdminDirection {
  publicId: string;
  name: string;
  slug: string;
  description: string;
  maturity: DirectionMaturity;
  ownerNote: string | null;
  /** A shared direction holds skills any direction can use as prerequisites. */
  isShare: boolean;
  skillCount: number;
}

export interface CreateDirectionRequest {
  name: string;
  description: string;
  maturity: DirectionMaturity;
  /** Left out, the backend derives it from `name`. */
  slug?: string;
  ownerNote?: string | null;
  isShare?: boolean;
}

/** Every field optional; an empty body is a 400. */
export type UpdateDirectionRequest = Partial<CreateDirectionRequest>;

export interface AdminSkillDirection {
  publicId: string;
  name: string;
  slug: string;
}

export interface AdminSkill {
  publicId: string;
  name: string;
  slug: string;
  description: string;
  /** 1 (easy) to 5 (hard). */
  difficulty: number;
  /** 1-500 */
  estimatedHours: number;
  /** True when the skill belongs to a shared direction. */
  isShared: boolean;
  directions: AdminSkillDirection[];
}

export interface AdminSkillPage {
  items: AdminSkill[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminSkillListQuery {
  directionPublicId?: string;
  search?: string;
  page: number;
  /** Max 100. */
  pageSize: number;
}

export interface CreateSkillRequest {
  name: string;
  description: string;
  difficulty: number;
  estimatedHours: number;
  /** 1-20 directions. */
  directionPublicIds: string[];
  slug?: string;
}

/** `directionPublicIds`, when sent, REPLACES all of the skill's directions. */
export type UpdateSkillRequest = Partial<CreateSkillRequest>;
