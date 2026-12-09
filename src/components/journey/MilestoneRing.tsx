import { useId } from "react";

/**
 * Progress ring over the design's `.ring`. `pathLength="100"` lets the dash
 * values be plain percentages whatever the radius is.
 */
export function MilestoneRing({
  done,
  total,
  label,
}: {
  done: number;
  total: number;
  label: string;
}) {
  const safeTotal = total > 0 ? Math.floor(total) : 0;
  const safeDone = Math.min(Math.max(Math.floor(done) || 0, 0), safeTotal);
  const captionId = useId();
  const percent = safeTotal > 0 ? (safeDone / safeTotal) * 100 : 0;

  return (
    <figure className="jr-ring">
      <svg
        className="ring"
        viewBox="0 0 120 120"
        role="img"
        aria-labelledby={captionId}
      >
        <circle className="bg" cx="60" cy="60" r="50" />
        <circle
          className="fg"
          cx="60"
          cy="60"
          r="50"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={100 - percent}
        />
        <text x="60" y="58" textAnchor="middle" dominantBaseline="central">
          {safeDone}/{safeTotal}
        </text>
        <text
          className="jr-ring-unit"
          x="60"
          y="80"
          textAnchor="middle"
          dominantBaseline="central"
        >
          chặng
        </text>
      </svg>
      <figcaption id={captionId} className="jr-ring-label">
        {label}: {safeDone}/{safeTotal} chặng
      </figcaption>
    </figure>
  );
}
