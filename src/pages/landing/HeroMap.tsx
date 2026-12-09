import type { CSSProperties } from "react";

import Icon from "../../components/Icon";
import type { IconName } from "../../components/Icon";
import Mascot from "../../components/Mascot";
import { cx } from "../../shared/cx";

type Landmark = {
  id: string;
  label: string;
  /** Text state, so the stop never relies on colour alone. */
  state: string;
  kind: "done" | "here" | "next" | "goal";
  /** Horizontal position on the route track, 0 (left) to 1 (right). */
  x: number;
};

// An example learner on the "Backend Web" graph (same skills as heroGraph).
const LANDMARKS: Landmark[] = [
  {
    id: "js-http",
    label: "JS/TS & HTTP",
    state: "Đã qua",
    kind: "done",
    x: 0.5,
  },
  {
    id: "node",
    label: "Node.js & Express",
    state: "Bạn ở đây",
    kind: "here",
    x: 0.04,
  },
  {
    id: "nest",
    label: "NestJS cơ bản",
    state: "Chặng kế tiếp",
    kind: "next",
    x: 0.62,
  },
  {
    id: "jwt",
    label: "Authentication & JWT",
    state: "Chưa mở",
    kind: "next",
    x: 0.16,
  },
  {
    id: "rbac",
    label: "Authorization & RBAC",
    state: "Mục tiêu",
    kind: "goal",
    x: 0.78,
  },
];

const KIND_ICON: Record<Landmark["kind"], IconName> = {
  done: "check",
  here: "compass",
  next: "lock",
  goal: "flag",
};

/** Index of the "Bạn ở đây" stop: the route is solid up to it, dotted after. */
const HERE = LANDMARKS.findIndex((l) => l.kind === "here");

// Route in a 100×100 box stretched over the dot track; each stop sits at the
// middle of its row, and the curve leaves and enters every stop vertically.
const point = (i: number) => ({
  x: LANDMARKS[i].x * 100,
  y: ((i + 0.5) / LANDMARKS.length) * 100,
});
const segment = (from: number, to: number) => {
  let d = `M${point(from).x} ${point(from).y}`;
  for (let i = from + 1; i <= to; i += 1) {
    const a = point(i - 1);
    const b = point(i);
    const bend = (b.y - a.y) * 0.6;
    d += ` C${a.x} ${a.y + bend} ${b.x} ${b.y - bend} ${b.x} ${b.y}`;
  }
  return d;
};
const TRAVELED = segment(0, HERE);
const AHEAD = segment(HERE, LANDMARKS.length - 1);

/** Hero illustration: a winding route from "Bạn ở đây" to the goal skill. */
export function HeroMap() {
  return (
    <figure className="lp-map" aria-labelledby="lp-map-cap">
      <figcaption id="lp-map-cap" className="lp-map-head">
        <span className="small strong">Ví dụ lộ trình của một bạn học</span>
        <span className="chip">Backend Web</span>
      </figcaption>

      <div
        className="lp-map-field"
        style={{ "--rows": LANDMARKS.length, "--here": HERE } as CSSProperties}
      >
        <svg
          className="lp-map-route"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path className="lp-map-ahead" d={AHEAD} />
          <path className="lp-map-traveled" d={TRAVELED} />
        </svg>

        <ol className="lp-map-stops">
          {LANDMARKS.map((stop, i) => (
            <li
              key={stop.id}
              className={cx("lp-map-stop", `lp-map-stop--${stop.kind}`)}
              style={{ "--i": i, "--x": stop.x } as CSSProperties}
              aria-current={stop.kind === "here" ? "location" : undefined}
            >
              <span className="lp-map-dot">
                <Icon name={KIND_ICON[stop.kind]} />
              </span>
              <span className="lp-map-card">
                <span className="lp-map-state">{stop.state}</span>
                <strong className="lp-map-label">{stop.label}</strong>
              </span>
            </li>
          ))}
        </ol>

        <Mascot className="lp-map-bear" />
      </div>

      <p className="lp-map-foot subtle">
        Nét liền: đoạn đã đi. Nét chấm: đoạn còn lại, theo thứ tự tiên quyết.
      </p>
    </figure>
  );
}
