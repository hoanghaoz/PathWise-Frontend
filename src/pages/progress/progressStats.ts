import type {
  Item,
  Roadmap,
  RoadmapProgress,
  Week,
} from "../../types/roadmapTypes";

// Numbers the progress page works out from the active roadmap and its
// progress. Dates from the backend are 'YYYY-MM-DD' days, compared as days.

const DAY_MS = 24 * 60 * 60 * 1000;

const dayNumber = (day: string): number => {
  const [year, month, date] = day.split("-").map(Number);
  return Math.round(Date.UTC(year, month - 1, date) / DAY_MS);
};

/** Today in Vietnam, where weeks and the daily quota are counted. */
export const todayVietnam = (): string =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

const dayString = (days: number): string =>
  new Date(days * DAY_MS).toISOString().slice(0, 10);

export interface Schedule {
  /** Last day of the last week of the plan. */
  planEnd: string;
  /** Planned end pushed back by the weeks already behind. */
  estimatedEnd: string;
  /** Days from today to the deadline (negative once past); null without one. */
  daysToDeadline: number | null;
  /** Days the estimated end falls before (negative: after) the deadline. */
  marginDays: number | null;
}

export const scheduleOf = (
  roadmap: Roadmap,
  progress: RoadmapProgress,
  today: string = todayVietnam(),
): Schedule | null => {
  const last = roadmap.weeks[roadmap.weeks.length - 1];
  if (!last) return null;
  const planEnd = dayNumber(last.endDate);
  const estimatedEnd = planEnd + progress.weeksBehind * 7;
  const deadline = roadmap.deadline ? dayNumber(roadmap.deadline) : null;
  return {
    planEnd: last.endDate,
    estimatedEnd: dayString(estimatedEnd),
    daysToDeadline: deadline === null ? null : deadline - dayNumber(today),
    marginDays: deadline === null ? null : deadline - estimatedEnd,
  };
};

export interface SkillProgress {
  publicId: string;
  name: string;
  done: number;
  total: number;
  minutes: number;
}

/** Every skill of the plan with how many of its parts are done. */
export const skillsOf = (roadmap: Roadmap): SkillProgress[] => {
  const skills = new Map<string, SkillProgress>();
  for (const week of roadmap.weeks) {
    for (const item of week.items) {
      const entry = skills.get(item.skill.publicId) ?? {
        publicId: item.skill.publicId,
        name: item.skill.name,
        done: 0,
        total: 0,
        minutes: 0,
      };
      entry.total += 1;
      entry.minutes += item.plannedMinutes;
      if (item.status === "DONE") entry.done += 1;
      skills.set(item.skill.publicId, entry);
    }
  }
  return [...skills.values()];
};

export interface TodoItem {
  item: Item;
  week: Week;
  /** Whole weeks past the item's week (0 for this week or later). */
  weeksLate: number;
}

/**
 * What to do next: undone items of weeks up to the current one, oldest first
 * (they are the ones holding the plan back). With none, the next items to come.
 */
export const nextTodo = (
  roadmap: Roadmap,
  currentWeek: number,
  limit: number,
): { late: TodoItem[]; upcoming: TodoItem[] } => {
  const all: TodoItem[] = roadmap.weeks.flatMap((week) =>
    week.items
      .filter((item) => item.status === "TODO")
      .map((item) => ({
        item,
        week,
        weeksLate: Math.max(0, currentWeek - week.weekNumber),
      })),
  );
  const late = all.filter((t) => t.week.weekNumber <= currentWeek);
  return {
    late: late.slice(0, limit),
    upcoming: all
      .filter((t) => t.week.weekNumber > currentWeek)
      .slice(0, limit),
  };
};

export type WeekTone = "done" | "now" | "late" | "upcoming";

export const toneOf = (
  week: Week,
  percent: number,
  currentWeek: number,
): WeekTone => {
  if (percent >= 100 && week.items.length > 0) return "done";
  if (week.weekNumber === currentWeek) return "now";
  return week.weekNumber < currentWeek ? "late" : "upcoming";
};
