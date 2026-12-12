import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import Icon from "../../components/Icon";
import type { IconName } from "../../components/Icon";
import { cx } from "../../shared/cx";
import type {
  Item,
  Roadmap,
  RoadmapProgress,
  Week,
  WeekProgress,
} from "../../types/roadmapTypes";
import { RoadmapItemRow } from "./RoadmapItemRow";
import type { SkillParts } from "./RoadmapItemRow";
import { formatMinutes, weekDates } from "./roadmapFormat";

type WeekState = "done" | "current" | "late" | "upcoming";

// Text and icon next to the colour, so the state is never colour-only.
const WEEK_STATE: Record<WeekState, { label: string; icon: IconName | null }> =
  {
    done: { label: "Đã xong", icon: "check" },
    current: { label: "Tuần này", icon: "flag" },
    late: { label: "Đang chậm", icon: "alert" },
    upcoming: { label: "Sắp tới", icon: null },
  };

const weekState = (week: Week, currentWeek: number | null): WeekState => {
  if (week.items.length > 0 && week.items.every((i) => i.status === "DONE")) {
    return "done";
  }
  if (currentWeek === null) return "upcoming";
  if (week.weekNumber === currentWeek) return "current";
  return week.weekNumber < currentWeek ? "late" : "upcoming";
};

/** Done/total parts of every skill split across weeks, by skill publicId. */
const splitSkillParts = (roadmap: Roadmap): Map<string, SkillParts> => {
  const parts = new Map<string, SkillParts>();
  for (const week of roadmap.weeks) {
    for (const item of week.items) {
      if (item.partCount <= 1) continue;
      const entry = parts.get(item.skill.publicId) ?? { done: 0, total: 0 };
      entry.total += 1;
      if (item.status === "DONE") entry.done += 1;
      parts.set(item.skill.publicId, entry);
    }
  }
  return parts;
};

/** The week to show first: the earliest one left behind, else this week. */
const firstWeek = (progress: RoadmapProgress | null): number => {
  if (!progress) return 1;
  const current = Math.min(progress.currentWeek, progress.totalWeeks);
  return Math.min(progress.earliestIncompleteWeek ?? current, current);
};

const percentOf = (week: Week, progress: WeekProgress | undefined) => {
  if (progress) return Math.round(progress.percent);
  const done = week.items
    .filter((i) => i.status === "DONE")
    .reduce((sum, i) => sum + i.plannedMinutes, 0);
  return week.totalMinutes > 0
    ? Math.round((done / week.totalMinutes) * 100)
    : 0;
};

/**
 * The plan as a path: every week is a stop on the left, the chosen week's
 * skills and materials on the right. Remount (key) for a new roadmap.
 */
