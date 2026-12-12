import Icon from "../../components/Icon";
import { cx } from "../../shared/cx";
import { TYPE_LABELS } from "../../types/resourceTypes";
import type { Item, Resource } from "../../types/roadmapTypes";
import { formatMinutes, itemLabel, partLabel } from "./roadmapFormat";

const MAX_RESOURCES = 3;

const LANGUAGE_NAME = { VI: "tiếng Việt", EN: "tiếng Anh" } as const;

// Links come from the backend; only open web addresses.
const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

function ResourceLink({ resource }: { resource: Resource }) {
  const body = (
    <>
      <span className="chip chip-outline rm-lang">
        <span aria-hidden="true">{resource.language}</span>
        <span className="sr-only">{LANGUAGE_NAME[resource.language]}</span>
      </span>
      <span className="od-field">
        <span className="res-title">{resource.title}</span>
        <span className="res-slot">
          {TYPE_LABELS[resource.type]} · khoảng{" "}
          {formatMinutes(resource.estimatedMinutes)}
        </span>
      </span>
    </>
  );
  if (!isWebUrl(resource.url)) {
    return <div className="res">{body}</div>;
  }
  return (
    <a
      className="res"
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {body}
      <Icon name="external" className="icon-sm rm-ext" />
      <span className="sr-only">(mở trong tab mới)</span>
    </a>
  );
}

/**
 * Where a split skill stands across all its parts (display only; the backend
 * counts a skill complete only when every part is DONE).
 */
export interface SkillParts {
  done: number;
  total: number;
}

export function RoadmapItemRow({
  item,
  parts,
  pending,
  locked,
  onToggle,
}: {
  item: Item;
  /** Set only for a skill split across several weeks. */
  parts?: SkillParts;
  /** Its PATCH is in flight. */
  pending: boolean;
  /** No changes allowed right now (a new roadmap is being generated). */
  locked: boolean;
  onToggle: (item: Item, done: boolean) => void;
}) {
  const done = item.status === "DONE";
  const part = partLabel(item);
  const resources = item.resources.slice(0, MAX_RESOURCES);
  const skillDone = parts !== undefined && parts.done === parts.total;
  const partsLeft = parts ? parts.total - parts.done : 0;

  return (
    <li className={cx("item rm-item", done && "is-done")}>
      <div className="item-top">
        <label className="item-check">
          <input
            type="checkbox"
            checked={done}
            disabled={pending || locked}
            aria-label={itemLabel(item)}
            onChange={(event) => onToggle(item, event.target.checked)}
          />
        </label>
        <div className="od-field od-fill">
          <span className="item-title">{item.skill.name}</span>
          <span className="item-meta">
            <span className="small muted">
              {formatMinutes(item.plannedMinutes)}
            </span>
            {part && <span className="chip chip-outline">{part}</span>}
            {skillDone && (
              <span className="chip chip-mastered">
                <Icon name="check" />
                Hoàn thành kỹ năng
              </span>
            )}
            {done && !skillDone && partsLeft > 0 && (
              <span className="small muted">
                Còn {partsLeft} phần nữa là xong kỹ năng
              </span>
            )}
            {pending && (
              <span className="rm-saving small muted">
                <span className="spinner" aria-hidden="true" />
                Đang lưu…
              </span>
            )}
          </span>
        </div>
      </div>
      {item.note && <p className="item-note">{item.note}</p>}
      {resources.length > 0 && (
        <ul className="res-list" aria-label={`Tài liệu cho ${item.skill.name}`}>
          {resources.map((resource) => (
            <li key={resource.publicId}>
              <ResourceLink resource={resource} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
