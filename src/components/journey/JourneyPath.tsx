import type { CSSProperties } from "react";

import { cx } from "../../shared/cx";
import Icon from "../Icon";
import type { IconName } from "../Icon";

export type JourneyStop = {
  id: string;
  label: string;
  hint?: string;
  /** Replaces the default state text ("Đang đi"...), e.g. "Chặng 1". */
  stateLabel?: string;
  /** Replaces the state icon inside the dot, e.g. a step number. */
  marker?: string;
  state: "done" | "current" | "locked";
};

const STATE_ICON: Record<JourneyStop["state"], IconName> = {
  done: "check",
  current: "flag",
  locked: "lock",
};

// Text label next to the icon, so state is never colour-only.
const STATE_LABEL: Record<JourneyStop["state"], string> = {
  done: "Đã qua",
  current: "Đang đi",
  locked: "Chưa mở",
};

/**
 * A trail of stops ("chặng") joined by a dotted line. Vertical everywhere;
 * `orientation="horizontal"` only takes effect from 768px up.
 */
export function JourneyPath({
  stops,
  orientation = "vertical",
  className,
  "aria-label": ariaLabel,
}: {
  stops: JourneyStop[];
  orientation?: "vertical" | "horizontal";
  className?: string;
  "aria-label"?: string;
}) {
  if (stops.length === 0) return null;
  return (
    <ol
      aria-label={ariaLabel}
      className={cx(
        "jr-path",
        orientation === "horizontal"
          ? "jr-path--horizontal"
          : "jr-path--vertical",
        className,
      )}
    >
      {stops.map((stop, index) => (
        <li
          key={stop.id}
          className={cx("jr-stop", `jr-stop--${stop.state}`)}
          style={{ "--i": index } as CSSProperties}
          aria-current={
            stop.state === "current" && !stop.stateLabel && !stop.marker
              ? "step"
              : undefined
          }
        >
          <span className="jr-dot">
            {stop.marker ? (
              <span className="jr-marker" aria-hidden="true">
                {stop.marker}
              </span>
            ) : (
              <Icon name={STATE_ICON[stop.state]} />
            )}
          </span>
          <div className="jr-body">
            <span className="jr-state">
              {stop.stateLabel ?? STATE_LABEL[stop.state]}
            </span>
            <strong className="jr-label">{stop.label}</strong>
            {stop.hint ? <span className="jr-hint">{stop.hint}</span> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
