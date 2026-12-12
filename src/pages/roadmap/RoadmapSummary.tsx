import type { Ref } from "react";

import Icon from "../../components/Icon";
import { Skeleton } from "../../components/Skeleton";
import { cx } from "../../shared/cx";
import type {
  Roadmap,
  RoadmapProgress,
  RoadmapQuota,
} from "../../types/roadmapTypes";
import { GenerateButton, GeneratingNote } from "./GenerateButton";
import {
  basisText,
  formatDate,
  formatMinutes,
  quotaText,
} from "./roadmapFormat";

function StatusChip({ progress }: { progress: RoadmapProgress }) {
  const behind = progress.status === "BEHIND";
  return (
    <span className={cx("chip", behind ? "chip-partial" : "chip-mastered")}>
      <Icon name={behind ? "alert" : "check"} />
      {behind ? `Chậm ${progress.weeksBehind} tuần` : "Đúng tiến độ"}
    </span>
  );
}

const weekText = (progress: RoadmapProgress) =>
  progress.currentWeek > progress.totalWeeks
    ? `Đã qua tuần cuối (${progress.totalWeeks} tuần)`
    : `Tuần ${progress.currentWeek}/${progress.totalWeeks}`;

/**
 * The strip under the heading: one figure (share of the plan done), the bar,
 * the facts in one line, and regenerate with today's quota.
 */
export function RoadmapSummary({
  roadmap,
  progress,
  progressFailed,
  onRetryProgress,
  headingRef,
  quota,
  generating,
  saving,
  announcement,
  onRegenerate,
}: {
  roadmap: Roadmap;
  /** `null` while it reloads after a new roadmap. */
  progress: RoadmapProgress | null;
  /** Progress could not be loaded, so there is nothing to wait for. */
  progressFailed: boolean;
  onRetryProgress: () => void;
  /** Receives focus after a new roadmap appears. */
  headingRef: Ref<HTMLHeadingElement>;
  quota: RoadmapQuota;
  generating: boolean;
  /** Item ticks are still being saved; regenerating waits for them. */
  saving: boolean;
  /** Short polite update after the learner ticks an item. */
  announcement: string;
  onRegenerate: () => void;
}) {
  const percent = progress ? Math.round(progress.totalPercent) : 0;
  const noQuota = quota.remaining <= 0;
  const basis = basisText(roadmap.deadline, roadmap.hoursPerWeek);

  return (
    <section className="rp-strip" aria-labelledby="rm-summary-title">
      <h2
        id="rm-summary-title"
        className="sr-only"
        tabIndex={-1}
        ref={headingRef}
      >
        Tổng quan lộ trình
      </h2>

      {progress ? (
        <div className="rp-progress">
          <p className="rp-figure">
            <span className="num">{percent}</span>
            <span className="rp-figure-unit">%</span>
          </p>
          <div className="rp-progress-main">
            <p className="rp-progress-head">
              <span>
                Đã học {formatMinutes(progress.doneMinutes)} trên{" "}
                {formatMinutes(progress.totalMinutes)}
              </span>
              <StatusChip progress={progress} />
            </p>
            <div
              className="rp-bar"
              role="progressbar"
              aria-label="Tiến độ cả lộ trình"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={`${percent}%`}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
            <ul className="rp-facts list-reset">
              <li>
                Xong {progress.skillsCompleted}/{progress.skillsTotal} kỹ năng
              </li>
              <li>{weekText(progress)}</li>
              <li>Tạo ngày {formatDate(roadmap.generatedAt)}</li>
            </ul>
            {basis && <p className="rp-basis">{basis}</p>}
          </div>
        </div>
      ) : progressFailed ? (
        <div className="rp-progress-failed">
          <p className="muted">Chưa tải được tiến độ lộ trình.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRetryProgress}
          >
            Thử lại
          </button>
        </div>
      ) : (
        <div
          className="rp-progress"
          role="status"
          aria-label="Đang tải tiến độ"
        >
          <Skeleton width="6rem" height="3.5rem" />
          <Skeleton height="0.625rem" />
        </div>
      )}
      <p className="sr-only" role="status">
        {announcement}
      </p>

      <div className="rp-regen">
        <GenerateButton
          label="Tạo lại lộ trình"
          generating={generating}
          disabled={noQuota || saving}
          describedBy="rm-quota"
          onClick={onRegenerate}
        />
        <p id="rm-quota" className="small muted">
          {quotaText(quota)}
          {noQuota
            ? " Bạn vẫn học tiếp và tick lộ trình này như bình thường."
            : ""}
          {saving
            ? " Đang lưu các mục bạn vừa tick, bạn tạo lại được ngay khi lưu xong."
            : ""}
        </p>
      </div>
      <GeneratingNote generating={generating} replacing />
    </section>
  );
}
