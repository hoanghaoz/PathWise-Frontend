import type { Item, RoadmapQuota, Week } from "../../types/roadmapTypes";

// Display helpers for the roadmap screen. Dates from the backend are either
// ISO timestamps or plain 'YYYY-MM-DD' days (read as-is, no time zone shift).

const VIETNAM_TZ = "Asia/Ho_Chi_Minh";

/** 210 -> "3 giờ 30 phút", 180 -> "3 giờ", 45 -> "45 phút". */
export const formatMinutes = (minutes: number): string => {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} phút`;
  return rest === 0 ? `${hours} giờ` : `${hours} giờ ${rest} phút`;
};

/** '2026-12-09' -> "09/12". */
export const formatDayMonth = (day: string): string => {
  const [, month, date] = day.split("-");
  return month && date ? `${date}/${month}` : day;
};

/** '2026-12-09' -> "09/12/2026" (parsed from the parts, no time zone shift). */
export const formatDay = (day: string): string => {
  const [year, month, date] = day.split("-");
  return year && month && date ? `${date}/${month}/${year}` : day;
};

/** What the plan was built for; each missing value is simply left out. */
export const basisText = (
  deadline: string | null,
  hoursPerWeek: number | null,
): string | null => {
  const parts: string[] = [];
  if (deadline) parts.push(`cho hạn ${formatDay(deadline)}`);
  // `!= null` also covers a BE that predates the field (undefined at runtime).
  if (hoursPerWeek != null) parts.push(`với ${hoursPerWeek} giờ mỗi tuần`);
  return parts.length > 0 ? `Lộ trình này được lập ${parts.join(" ")}.` : null;
};

/** "16/12–22/12" */
export const weekDates = (week: Week): string =>
  `${formatDayMonth(week.startDate)}–${formatDayMonth(week.endDate)}`;

/** ISO timestamp -> "09/12/2026" (Vietnam time). */
export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: VIETNAM_TZ,
  });

/** resetsAt -> "00:00 ngày 10/12" (Vietnam time, where the quota is counted). */
const formatResetsAt = (iso: string): string => {
  const date = new Date(iso);
  const time = date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: VIETNAM_TZ,
  });
  const parts = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    timeZone: VIETNAM_TZ,
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const day = `${part("day")}/${part("month")}`;
  return `${time} ngày ${day}`;
};

/** One sentence about today's generations, e.g. for the button's hint. */
export const quotaText = (quota: RoadmapQuota): string => {
  const reset = formatResetsAt(quota.resetsAt);
  if (quota.remaining <= 0) {
    return `Bạn đã dùng hết ${quota.limit} lượt tạo lộ trình hôm nay. Lượt mới có lại lúc ${reset}.`;
  }
  return `Hôm nay bạn còn ${quota.remaining}/${quota.limit} lượt tạo. Số lượt tính lại lúc ${reset}.`;
};

/** "Phần 2/3" only for a skill split across weeks. */
export const partLabel = (item: Item): string | null =>
  item.partCount > 1 ? `Phần ${item.partIndex}/${item.partCount}` : null;

/** Accessible name of an item's checkbox: skill name plus its part. */
export const itemLabel = (item: Item): string => {
  const part = partLabel(item);
  return part ? `${item.skill.name}, ${part.toLowerCase()}` : item.skill.name;
};
