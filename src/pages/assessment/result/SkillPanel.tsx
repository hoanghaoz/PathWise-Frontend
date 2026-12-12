import Icon from "../../../components/Icon";
import { cx } from "../../../shared/cx";
import type { ExploreIndex } from "../../../shared/graphExplore";
import { STATUS_LABEL } from "../../../shared/skillGraph";
import type { NodeResult, SkillStatus } from "../../../shared/skillGraph";
import { difficultyLabel } from "./difficulty";

const CHIP: Record<SkillStatus, string> = {
  MASTERED: "chip-mastered",
  PARTIAL: "chip-partial",
  NOT_MASTERED: "chip-not",
};

const HINT: Record<SkillStatus, string> = {
  MASTERED: "Không cần học lại trong lộ trình.",
  PARTIAL: "Vẫn học lại, nhưng chỉ khoảng một nửa thời gian.",
  NOT_MASTERED: "Sẽ được xếp vào lộ trình học đầy đủ.",
};

interface SkillPanelProps {
  index: ExploreIndex;
  results: Record<string, NodeResult>;
  targets: Set<string>;
  selected: string | null;
  expanded: Set<string>;
  onSelect: (slug: string) => void;
  onToggle: (slug: string) => void;
  onClose: () => void;
}

const Dot = ({ result }: { result: NodeResult | undefined }) => (
  <i
    className={cx("rd-dot", result && `d-${result.status}`)}
    aria-hidden="true"
  />
);

/** Detail of the selected skill, or a short guide while nothing is selected. */
const SkillPanel = ({
  index,
  results,
  targets,
  selected,
  expanded,
  onSelect,
  onToggle,
  onClose,
}: SkillPanelProps) => {
  const skill = selected ? index.bySlug.get(selected) : undefined;

  const link = (slug: string) => {
    const other = index.bySlug.get(slug);
    if (!other) return null;
    return (
      <li key={slug}>
        <button
          type="button"
          className="rd-link"
          onClick={() => onSelect(slug)}
        >
          <Dot result={results[slug]} />
          <span>{other.name}</span>
        </button>
      </li>
    );
  };

  if (!skill) {
    const goals = [...targets].filter((slug) => index.bySlug.has(slug));
    return (
      <aside className="rd-panel" aria-label="Chi tiết kỹ năng">
        <div className="rd-panel-body">
          <h2 className="h3">Bắt đầu từ đâu?</h2>
          <p className="muted">
            Đồ thị chỉ vẽ các kỹ năng nền tảng trước. Bấm vào một kỹ năng để vẽ
            tiếp những kỹ năng học sau nó và xem chi tiết của kỹ năng đó tại
            đây.
          </p>
          {goals.length > 0 && (
            <>
              <h3 className="rd-sub">Kỹ năng mục tiêu của bạn</h3>
              <ul className="list-reset rd-links">{goals.map(link)}</ul>
            </>
          )}
        </div>
      </aside>
    );
  }

  const result = results[skill.slug];
  const isTarget = targets.has(skill.slug);
  const parents = index.parents.get(skill.slug) ?? [];
  const children = index.children.get(skill.slug) ?? [];
  const difficulty = difficultyLabel(skill.difficulty);
  const open = expanded.has(skill.slug);

  return (
    <aside className="rd-panel" aria-label="Chi tiết kỹ năng">
      <div className="rd-panel-body">
        <div className="rd-panel-top">
          <span className="rd-panel-icon" aria-hidden="true">
            <Icon name={isTarget ? "star" : "graph"} />
          </span>
          <h2 className="rd-panel-title">{skill.name}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Đóng chi tiết"
          >
            <Icon name="x" />
          </button>
        </div>

        <div className="rd-chips">
          {isTarget && <span className="chip chip-info">Kỹ năng mục tiêu</span>}
          {result ? (
            <span className={cx("chip", CHIP[result.status])}>
              {STATUS_LABEL[result.status]}
            </span>
          ) : (
            <span className="chip chip-outline">Chưa đánh giá</span>
          )}
          {result?.source === "INFERRED" && (
            <span className="chip chip-outline">Suy luận, không hỏi</span>
          )}
        </div>

        {result && <p className="muted">{HINT[result.status]}</p>}

        <dl className="rd-meta">
          {difficulty && (
            <div>
              <dt>Độ khó</dt>
              <dd>{difficulty}</dd>
            </div>
          )}
          {skill.estimatedHours !== undefined && (
            <div>
              <dt>Thời lượng</dt>
              <dd>{skill.estimatedHours} giờ</dd>
            </div>
          )}
        </dl>

        {result?.source === "ANSWERED" &&
          result.score !== undefined &&
          result.score !== null && (
            <div className="rd-score">
              <p className="rd-score-head">
                <span>Điểm quiz</span>
                <strong className="num">{result.score}%</strong>
              </p>
              <div
                className="rd-bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={result.score}
                aria-label="Tỉ lệ trả lời đúng"
              >
                <span style={{ width: `${result.score}%` }} />
              </div>
            </div>
          )}

        {parents.length > 0 && (
          <>
            <h3 className="rd-sub">Cần học trước</h3>
            <ul className="list-reset rd-links">{parents.map(link)}</ul>
          </>
        )}
        {children.length > 0 && (
          <>
            <h3 className="rd-sub">Mở ra sau khi học xong</h3>
            <ul className="list-reset rd-links">{children.map(link)}</ul>
          </>
        )}
      </div>

      {children.length > 0 && (
        <button
          type="button"
          className="btn btn-primary rd-panel-cta"
          onClick={() => onToggle(skill.slug)}
        >
          {open
            ? "Thu gọn các kỹ năng sau"
            : `Vẽ tiếp ${children.length} kỹ năng sau`}
        </button>
      )}
    </aside>
  );
};

export default SkillPanel;
