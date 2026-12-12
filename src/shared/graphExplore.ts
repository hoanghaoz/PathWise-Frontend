// Progressive skill graph for the result dashboard: only the entry skills are
// drawn at first, and a skill's follow-ups are drawn when it is opened. Pure
// functions, no React.

import type { GraphSkill, NodeResult, SkillStatus } from "./skillGraph";

export const NODE_W = 244;
export const NODE_H = 72;
const COL_GAP = 96;
const ROW_GAP = 18;
const PAD = 32;

/** Learned first, then partly learned, then not learned, then not assessed. */
const STATUS_RANK: Record<SkillStatus, number> = {
  MASTERED: 0,
  PARTIAL: 1,
  NOT_MASTERED: 2,
};

export const statusRank = (result: NodeResult | undefined): number =>
  result ? STATUS_RANK[result.status] : 3;

export interface ExploreIndex {
  bySlug: Map<string, GraphSkill>;
  /** Skills that need the key skill first, in display order. */
  children: Map<string, string[]>;
  /** Prerequisites of the key skill, in display order. */
  parents: Map<string, string[]>;
  /** Skills with no prerequisite, in display order. */
  roots: string[];
}

export function buildIndex(
  skills: GraphSkill[],
  results: Record<string, NodeResult>,
): ExploreIndex {
  const bySlug = new Map(skills.map((s) => [s.slug, s]));
  const byRank = (a: string, b: string) =>
    statusRank(results[a]) - statusRank(results[b]) ||
    (bySlug.get(a)?.name ?? "").localeCompare(bySlug.get(b)?.name ?? "", "vi");
  const children = new Map<string, string[]>();
  const parents = new Map<string, string[]>();
  const roots: string[] = [];
  for (const skill of skills) {
    const prereqs = skill.prereqs.filter((p) => bySlug.has(p));
    if (prereqs.length === 0) roots.push(skill.slug);
    parents.set(skill.slug, prereqs);
    for (const p of prereqs)
      children.set(p, [...(children.get(p) ?? []), skill.slug]);
  }
  roots.sort(byRank);
  for (const list of children.values()) list.sort(byRank);
  for (const list of parents.values()) list.sort(byRank);
  return { bySlug, children, parents, roots };
}

export interface ExploreNode {
  slug: string;
  x: number;
  y: number;
  depth: number;
  /** Follow-up skills (drawn or not). */
  childCount: number;
  expanded: boolean;
  /** Position in the order the nodes appear (for the entrance delay). */
  order: number;
}

export interface ExploreEdge {
  from: string;
  to: string;
  d: string;
}

export interface ExploreLayout {
  width: number;
  height: number;
  nodes: ExploreNode[];
  pos: Record<string, ExploreNode>;
  edges: ExploreEdge[];
}

