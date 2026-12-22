import { Link } from "react-router-dom";

import Icon from "../../components/Icon";
import { useHasExercises } from "../../hooks/useHasExercises";
import { cx } from "../../shared/cx";
import { communitySkillPath, practicePath } from "../../shared/routes";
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
      <span className="rp-lang">
        <span aria-hidden="true">{resource.language}</span>
        <span className="sr-only">{LANGUAGE_NAME[resource.language]}</span>
      </span>
      <span className="rp-res-text">
        <span className="rp-res-title">{resource.title}</span>
        <span className="rp-res-meta">
          {TYPE_LABELS[resource.type]} · khoảng{" "}
          {formatMinutes(resource.estimatedMinutes)}
        </span>
      </span>
    </>
  );
  if (!isWebUrl(resource.url)) {
    return <div className="rp-res-row">{body}</div>;
  }
  return (
    <a
      className="rp-res-row"
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {body}
      <Icon name="external" className="icon-sm rp-ext" />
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
  // Not while the roadmap is locked: generating, or an archived one.
  const canPractice = useHasExercises(item.skill.slug, !locked);

  return (
    <li className={cx("rp-item", done && "is-done")}>
      <label className="rp-check">
        <input
          type="checkbox"
          checked={done}
          disabled={pending || locked}
          aria-label={itemLabel(item)}
          onChange={(event) => onToggle(item, event.target.checked)}
        />
        <span className="rp-tick" aria-hidden="true">
          <Icon name="check" />
        </span>
      </label>
      <div className="rp-item-body">
        <p className="rp-item-title">{item.skill.name}</p>
        <p className="rp-item-meta">
          <span>{formatMinutes(item.plannedMinutes)}</span>
          {part && <span className="chip chip-outline">{part}</span>}
          {skillDone && (
            <span className="chip chip-mastered">
              <Icon name="check" />
              Hoàn thành kỹ năng
            </span>
          )}
          {done && !skillDone && partsLeft > 0 && (
            <span>Còn {partsLeft} phần nữa là xong kỹ năng</span>
          )}
          {canPractice && (
            <Link
              className="btn btn-ghost btn-sm"
              to={practicePath(item.skill.slug, item.publicId)}
            >
              Luyện tập
            </Link>
          )}
          <Link
            className="btn btn-ghost btn-sm"
            to={communitySkillPath(item.skill.slug)}
            state={{ skillName: item.skill.name }}
          >
            Hỏi đáp
          </Link>
          {pending && (
            <span className="rm-saving">
              <span className="spinner" aria-hidden="true" />
              Đang lưu…
            </span>
          )}
        </p>
        {resources.length > 0 && (
          <ul
            className="rp-res list-reset"
            aria-label={`Tài liệu cho ${item.skill.name}`}
          >
            {resources.map((resource) => (
              <li key={resource.publicId}>
                <ResourceLink resource={resource} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
