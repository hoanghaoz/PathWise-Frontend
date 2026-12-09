import type { CSSProperties } from "react";

import { cx } from "../../shared/cx";
import Icon from "../Icon";
import type { IconName } from "../Icon";
import { CompanionNote } from "../journey/CompanionNote";
import Mascot from "../Mascot";

export type AuthJourney = "login" | "register";

type MapStop = {
  id: string;
  /** Text state, so a stop never relies on colour alone. */
  state: string;
  label: string;
  hint?: string;
  kind: "here" | "next" | "goal";
  /** Horizontal position on the route track, 0 (left) to 1 (right). */
  x: number;
};

type JourneyCopy = {
  title: string;
  stops: MapStop[];
  /** Three short labels for the phone/tablet strip. */
  strip: [string, string, string];
};

// Only steps the app really has: onboarding, the entry quiz, the weekly roadmap.
const COPY: Record<AuthJourney, JourneyCopy> = {
  login: {
    title: "Tiếp tục chặng của bạn",
    stops: [
      {
        id: "in",
        state: "Bạn ở đây",
        label: "Đăng nhập",
        kind: "here",
        x: 0,
      },
      {
        id: "back",
        state: "Tiếp theo",
        label: "Quay lại chỗ bạn dừng",
        hint: "Hồ sơ và lộ trình lưu theo tài khoản",
        kind: "next",
        x: 0.55,
      },
      {
        id: "mark",
        state: "Sau đó",
        label: "Đánh dấu phần đã học",
        hint: "Tiến độ từng tuần được cập nhật",
        kind: "next",
        x: 0.12,
      },
      {
        id: "goal",
        state: "Đích đến",
        label: "Kỹ năng mục tiêu",
        kind: "goal",
        x: 0.68,
      },
    ],
    strip: ["Quay lại lộ trình", "Đánh dấu đã học", "Kỹ năng mục tiêu"],
  },
  register: {
    title: "Bắt đầu hành trình của bạn",
    stops: [
      {
        id: "account",
        state: "Bạn ở đây",
        label: "Tạo tài khoản",
        kind: "here",
        x: 0,
      },
      {
        id: "goal-setup",
        state: "Tiếp theo",
        label: "Khai báo mục tiêu",
        hint: "Hướng học và kỹ năng muốn đạt",
        kind: "next",
        x: 0.55,
      },
      {
        id: "quiz",
        state: "Sau đó",
        label: "Làm quiz đầu vào",
        hint: "Biết bạn đã nắm kỹ năng nào",
        kind: "next",
        x: 0.12,
      },
      {
        id: "roadmap",
        state: "Đích đến",
        label: "Nhận lộ trình theo tuần",
        kind: "goal",
        x: 0.68,
      },
    ],
    strip: ["Khai báo mục tiêu", "Làm quiz đầu vào", "Nhận lộ trình tuần"],
  },
};

const KIND_ICON: Record<MapStop["kind"], IconName> = {
  here: "compass",
  next: "route",
  goal: "flag",
};

// Route in a 100×100 box stretched over the stop track; each stop sits at the
// middle of its row and the curve leaves and enters every stop vertically.
// It starts at the top edge, right under the bear's feet.
const routePath = (stops: MapStop[]) => {
  const point = (i: number) => ({
    x: stops[i].x * 100,
    y: ((i + 0.5) / stops.length) * 100,
  });
  let d = `M${point(0).x} 0 L${point(0).x} ${point(0).y}`;
  for (let i = 1; i < stops.length; i += 1) {
    const a = point(i - 1);
    const b = point(i);
    const bend = (b.y - a.y) * 0.6;
    d += ` C${a.x} ${a.y + bend} ${b.x} ${b.y - bend} ${b.x} ${b.y}`;
  }
  return d;
};

/**
 * Desktop (>= 900px) side panel of the login/register screens: a short
 * winding route of what happens next, with the bear at the first stop.
 * Decoration is aria-hidden; the stops stay short real text.
 */
export function AuthMapPanel({
  journey,
  note,
}: {
  journey: AuthJourney;
  note?: string;
}) {
  const { title, stops } = COPY[journey];
  return (
    <div className="am-panel">
      <p className="am-title">{title}</p>
      {note ? (
        <CompanionNote className="am-companion">{note}</CompanionNote>
      ) : (
        <Mascot className="am-bear" />
      )}
      <div
        className="am-field"
        style={{ "--rows": stops.length } as CSSProperties}
      >
        <svg
          className="am-route"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d={routePath(stops)} />
        </svg>
        <ol className="am-stops" aria-label="Các chặng tiếp theo">
          {stops.map((stop, i) => (
            <li
              key={stop.id}
              className={cx("am-stop", `am-stop--${stop.kind}`)}
              style={{ "--i": i, "--x": stop.x } as CSSProperties}
            >
              <span className="am-dot" aria-hidden="true">
                <Icon name={KIND_ICON[stop.kind]} />
              </span>
              <span className="am-card">
                <span className="am-state">{stop.state}</span>
                <strong className="am-label">{stop.label}</strong>
                {stop.hint ? (
                  <span className="am-hint">{stop.hint}</span>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/**
 * Phones/tablets (< 900px): a compact strip above the form, the bear then
 * three small stops. Purely decorative (the lead text says the same).
 */
export function AuthRouteStrip({ journey }: { journey: AuthJourney }) {
  return (
    <div className="am-strip" aria-hidden="true">
      <Mascot className="am-strip-bear" />
      {COPY[journey].strip.map((label, i) => (
        <span
          key={label}
          className={cx("am-strip-stop", i === 2 && "am-strip-stop--goal")}
          style={{ "--i": i } as CSSProperties}
        >
          <span className="am-strip-dot" />
          <span className="am-strip-label">{label}</span>
        </span>
      ))}
    </div>
  );
}
