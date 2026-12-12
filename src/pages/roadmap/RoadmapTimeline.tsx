import { useMemo, useState } from "react";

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
import { weekDates } from "./roadmapFormat";

type WeekState = "done" | "current" | "late" | "upcoming";

// Text and icon next to the colour, so the state is never colour-only.
const WEEK_STATE: Record<
  Exclude<WeekState, "upcoming">,
  { label: string; icon: IconName; chip: string }
> = {
  done: { label: "Đã xong", icon: "check", chip: "chip-mastered" },
  current: { label: "Tuần này", icon: "flag", chip: "chip-info" },
  late: { label: "Đang chậm", icon: "alert", chip: "chip-partial" },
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

/** Weeks behind plus the current one; the last week once the plan is over. */
const weeksToOpen = (progress: RoadmapProgress): ReadonlySet<number> => {
  const current = Math.min(progress.currentWeek, progress.totalWeeks);
  const from = Math.min(progress.earliestIncompleteWeek ?? current, current);
  const open = new Set<number>();
  for (let n = from; n <= current; n += 1) open.add(n);
  return open;
};

function WeekCard({
  week,
  state,
  current,
  progress,
  open,
  onToggleOpen,
  parts,
  pending,
  locked,
  onToggleItem,
}: {
  week: Week;
  state: WeekState;
  /** This is the plan's current week (also true when it is already done). */
  current: boolean;
  progress: WeekProgress | undefined;
  open: boolean;
  onToggleOpen: () => void;
  parts: Map<string, SkillParts>;
  pending: ReadonlySet<string>;
  locked: boolean;
  onToggleItem: (item: Item, done: boolean) => void;
}) {
  const bodyId = `rm-week-${week.publicId}`;
  const percent = progress ? Math.round(progress.percent) : null;
  const badge = state === "upcoming" ? null : WEEK_STATE[state];
  // A finished current week keeps both facts: it is this week, and it is done.
  const badgeLabel =
    badge && state === "done" && current
      ? `${WEEK_STATE.current.label} · ${badge.label}`
      : badge?.label;

  return (
    <li
      className={cx(
        "week rm-week",
        current && "is-current",
        state === "late" && "is-late",
        state === "done" && "is-done",
      )}
    >
      <h3 className="rm-week-h">
        <button
          type="button"
          className="week-head"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggleOpen}
        >
          <span className="week-num" aria-hidden="true">
            {week.weekNumber}
          </span>
          <span className="od-field">
            <span className="strong">
              Tuần {week.weekNumber} ·{" "}
              <span className="rm-dates">{weekDates(week)}</span>
            </span>
            <span className="small muted">
              {week.items.length} mục học
              {percent !== null ? ` · xong ${percent}%` : ""}
            </span>
          </span>
          <span className="week-right">
            {badge && (
              <span className={cx("chip", badge.chip)}>
                <Icon name={badge.icon} />
                {badgeLabel}
              </span>
            )}
            {percent !== null && (
              <span className="progress week-mini" aria-hidden="true">
                <span style={{ width: `${percent}%` }} />
              </span>
            )}
          </span>
          <Icon name="chevronDown" className="chev" />
        </button>
      </h3>
      <div id={bodyId} className="week-body" hidden={!open}>
        {week.objective && <p className="week-objective">{week.objective}</p>}
        <ul className="list-reset rm-items">
          {week.items.map((item) => (
            <RoadmapItemRow
              key={item.publicId}
              item={item}
              parts={
                item.partCount > 1 ? parts.get(item.skill.publicId) : undefined
              }
              pending={pending.has(item.publicId)}
              locked={locked}
              onToggle={onToggleItem}
            />
          ))}
        </ul>
      </div>
    </li>
  );
}

/**
 * Week-by-week plan. The current week and weeks that fell behind start open;
 * the learner can open or close any week. Remount (key) for a new roadmap.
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
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  // Decided once, when progress first arrives, so a week does not snap shut
  // the moment its last item is ticked.
  const [startOpen, setStartOpen] = useState<ReadonlySet<number> | null>(null);
  if (startOpen === null && progress) setStartOpen(weeksToOpen(progress));
  const parts = useMemo(() => splitSkillParts(roadmap), [roadmap]);
  const currentWeek = progress?.currentWeek ?? null;
  const weekProgress = new Map(
    (progress?.weeks ?? []).map((w) => [w.weekNumber, w]),
  );

  return (
    <section
      className="od-stack"
      aria-labelledby="rm-weeks-title"
      aria-busy={locked || undefined}
    >
      <h2 id="rm-weeks-title" className="h3">
        Các tuần học
      </h2>
      <ol className="timeline list-reset">
        {roadmap.weeks.map((week) => {
          const state = weekState(week, currentWeek);
          const open =
            toggled[week.publicId] ??
            (startOpen
              ? startOpen.has(week.weekNumber)
              : week.weekNumber === 1);
          return (
            <WeekCard
              key={week.publicId}
              week={week}
              state={state}
              current={currentWeek === week.weekNumber}
              progress={weekProgress.get(week.weekNumber)}
              open={open}
              onToggleOpen={() =>
                setToggled((prev) => ({ ...prev, [week.publicId]: !open }))
              }
              parts={parts}
              pending={pending}
              locked={locked || readOnly}
              onToggleItem={onToggleItem}
            />
          );
        })}
      </ol>
    </section>
  );
}
