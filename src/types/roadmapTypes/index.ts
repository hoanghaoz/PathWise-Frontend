// Shapes of PathWise-BE /api/roadmap endpoints. The backend decides the plan;
// the UI only displays it.
import type {
  ResourceLanguage,
  ResourceSlot,
  ResourceType,
} from "../resourceTypes";

export type RoadmapStatus = "ACTIVE" | "ARCHIVED";
export type ItemStatus = "TODO" | "DONE";

export interface Resource {
  publicId: string;
  title: string;
  url: string;
  type: ResourceType;
  language: ResourceLanguage;
  slot: ResourceSlot;
  /** 1-5 */
  difficulty: number;
  estimatedMinutes: number;
}

/**
 * A skill split across weeks appears as several items with the same
 * `skill.publicId`; it counts as complete only when all its parts are DONE.
 */
export interface Item {
  publicId: string;
  skill: { publicId: string; slug: string; name: string };
  plannedMinutes: number;
  status: ItemStatus;
  /** ISO timestamp, `null` while TODO. */
  completedAt: string | null;
  note: string | null;
  /** 1-based; 1 of 1 when the skill is not split. */
  partIndex: number;
  partCount: number;
  resources: Resource[];
}

export interface Week {
  publicId: string;
  /** From 1. */
  weekNumber: number;
  /** 'YYYY-MM-DD' */
  startDate: string;
  /** 'YYYY-MM-DD' */
  endDate: string;
  totalMinutes: number;
  objective: string | null;
  items: Item[];
}

export interface Roadmap {
  publicId: string;
  status: RoadmapStatus;
  /** ISO timestamp. */
  generatedAt: string;
  /** 'YYYY-MM-DD': the deadline the plan was built for (null if unknown). */
  deadline: string | null;
  /** Weekly hours the plan was built for (null if unknown). */
  hoursPerWeek: number | null;
  explanation: string | null;
  weeks: Week[];
}

/** One row of GET /roadmap: newest first, ACTIVE and ARCHIVED together, max 50. */
export interface RoadmapHistoryEntry {
  publicId: string;
  status: RoadmapStatus;
  /** ISO timestamp. */
  generatedAt: string;
  /** 'YYYY-MM-DD', null if the snapshot has none. */
  deadline: string | null;
  /** null if the snapshot has none. */
  hoursPerWeek: number | null;
  totalWeeks: number;
  /** Integer 0-100: DONE minutes over planned minutes. */
  percent: number;
}

export interface WeekProgress {
  weekNumber: number;
  percent: number;
  doneMinutes: number;
  totalMinutes: number;
}

export type ProgressStatus = "ON_TRACK" | "BEHIND";

/** GET /roadmap/active/progress (404 when there is no ACTIVE roadmap). */
export interface RoadmapProgress {
  roadmapPublicId: string;
  totalPercent: number;
  doneMinutes: number;
  totalMinutes: number;
  weeks: WeekProgress[];
  currentWeek: number;
  earliestIncompleteWeek: number | null;
  weeksBehind: number;
  status: ProgressStatus;
  totalWeeks: number;
  skillsTotal: number;
  skillsCompleted: number;
}

/** GET /roadmap/quota: generations per day, counted from Vietnam midnight. */
export interface RoadmapQuota {
  limit: number;
  used: number;
  remaining: number;
  /** ISO timestamp of the next Vietnam midnight. */
  resetsAt: string;
}

/** Soft warning: never blocks marking an item done. */
export interface PrerequisiteWarning {
  code: "PREREQUISITE_INCOMPLETE";
  skill: { publicId: string; slug: string; name: string };
}

/** PATCH /roadmap/items/:id/status (409 when the roadmap is archived). */
export interface ItemStatusResult {
  item: {
    publicId: string;
    status: ItemStatus;
    completedAt: string | null;
  };
  warnings: PrerequisiteWarning[];
}

export interface ReduceTarget {
  publicId: string;
  name: string;
  savedMinutes: number;
}

/** `details` of the 422 INSUFFICIENT_TIME error. Nothing is saved. */
export interface InsufficientTimeDetails {
  requiredWeeks: number;
  availableWeeks: number;
  suggestions: {
    /** `null` when even 60 hours a week is not enough. */
    minHoursPerWeek: number | null;
    reduceTargets: ReduceTarget[];
  };
}
