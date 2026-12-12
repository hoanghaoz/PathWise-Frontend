import { useEffect, useMemo, useRef } from "react";

import Icon from "../../../components/Icon";
import { cx } from "../../../shared/cx";
import type {
  DirectionSkillGraph,
  Skill,
} from "../../../types/skillGraphTypes";
import type { EditIndex } from "./graphEdit";

const fold = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();

const levelName = (level: number) =>
  level === 0 ? "Nền tảng" : `Cấp ${level + 1}`;

/** Skills of the direction by level, with a filter. Picking one opens it. */
const SkillList = ({
  graph,
  index,
  selectedId,
  query,
  onQuery,
  onPick,
}: {
  graph: DirectionSkillGraph;
  index: EditIndex;
  selectedId: string | null;
  query: string;
  onQuery: (query: string) => void;
  onPick: (id: string) => void;
}) => {
  const box = useRef<HTMLDivElement>(null);

  // Keep the chosen skill in sight when it is picked from elsewhere.
  useEffect(() => {
    box.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const groups = useMemo(() => {
    const q = fold(query.trim());
    const found = graph.skills.filter((s) => !q || fold(s.name).includes(q));
    const byLevel = new Map<number, Skill[]>();
    for (const skill of found) {
      const level = index.level[skill.publicId] ?? 0;
      byLevel.set(level, [...(byLevel.get(level) ?? []), skill]);
    }
    return [...byLevel.entries()]
      .sort(([a], [b]) => a - b)
      .map(([level, skills]) => ({
        level,
        skills: skills.sort((a, b) => a.name.localeCompare(b.name, "vi")),
      }));
  }, [graph.skills, index.level, query]);

  return (
    <nav className="ag-list" aria-label="Kỹ năng của hướng">
      <div className="ag-search">
        <Icon name="search" />
        <input
          type="search"
          aria-label="Tìm kỹ năng"
          placeholder="Tìm kỹ năng…"
          autoComplete="off"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>
      <div className="ag-groups" ref={box}>
        {groups.length === 0 && (
          <p className="muted">Không có kỹ năng nào khớp.</p>
        )}
        {groups.map((group) => (
          <section key={group.level} aria-label={levelName(group.level)}>
            {!query.trim() && (
              <h3 className="ag-level">{levelName(group.level)}</h3>
            )}
            <ul className="list-reset">
              {group.skills.map((skill) => {
                const needs = index.needs.get(skill.publicId)?.length ?? 0;
                const unlocks = index.neededBy.get(skill.publicId)?.length ?? 0;
                return (
                  <li key={skill.publicId}>
                    <button
                      type="button"
                      className={cx(
                        "ag-skill",
                        selectedId === skill.publicId && "is-on",
                      )}
                      aria-current={
                        selectedId === skill.publicId ? "true" : undefined
                      }
                      onClick={() => onPick(skill.publicId)}
                    >
                      <span className="ag-skill-name">{skill.name}</span>
                      {needs + unlocks === 0 ? (
                        <span className="ag-orphan" title="Chưa có quan hệ nào">
                          trống
                        </span>
                      ) : (
                        <span className="ag-counts" aria-hidden="true">
                          <span title="Cần học trước">←{needs}</span>
                          <span title="Mở ra">{unlocks}→</span>
                        </span>
                      )}
                      <span className="sr-only">
                        {needs} kỹ năng cần học trước, mở ra {unlocks} kỹ năng
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
};

export default SkillList;
