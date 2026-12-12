import { motion, useReducedMotion } from "framer-motion";
import type { CSSProperties } from "react";

import { cx } from "../../shared/cx";
import { GRAPH_EDGES, GRAPH_NODES, GRAPH_STATUS_LABEL } from "./landingContent";
import type { GraphNode } from "./landingContent";

type Layout = "wide" | "compact";

const position = (node: GraphNode, layout: Layout) =>
  layout === "wide" ? node.at : node.atCompact;

/** A smooth S-curve between two points given in percent of the frame. */
const edgePath = (
  from: [number, number],
  to: [number, number],
  layout: Layout,
) => {
  const [x1, y1] = from;
  const [x2, y2] = to;
  if (layout === "wide") {
    const mx = (x1 + x2) / 2;
    return `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
  }
  const my = (y1 + y2) / 2;
  return `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`;
};

const byId = new Map(GRAPH_NODES.map((node) => [node.id, node]));

const Edges = ({ layout }: { layout: Layout }) => {
  const reduce = useReducedMotion();
  return (
    <svg
      className={cx("pwl-edges", `pwl-edges--${layout}`)}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {GRAPH_EDGES.map((edge, i) => {
        const from = byId.get(edge.from);
        const to = byId.get(edge.to);
        if (!from || !to) return null;
        return (
          <motion.path
            key={`${edge.from}-${edge.to}`}
            className={cx("pwl-edge", edge.idle && "is-idle")}
            d={edgePath(position(from, layout), position(to, layout), layout)}
            vectorEffect="non-scaling-stroke"
            initial={reduce ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.5 }}
          />
        );
      })}
    </svg>
  );
};

const nodeStyle = (node: GraphNode) =>
  ({
    "--x": `${node.at[0]}%`,
    "--y": `${node.at[1]}%`,
    "--xc": `${node.atCompact[0]}%`,
    "--yc": `${node.atCompact[1]}%`,
  }) as CSSProperties;

const summary = GRAPH_NODES.map(
  (node) => `${node.label}: ${GRAPH_STATUS_LABEL[node.status]}`,
).join("; ");

/**
 * Example assessment result on the way to "Authentication & JWT": which skills
 * are mastered, partly mastered or still missing. Illustration, not API data.
 */
const LandingGraph = () => {
  const reduce = useReducedMotion();
  return (
    <div
      className="pwl-graph"
      role="img"
      aria-label={`Skill graph tới mục tiêu Authentication & JWT. ${summary}.`}
    >
      <Edges layout="wide" />
      <Edges layout="compact" />
      {GRAPH_NODES.map((node, i) => (
        <div
          key={node.id}
          className="pwl-nodepos"
          style={nodeStyle(node)}
          aria-hidden="true"
        >
          <motion.div
            className={cx("pwl-node", `is-${node.status}`)}
            initial={reduce ? false : { opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ delay: i * 0.07, duration: 0.4 }}
          >
            <span className="pwl-node__name">{node.label}</span>
            <span className="pwl-node__state">
              {GRAPH_STATUS_LABEL[node.status]}
            </span>
            <i className="pwl-node__mark" />
          </motion.div>
        </div>
      ))}
    </div>
  );
};

export default LandingGraph;
