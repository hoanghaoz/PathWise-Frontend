import type { Ref } from "react";

import type { RoadmapQuota } from "../../types/roadmapTypes";
import { GenerateButton, GeneratingNote } from "./GenerateButton";
import { quotaText } from "./roadmapFormat";

/**
 * The only thing above the weeks: regenerate and what is left of today's
 * quota. Progress numbers live on their own screen (/progress).
 */
export function RoadmapSummary({
  headingRef,
  quota,
  generating,
  saving,
  announcement,
  onRegenerate,
}: {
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
  const noQuota = quota.remaining <= 0;

  return (
    <section className="rp-regen-bar" aria-labelledby="rm-summary-title">
      <h2
        id="rm-summary-title"
        className="sr-only"
        tabIndex={-1}
        ref={headingRef}
      >
        Lộ trình
      </h2>
      <p className="sr-only" role="status">
        {announcement}
      </p>
      <GenerateButton
        label="Tạo lại lộ trình"
        generating={generating}
        disabled={noQuota || saving}
        describedBy="rm-quota"
        onClick={onRegenerate}
      />
      <p id="rm-quota" className="rp-quota">
        {quotaText(quota)}
        {saving ? " Đang lưu…" : ""}
      </p>
      <GeneratingNote generating={generating} replacing />
    </section>
  );
}