/** Draws the roots, plus the follow-ups of every skill in `expanded`. */
export function layoutExplore(
  index: ExploreIndex,
  expanded: Set<string>,
  results: Record<string, NodeResult>,
): ExploreLayout {
  const visible = new Set(index.roots);
  const links: { from: string; to: string }[] = [];
  const done = new Set<string>();
  const queue = [...index.roots];
  while (queue.length) {
    const slug = queue.shift()!;
    if (done.has(slug) || !expanded.has(slug)) continue;
    done.add(slug);
    for (const child of index.children.get(slug) ?? []) {
      visible.add(child);
      links.push({ from: slug, to: child });
      queue.push(child);
    }
  }

  const parentsOf = new Map<string, string[]>();
  for (const link of links)
    parentsOf.set(link.to, [...(parentsOf.get(link.to) ?? []), link.from]);

  // Column = longest drawn path from a root, so columns have no gaps.
  const depth: Record<string, number> = {};
  const depthOf = (slug: string): number => {
    if (depth[slug] !== undefined) return depth[slug];
    const parents = parentsOf.get(slug) ?? [];
    depth[slug] = parents.length ? Math.max(...parents.map(depthOf)) + 1 : 0;
    return depth[slug];
  };
  visible.forEach(depthOf);

  const columns = new Map<number, string[]>();
  visible.forEach((slug) =>
    columns.set(depth[slug], [...(columns.get(depth[slug]) ?? []), slug]),
  );
  const rootRank = new Map(index.roots.map((slug, i) => [slug, i]));
  const maxDepth = Math.max(0, ...columns.keys());

  const centreY: Record<string, number> = {};
  const step = NODE_H + ROW_GAP;
  for (let d = 0; d <= maxDepth; d++) {
    const col = columns.get(d) ?? [];
    const wanted = (slug: string) => {
      const parents = parentsOf.get(slug) ?? [];
      return parents.length
        ? parents.reduce((sum, p) => sum + centreY[p], 0) / parents.length
        : 0;
    };
    col.sort((a, b) =>
      d === 0
        ? (rootRank.get(a) ?? 0) - (rootRank.get(b) ?? 0)
        : wanted(a) - wanted(b) ||
          statusRank(results[a]) - statusRank(results[b]) ||
          a.localeCompare(b),
    );
    if (d === 0) {
      col.forEach((slug, i) => (centreY[slug] = PAD + NODE_H / 2 + i * step));
      continue;
    }
    // Sit each skill beside its parents, pushing down where they would overlap.
    const placed = col.map((slug) => ({ slug, c: wanted(slug) }));
    placed.forEach((item, i) => {
      if (i > 0) item.c = Math.max(item.c, placed[i - 1].c + step);
    });
    const drift =
      placed.reduce((sum, item) => sum + (item.c - wanted(item.slug)), 0) /
      placed.length;
    placed.forEach((item) => (centreY[item.slug] = item.c - drift));
  }

  const top = Math.min(...Object.values(centreY).map((c) => c - NODE_H / 2));
  const shift = PAD - top;
  const order = new Map<string, number>();
  [...visible]
    .sort(
      (a, b) =>
        depth[a] - depth[b] || statusRank(results[a]) - statusRank(results[b]),
    )
    .forEach((slug, i) => order.set(slug, i));

  const nodes: ExploreNode[] = [...visible].map((slug) => ({
    slug,
    x: PAD + depth[slug] * (NODE_W + COL_GAP),
    y: centreY[slug] + shift - NODE_H / 2,
    depth: depth[slug],
    childCount: index.children.get(slug)?.length ?? 0,
    expanded: expanded.has(slug),
    order: order.get(slug) ?? 0,
  }));
  const pos = Object.fromEntries(nodes.map((n) => [n.slug, n]));

  const edges = links.map(({ from, to }) => {
    const a = pos[from];
    const b = pos[to];
    const x1 = a.x + NODE_W;
    const y1 = a.y + NODE_H / 2;
    const x2 = b.x;
    const y2 = b.y + NODE_H / 2;
    const mx = Math.max(24, (x2 - x1) / 2);
    return {
      from,
      to,
      d: `M${x1} ${y1} C${x1 + mx} ${y1} ${x2 - mx} ${y2} ${x2 - 3} ${y2}`,
    };
  });

  return {
    width: PAD * 2 + (maxDepth + 1) * NODE_W + maxDepth * COL_GAP,
    height: Math.max(...nodes.map((n) => n.y + NODE_H)) + PAD,
    nodes,
    pos,
    edges,
  };
}

/**
 * Skills to open so that `slug` shows up: one chain of prerequisites up to a
 * root, following the learned-first order.
 */
export function pathTo(index: ExploreIndex, slug: string): string[] {
  const chain: string[] = [];
  const seen = new Set<string>([slug]);
  let parent = index.parents.get(slug)?.[0];
  while (parent && !seen.has(parent)) {
    seen.add(parent);
    chain.push(parent);
    parent = index.parents.get(parent)?.[0];
  }
  return chain;
}

/** Every skill that `slug` needs, directly or not. */
export function ancestorsOf(skills: GraphSkill[], slug: string): Set<string> {
  const bySlug = new Map(skills.map((s) => [s.slug, s]));
  const seen = new Set<string>();
  const stack = [...(bySlug.get(slug)?.prereqs ?? [])];
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next)) continue;
    seen.add(next);
    stack.push(...(bySlug.get(next)?.prereqs ?? []));
  }
  return seen;
}

/**
 * Skills to study next: not mastered yet, every prerequisite mastered. Those
 * that lead to a target skill come first, then partly known ones (they take
 * about half the time), then the easier and shorter ones.
 */
export function nextSkills(
  skills: GraphSkill[],
  results: Record<string, NodeResult>,
  targets: Set<string>,
  limit: number,
): GraphSkill[] {
  const needed = new Set<string>();
  targets.forEach((t) => {
    needed.add(t);
    ancestorsOf(skills, t).forEach((a) => needed.add(a));
  });
  const ready = skills.filter((skill) => {
    const result = results[skill.slug];
    if (!result || result.status === "MASTERED") return false;
    return skill.prereqs.every((p) => results[p]?.status === "MASTERED");
  });
  const score = (s: GraphSkill) => [
    needed.has(s.slug) ? 0 : 1,
    statusRank(results[s.slug]) === 1 ? 0 : 1,
    s.difficulty ?? 3,
    s.estimatedHours ?? 0,
  ];
  ready.sort((a, b) => {
    const x = score(a);
    const y = score(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return a.name.localeCompare(b.name, "vi");
  });
  return ready.slice(0, limit);
}
