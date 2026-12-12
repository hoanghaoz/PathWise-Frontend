import { layerMap, toGraphSkills } from "../../../shared/skillGraph";
import type {
  DirectionSkillGraph,
  Skill,
  SkillEdge,
} from "../../../types/skillGraphTypes";

// Lookups the prerequisite editor needs, by skill publicId. An edge reads
// "skillPublicId needs prerequisitePublicId first".

export interface EditIndex {
  byId: Map<string, Skill>;
  /** Edges where the key skill is the one that needs something. */
  needs: Map<string, SkillEdge[]>;
  /** Edges where the key skill is the one that is needed. */
  neededBy: Map<string, SkillEdge[]>;
  /** Depth from the foundations (0 = needs nothing). */
  level: Record<string, number>;
}

const push = (map: Map<string, SkillEdge[]>, key: string, edge: SkillEdge) =>
  map.set(key, [...(map.get(key) ?? []), edge]);

export function buildEditIndex(graph: DirectionSkillGraph): EditIndex {
  const needs = new Map<string, SkillEdge[]>();
  const neededBy = new Map<string, SkillEdge[]>();
  for (const edge of graph.edges) {
    push(needs, edge.skillPublicId, edge);
    push(neededBy, edge.prerequisitePublicId, edge);
  }
  const bySlug = layerMap(toGraphSkills(graph));
  const level: Record<string, number> = {};
  for (const skill of graph.skills)
    level[skill.publicId] = bySlug[skill.slug] ?? 0;
  return {
    byId: new Map(graph.skills.map((s) => [s.publicId, s])),
    needs,
    neededBy,
    level,
  };
}

/** Everything `id` needs, directly or not. */
export function ancestorIds(index: EditIndex, id: string): Set<string> {
  const seen = new Set<string>();
  const stack = [...(index.needs.get(id) ?? [])].map(
    (e) => e.prerequisitePublicId,
  );
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next)) continue;
    seen.add(next);
    for (const e of index.needs.get(next) ?? [])
      stack.push(e.prerequisitePublicId);
  }
  return seen;
}

/**
 * Skills that may be added as a new prerequisite of `id`: not itself, not one
 * it already needs, and none that already needs `id` (that would be a loop).
 */
export function prerequisiteChoices(index: EditIndex, id: string): Skill[] {
  const has = new Set(
    (index.needs.get(id) ?? []).map((e) => e.prerequisitePublicId),
  );
  return [...index.byId.values()].filter(
    (s) =>
      s.publicId !== id &&
      !has.has(s.publicId) &&
      !ancestorIds(index, s.publicId).has(id),
  );
}

/** Skills that may be added as something `id` unlocks (they will need `id`). */
export function unlockChoices(index: EditIndex, id: string): Skill[] {
  const has = new Set(
    (index.neededBy.get(id) ?? []).map((e) => e.skillPublicId),
  );
  const mine = ancestorIds(index, id);
  return [...index.byId.values()].filter(
    (s) => s.publicId !== id && !has.has(s.publicId) && !mine.has(s.publicId),
  );
}
