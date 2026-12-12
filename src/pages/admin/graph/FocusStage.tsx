import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";

import Icon from "../../../components/Icon";
import { difficultyLabel } from "../../assessment/result/difficulty";
import type { Skill, SkillEdge } from "../../../types/skillGraphTypes";
import type { EditIndex } from "./graphEdit";
import { prerequisiteChoices, unlockChoices } from "./graphEdit";

interface Line {
  key: string;
  d: string;
}

/** One neighbour of the focused skill, with its remove button. */
const Neighbour = ({
  skill,
  edge,
  label,
  busy,
  rowRef,
  onOpen,
  onRemove,
}: {
  skill: Skill;
  edge: SkillEdge;
  label: string;
  busy: boolean;
  rowRef: (el: HTMLElement | null) => void;
  onOpen: () => void;
  onRemove: () => void;
}) => (
  <li className="ag-nb" ref={rowRef}>
    <button type="button" className="ag-nb-open" onClick={onOpen}>
      {skill.name}
    </button>
    <button
      type="button"
      className="ag-nb-x"
      disabled={busy}
      aria-label={`Bỏ quan hệ: ${label}`}
      title="Bỏ quan hệ này"
      onClick={onRemove}
      data-edge={edge.publicId}
    >
      <Icon name="x" />
    </button>
  </li>
);

/**
 * The skill in focus in the middle, what it needs on the left and what it
 * opens on the right, joined by curves. Adding and removing happen in place.
 */
const FocusStage = ({
  index,
  skill,
  busy,
  onOpen,
  onAdd,
  onRemove,
}: {
  index: EditIndex;
  skill: Skill;
  busy: boolean;
  onOpen: (id: string) => void;
  /** `skillId` needs `prerequisiteId`. */
  onAdd: (skillId: string, prerequisiteId: string) => void;
  onRemove: (edgeId: string) => void;
}) => {
  const markerId = useId();
  const stage = useRef<HTMLDivElement>(null);
  const centre = useRef<HTMLDivElement>(null);
  const rows = useRef(new Map<string, HTMLElement>());
  const [lines, setLines] = useState<Line[]>([]);

  const needs = index.needs.get(skill.publicId) ?? [];
  const unlocks = index.neededBy.get(skill.publicId) ?? [];
  const needChoices = prerequisiteChoices(index, skill.publicId);
  const unlockOptions = unlockChoices(index, skill.publicId);

  const measure = useCallback(() => {
    const box = stage.current?.getBoundingClientRect();
    const mid = centre.current?.getBoundingClientRect();
    if (!box || !mid) return;
    const next: Line[] = [];
    const toCentre = (edge: SkillEdge, side: "left" | "right") => {
      const el = rows.current.get(edge.publicId);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const midY = mid.top + mid.height / 2 - box.top;
      const rowY = r.top + r.height / 2 - box.top;
      if (side === "left") {
        const x1 = r.right - box.left;
        const x2 = mid.left - box.left - 3;
        const mx = (x1 + x2) / 2;
        next.push({
          key: edge.publicId,
          d: `M${x1} ${rowY}C${mx} ${rowY} ${mx} ${midY} ${x2} ${midY}`,
        });
      } else {
        const x1 = mid.right - box.left;
        const x2 = r.left - box.left - 3;
        const mx = (x1 + x2) / 2;
        next.push({
          key: edge.publicId,
          d: `M${x1} ${midY}C${mx} ${midY} ${mx} ${rowY} ${x2} ${rowY}`,
        });
      }
    };
    (index.needs.get(skill.publicId) ?? []).forEach((e) => toCentre(e, "left"));
    (index.neededBy.get(skill.publicId) ?? []).forEach((e) =>
      toCentre(e, "right"),
    );
    setLines(next);
  }, [index, skill.publicId]);

  useLayoutEffect(() => {
    measure();
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  const register = (id: string) => (el: HTMLElement | null) => {
    if (el) rows.current.set(id, el);
    else rows.current.delete(id);
  };
  const difficulty = difficultyLabel(skill.difficulty);

  return (
    <div className="ag-stage" ref={stage}>
      <svg className="ag-lines" aria-hidden="true">
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0 10 5 0 10z" className="ag-arrow" />
          </marker>
        </defs>
        {lines.map((line) => (
          <path key={line.key} d={line.d} markerEnd={`url(#${markerId})`} />
        ))}
      </svg>

      <section className="ag-col" aria-labelledby="ag-needs-h">
        <h3 id="ag-needs-h" className="ag-col-h">
          Cần học trước <span className="num">{needs.length}</span>
        </h3>
        <ul className="list-reset ag-nbs">
          {needs.map((edge) => {
            const other = index.byId.get(edge.prerequisitePublicId);
            if (!other) return null;
            return (
              <Neighbour
                key={edge.publicId}
                skill={other}
                edge={edge}
                label={`${skill.name} không cần ${other.name} trước nữa`}
                busy={busy}
                rowRef={register(edge.publicId)}
                onOpen={() => onOpen(other.publicId)}
                onRemove={() => onRemove(edge.publicId)}
              />
            );
          })}
        </ul>
        <select
          className="ag-add"
          aria-label={`Thêm kỹ năng cần học trước ${skill.name}`}
          value=""
          disabled={busy || needChoices.length === 0}
          onChange={(e) =>
            e.target.value && onAdd(skill.publicId, e.target.value)
          }
        >
          <option value="">+ Thêm</option>
          {needChoices.map((s) => (
            <option key={s.publicId} value={s.publicId}>
              {s.name}
            </option>
          ))}
        </select>
      </section>

      <div className="ag-centre" ref={centre}>
        <h2 className="ag-centre-name">{skill.name}</h2>
        <p className="ag-centre-meta">
          {skill.isShared && <span className="chip chip-info">Dùng chung</span>}
          {difficulty && <span>{difficulty}</span>}
          <span>{skill.estimatedHours} giờ</span>
        </p>
      </div>

      <section className="ag-col" aria-labelledby="ag-unlocks-h">
        <h3 id="ag-unlocks-h" className="ag-col-h">
          Mở ra <span className="num">{unlocks.length}</span>
        </h3>
        <ul className="list-reset ag-nbs">
          {unlocks.map((edge) => {
            const other = index.byId.get(edge.skillPublicId);
            if (!other) return null;
            return (
              <Neighbour
                key={edge.publicId}
                skill={other}
                edge={edge}
                label={`${other.name} không cần ${skill.name} trước nữa`}
                busy={busy}
                rowRef={register(edge.publicId)}
                onOpen={() => onOpen(other.publicId)}
                onRemove={() => onRemove(edge.publicId)}
              />
            );
          })}
        </ul>
        <select
          className="ag-add"
          aria-label={`Thêm kỹ năng mở ra từ ${skill.name}`}
          value=""
          disabled={busy || unlockOptions.length === 0}
          onChange={(e) =>
            e.target.value && onAdd(e.target.value, skill.publicId)
          }
        >
          <option value="">+ Thêm</option>
          {unlockOptions.map((s) => (
            <option key={s.publicId} value={s.publicId}>
              {s.name}
            </option>
          ))}
        </select>
      </section>
    </div>
  );
};

export default FocusStage;
