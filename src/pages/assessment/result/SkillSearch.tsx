import { useId, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";

import Icon from "../../../components/Icon";
import { cx } from "../../../shared/cx";
import type { GraphSkill, NodeResult } from "../../../shared/skillGraph";
import { STATUS_LABEL } from "../../../shared/skillGraph";

interface SkillSearchProps {
  skills: GraphSkill[];
  results: Record<string, NodeResult>;
  onPick: (slug: string) => void;
}

const fold = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();

/** Search box that finds a skill by name and opens it in the graph. */
const SkillSearch = ({ skills, results, onPick }: SkillSearchProps) => {
  const id = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const found = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return [];
    return skills.filter((s) => fold(s.name).includes(q)).slice(0, 7);
  }, [skills, query]);

  const pick = (slug: string) => {
    onPick(slug);
    setQuery("");
    setActive(0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && found.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % found.length);
    } else if (e.key === "ArrowUp" && found.length) {
      e.preventDefault();
      setActive((a) => (a - 1 + found.length) % found.length);
    } else if (e.key === "Enter" && found[active]) {
      e.preventDefault();
      pick(found[active].slug);
    } else if (e.key === "Escape") {
      setQuery("");
    }
  };

  const listId = `${id}-list`;
  return (
    <div className="rd-search">
      <Icon name="search" />
      <input
        type="search"
        role="combobox"
        aria-expanded={found.length > 0}
        aria-controls={listId}
        aria-activedescendant={found.length ? `${id}-${active}` : undefined}
        aria-label="Tìm kiếm kỹ năng"
        placeholder="Tìm kiếm kỹ năng…"
        autoComplete="off"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
      />
      {query.trim() !== "" && (
        <ul id={listId} role="listbox" className="rd-search-list list-reset">
          {found.length === 0 && (
            <li className="rd-search-empty">Không có kỹ năng nào khớp.</li>
          )}
          {found.map((skill, i) => {
            const result = results[skill.slug];
            return (
              <li
                key={skill.slug}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                className={cx(i === active && "on")}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(skill.slug);
                }}
              >
                <i
                  className={cx("rd-dot", result && `d-${result.status}`)}
                  aria-hidden="true"
                />
                <span>{skill.name}</span>
                <small>
                  {result ? STATUS_LABEL[result.status] : "Chưa đánh giá"}
                </small>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default SkillSearch;
