import { useEffect, useRef } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent } from "react";

import { NODE_H, NODE_W } from "../../shared/graphExplore";
import type { ExploreIndex, ExploreLayout } from "../../shared/graphExplore";
import { cx } from "../../shared/cx";
import { STATUS_LABEL } from "../../shared/skillGraph";
import type { NodeResult } from "../../shared/skillGraph";

interface ExplorerGraphProps {
  index: ExploreIndex;
  layout: ExploreLayout;
  results: Record<string, NodeResult>;
  targets: Set<string>;
  selected: string | null;
  /** Scale of the drawing, 1 = layout size. */
  zoom: number;
  /** No status marks and no target stars (a graph with no assessment). */
  plain?: boolean;
  /**
   * Skills of the path to show: its edges are drawn strong, everything else
   * is toned down. Without it only the selected skill's own edges are lit.
   */
  focus?: ReadonlySet<string> | null;
  onSelect: (slug: string) => void;
  onToggle: (slug: string) => void;
  label: string;
}

const LINE_CHARS = 21;

/** Splits a skill name over at most two lines of about LINE_CHARS letters. */
const wrap = (name: string): string[] => {
  const lines: string[] = [];
  let line = "";
  for (const word of name.split(" ")) {
    if (line && (line + " " + word).length > LINE_CHARS) {
      lines.push(line);
      line = word;
    } else {
      line = line ? line + " " + word : word;
    }
  }
  lines.push(line);
  if (lines.length <= 2) return lines;
  const rest = lines.slice(1).join(" ");
  return [
    lines[0],
    rest.length > LINE_CHARS ? rest.slice(0, LINE_CHARS - 1) + "…" : rest,
  ];
};

/** Status mark at the right of a node: tick, half disc or empty ring. */
const StatusMark = ({
  status,
}: {
  status: NodeResult["status"] | undefined;
}) => (
  <g className={cx("xg-mark", status && `m-${status}`)} aria-hidden="true">
    <circle r="10" />
    {status === "MASTERED" && <path d="m-4.5 0.2 3.2 3.2 5.8-6.4" />}
    {status === "PARTIAL" && (
      <path className="half" d="M0-10a10 10 0 0 1 0 20z" />
    )}
  </g>
);

/**
 * Skill graph that opens step by step: the entry skills first, then the
 * follow-ups of each skill you open. Presentational: the parent owns what is
 * open, selected and zoomed.
 */
const ExplorerGraph = ({
  index,
  layout,
  results,
  targets,
  selected,
  zoom,
  plain = false,
  focus = null,
  onSelect,
  onToggle,
  label,
}: ExplorerGraphProps) => {
  const scroller = useRef<HTMLDivElement>(null);

  // Bring the selected skill into view when it is off screen.
  useEffect(() => {
    const box = scroller.current;
    const node = selected ? layout.pos[selected] : undefined;
    if (!box || !node) return;
    const left = node.x * zoom;
    const top = node.y * zoom;
    const w = NODE_W * zoom;
    const h = NODE_H * zoom;
    const outside =
      left < box.scrollLeft ||
      left + w > box.scrollLeft + box.clientWidth ||
      top < box.scrollTop ||
      top + h > box.scrollTop + box.clientHeight;
    if (!outside) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches;
    box.scrollTo({
      left: left + w / 2 - box.clientWidth / 2,
      top: top + h / 2 - box.clientHeight / 2,
      behavior: smooth ? "smooth" : "auto",
    });
    // Only a new selection scrolls, not a zoom or a re-layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const press = (run: () => void) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      run();
    }
  };

  return (
    <div className="xg-scroll" ref={scroller}>
      <svg
        className="xg"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        width={layout.width * zoom}
        height={layout.height * zoom}
        role="group"
        aria-label={label}
      >
        <g>
          {layout.edges.map((edge) => {
            const onPath = focus
              ? focus.has(edge.from) && focus.has(edge.to)
              : selected === edge.from || selected === edge.to;
            return (
              <path
                key={`${edge.from}>${edge.to}`}
                className={cx(
                  "xg-edge",
                  onPath && "lit",
                  focus && !onPath && "dim",
                )}
                style={{ "--i": layout.pos[edge.to].order } as CSSProperties}
                d={edge.d}
                pathLength={1}
              />
            );
          })}
        </g>
        <g>
          {layout.nodes.map((node) => {
            const skill = index.bySlug.get(node.slug);
            if (!skill) return null;
            const result = results[node.slug];
            const lines = wrap(skill.name);
            const isTarget = targets.has(node.slug);
            const status = result
              ? STATUS_LABEL[result.status]
              : "Chưa đánh giá";
            const open = (e: MouseEvent) => {
              e.stopPropagation();
              onSelect(node.slug);
            };
            const toggle = (e: MouseEvent) => {
              e.stopPropagation();
              onToggle(node.slug);
            };
            return (
              <g
                key={node.slug}
                className={cx(
                  "xg-pos",
                  focus && !focus.has(node.slug) && "dim",
                  focus?.has(node.slug) && selected !== node.slug && "on",
                )}
                style={
                  {
                    transform: `translate(${node.x}px, ${node.y}px)`,
                    "--i": node.order,
                  } as CSSProperties
                }
              >
                <g
                  className={cx(
                    "xg-node",
                    result && `st-${result.status}`,
                    result?.source === "INFERRED" && "inferred",
                    isTarget && "target",
                    selected === node.slug && "selected",
                  )}
                >
                  <g
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected === node.slug}
                    aria-label={`${skill.name}. ${status}${isTarget ? ". Kỹ năng mục tiêu" : ""}`}
                    onClick={open}
                    onKeyDown={press(() => onSelect(node.slug))}
                  >
                    <title>{skill.name}</title>
                    <rect width={NODE_W} height={NODE_H} rx="14" />
                    <text
                      x="18"
                      y={lines.length === 1 ? NODE_H / 2 + 5 : NODE_H / 2 - 7}
                    >
                      {lines.map((line, i) => (
                        <tspan key={i} x="18" dy={i === 0 ? 0 : 19}>
                          {line}
                        </tspan>
                      ))}
                    </text>
                    {!plain && (
                      <g transform={`translate(${NODE_W - 40} ${NODE_H / 2})`}>
                        <StatusMark status={result?.status} />
                      </g>
                    )}
                    {isTarget && (
                      <g
                        className="xg-star"
                        transform="translate(0 0)"
                        aria-hidden="true"
                      >
                        <circle cx="0" cy="0" r="11" />
                        <path d="m0-6 1.8 3.7 4.1.6-3 2.9.7 4.1L0 3.3l-3.6 2 .7-4.1-3-2.9 4.1-.6z" />
                      </g>
                    )}
                  </g>
                  {node.childCount > 0 && (
                    <g
                      className="xg-toggle"
                      role="button"
                      tabIndex={0}
                      aria-expanded={node.expanded}
                      aria-label={`${node.expanded ? "Thu gọn" : "Mở"} ${node.childCount} kỹ năng học tiếp sau ${skill.name}`}
                      transform={`translate(${NODE_W} ${NODE_H / 2})`}
                      onClick={toggle}
                      onKeyDown={press(() => onToggle(node.slug))}
                    >
                      <circle r="13" />
                      {node.expanded ? (
                        <path d="M-5 0h10" />
                      ) : (
                        <text textAnchor="middle" y="4.5">
                          +{node.childCount}
                        </text>
                      )}
                    </g>
                  )}
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};

export default ExplorerGraph;
