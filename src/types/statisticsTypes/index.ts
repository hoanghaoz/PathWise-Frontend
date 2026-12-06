// Shapes of PathWise-BE /api/admin/statistics endpoints (ADMIN only).

export interface StatisticsOverview {
  /** Learners only; admin accounts are not counted. */
  totalUsers: number;
  /** Every roadmap ever generated, archived ones included. */
  totalRoadmaps: number;
  activeRoadmaps: number;
}

export interface DirectionStat {
  publicId: string;
  slug: string;
  name: string;
  profileCount: number;
  /** Share of all learning profiles, 0-100. */
  sharePercent: number;
}

export interface DirectionStats {
  totalProfiles: number;
  /** Most popular first; directions nobody picked are included with 0. */
  items: DirectionStat[];
}

export interface StuckSkill {
  skillPublicId: string;
  slug: string;
  name: string;
  /** Users with this skill in their ACTIVE roadmap. */
  assignedUsers: number;
  /** Of those, users with an item still TODO after its week ended. */
  stuckUsers: number;
  /** 0-100. */
  stuckPercent: number;
}

export interface StuckSkills {
  /** Highest stuck percent first. */
  items: StuckSkill[];
}

export interface RetentionStat {
  afterDays: number;
  /** Users whose first roadmap is at least `afterDays` old. */
  eligibleUsers: number;
  retainedUsers: number;
  /** 0-100, or null when nobody is eligible yet. */
  retentionPercent: number | null;
  targetPercent: number;
}