export function RoadmapTimeline({
  roadmap,
  progress,
  pending,
  locked,
  readOnly = false,
  onToggleItem,
}: {
  roadmap: Roadmap;
  progress: RoadmapProgress | null;
  pending: ReadonlySet<string>;
  locked: boolean;
  /** An archived roadmap: items show their state but can not be ticked. */
  readOnly?: boolean;
  onToggleItem: (item: Item, done: boolean) => void;
}) {
  // Chosen once, when progress first arrives; afterwards only the learner
  // moves it, so ticking the last item does not jump to another week.
  const [chosen, setChosen] = useState<number | null>(null);
  const [startWeek, setStartWeek] = useState<number | null>(null);
  if (startWeek === null && progress) setStartWeek(firstWeek(progress));
  const parts = useMemo(() => splitSkillParts(roadmap), [roadmap]);
  const stops = useRef<(HTMLButtonElement | null)[]>([]);
  const detail = useRef<HTMLHeadingElement>(null);

  const currentWeek = progress?.currentWeek ?? null;
  const weekProgress = new Map(
    (progress?.weeks ?? []).map((w) => [w.weekNumber, w]),
  );
  const weeks = roadmap.weeks;
  const shownNumber = chosen ?? startWeek ?? 1;
  const shownIndex = Math.max(
    0,
    weeks.findIndex((w) => w.weekNumber === shownNumber),
  );
  const shown = weeks[shownIndex];

  const choose = (index: number, focusDetail = false) => {
    const week = weeks[index];
    if (!week) return;
    setChosen(week.weekNumber);
    if (focusDetail) detail.current?.focus({ preventScroll: true });
  };

  // Arrow keys move along the path (one tab stop for the whole list).
  const onRailKey = (index: number) => (e: KeyboardEvent) => {
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? index + 1
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? index - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? weeks.length - 1
              : null;
    if (next === null || next < 0 || next >= weeks.length) return;
    e.preventDefault();
    choose(next);
    stops.current[next]?.focus();
  };

  if (!shown) return null;
  const shownState = weekState(shown, currentWeek);
  const shownPercent = percentOf(shown, weekProgress.get(shown.weekNumber));
  const detailId = "rp-week-detail";

  return (
    <section
      className="rp-board"
      aria-labelledby="rm-weeks-title"
      aria-busy={locked || undefined}
    >
      <h2 id="rm-weeks-title" className="sr-only">
        Các tuần học
      </h2>

      <nav className="rp-rail" aria-label="Các tuần của lộ trình">
        <ol className="list-reset">
          {weeks.map((week, index) => {
            const state = weekState(week, currentWeek);
            const isShown = index === shownIndex;
            const percent = percentOf(week, weekProgress.get(week.weekNumber));
            return (
              <li
                key={week.publicId}
                className={cx(
                  "rp-stop",
                  `is-${state}`,
                  currentWeek === week.weekNumber && "is-now",
                )}
              >
                <button
                  type="button"
                  ref={(el) => {
                    stops.current[index] = el;
                  }}
                  aria-current={isShown ? "step" : undefined}
                  aria-controls={detailId}
                  tabIndex={isShown ? 0 : -1}
                  onClick={() => choose(index)}
                  onKeyDown={onRailKey(index)}
                >
                  <span className="rp-node" aria-hidden="true">
                    {state === "done" ? <Icon name="check" /> : week.weekNumber}
                  </span>
                  <span className="rp-stop-text">
                    <span className="rp-stop-title">
                      Tuần {week.weekNumber}
                      <span className="rp-stop-dates">{weekDates(week)}</span>
                    </span>
                    <span className="rp-stop-sub">
                      {state === "current" || state === "late"
                        ? `${WEEK_STATE[state].label} · `
                        : ""}
                      {percent}%
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="rp-detail" id={detailId}>
        <header className="rp-detail-head">
          <div>
            <h3 tabIndex={-1} ref={detail}>
              Tuần {shown.weekNumber}
              <span className="sr-only"> trên {weeks.length}</span>
              <span className="rp-detail-dates">{weekDates(shown)}</span>
            </h3>
          </div>
          <div className="rp-detail-state">
            <span className={cx("rp-state", `is-${shownState}`)}>
              {WEEK_STATE[shownState].icon && (
                <Icon name={WEEK_STATE[shownState].icon} />
              )}
              {WEEK_STATE[shownState].label}
            </span>
            <span className="rp-week-figure">
              <strong className="num">{shownPercent}%</strong> ·{" "}
              {formatMinutes(shown.totalMinutes)}
            </span>
          </div>
        </header>
        <div className="rp-week-bar" aria-hidden="true">
          <span style={{ width: `${shownPercent}%` }} />
        </div>

        <ul className="list-reset rp-items">
          {shown.items.map((item) => (
            <RoadmapItemRow
              key={item.publicId}
              item={item}
              parts={
                item.partCount > 1 ? parts.get(item.skill.publicId) : undefined
              }
              pending={pending.has(item.publicId)}
              locked={locked || readOnly}
              onToggle={onToggleItem}
            />
          ))}
        </ul>

        <div className="rp-step">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={shownIndex === 0}
            onClick={() => choose(shownIndex - 1, true)}
          >
            <Icon name="arrowL" /> Tuần trước
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={shownIndex === weeks.length - 1}
            onClick={() => choose(shownIndex + 1, true)}
          >
            Tuần sau <Icon name="arrowR" />
          </button>
        </div>
      </div>
    </section>
  );
}
