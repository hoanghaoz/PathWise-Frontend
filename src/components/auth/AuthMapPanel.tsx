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
  /** Horizontal position of the dot on the trail, in % of the scene width. */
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
        x: 14,
      },
      {
        id: "back",
        state: "Tiếp theo",
        label: "Quay lại chỗ bạn dừng",
        hint: "Hồ sơ và lộ trình lưu theo tài khoản",
        kind: "next",
        x: 80,
      },
      {
        id: "mark",
        state: "Sau đó",
        label: "Đánh dấu phần đã học",
        hint: "Tiến độ từng tuần được cập nhật",
        kind: "next",
        x: 20,
      },
      {
        id: "goal",
        state: "Đích đến",
        label: "Kỹ năng mục tiêu",
        kind: "goal",
        x: 78,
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
        x: 14,
      },
      {
        id: "goal-setup",
        state: "Tiếp theo",
        label: "Khai báo mục tiêu",
        hint: "Hướng học và kỹ năng muốn đạt",
        kind: "next",
        x: 80,
      },
      {
        id: "quiz",
        state: "Sau đó",
        label: "Làm quiz đầu vào",
        hint: "Biết bạn đã nắm kỹ năng nào",
        kind: "next",
        x: 20,
      },
      {
        id: "roadmap",
        state: "Đích đến",
        label: "Nhận lộ trình theo tuần",
        kind: "goal",
        x: 78,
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

/**
 * Desktop (>= 960px) scene of the login/register screens: one winding trail
 * of what happens next, a vertical flow of stop rows. Each row (except the
 * last) carries a connector segment drawn in its own 100x100 box, from this
 * stop's dot to the next one's, so the trail follows however tall the rows
 * grow. Decoration only (the lead and the form say the same), so the panel
 * is aria-hidden and holds nothing focusable.
 */
export function AuthMapPanel({
  journey,
  note,
}: {
  journey: AuthJourney;
  note?: string;
}) {
  const { title, stops } = COPY[journey];
  const first = stops[0];
  return (
    <div className="am-panel" aria-hidden="true">
      <div className="am-scene">
        <div className="am-head">
          <p className="am-eyebrow">Hành trình của bạn</p>
          <p className="am-title">{title}</p>
        </div>
        <div className="am-start" style={{ "--x": first.x } as CSSProperties}>
          {note ? (
            <CompanionNote className="am-companion">{note}</CompanionNote>
          ) : (
            <Mascot className="am-bear" />
          )}
        </div>
        <ol className="am-stops">
          {stops.map((stop, i) => {
            const next = stops[i + 1];
            return (
              <li
                key={stop.id}
                className={cx(
                  "am-stop",
                  `am-stop--${stop.kind}`,
                  i === 0 && "am-stop--solid",
                  stop.x > 50 && "am-stop--flip",
                )}
                style={{ "--i": i, "--x": stop.x } as CSSProperties}
              >
                <div className="am-row">
                  <span className="am-pin">
                    <span className="am-dot">
                      <Icon name={KIND_ICON[stop.kind]} />
                    </span>
                  </span>
                  <span className="am-text">
                    <span className="am-state">{stop.state}</span>
                    <strong className="am-label">{stop.label}</strong>
                    {stop.hint ? (
                      <span className="am-hint">{stop.hint}</span>
                    ) : null}
                  </span>
                </div>
                {next ? (
                  <div className="am-leg">
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      focusable="false"
                    >
                      <path
                        d={`M${stop.x} 0 C${stop.x} 85 ${next.x} 15 ${next.x} 100`}
                      />
                    </svg>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/**
 * Phones/tablets (< 960px): a compact strip above the form, the bear then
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
