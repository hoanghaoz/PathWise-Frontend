import { Link } from "react-router-dom";

import Icon from "../../../components/Icon";
import { cx } from "../../../shared/cx";
import { ROUTES } from "../../../shared/routes";
import { STATUS_LABEL } from "../../../shared/skillGraph";
import type { GraphSkill, NodeResult } from "../../../shared/skillGraph";
import { difficultyLabel } from "./difficulty";

interface NextSkillsProps {
  skills: GraphSkill[];
  results: Record<string, NodeResult>;
  targets: Set<string>;
  onSelect: (slug: string) => void;
}

/** The skills worth starting with, worked out from the quiz result. */
const NextSkills = ({
  skills,
  results,
  targets,
  onSelect,
}: NextSkillsProps) => (
  <section className="rd-next" aria-labelledby="next-h">
    <div className="rd-next-head">
      <div>
        <h2 id="next-h" className="h3">
          Nên học tiếp
        </h2>
        <p className="muted small">
          Các kỹ năng chưa nắm mà bạn đã đủ nền tảng để bắt đầu.
        </p>
      </div>
      <Link to={ROUTES.roadmap} className="btn btn-secondary">
        Xem toàn bộ lộ trình <Icon name="arrowR" />
      </Link>
    </div>
    {skills.length === 0 ? (
      <p className="muted">
        Bạn đã nắm hết các kỹ năng đủ điều kiện bắt đầu. Mở lộ trình để xem phần
        còn lại.
      </p>
    ) : (
      <ol className="rd-next-list list-reset">
        {skills.map((skill, i) => {
          const result = results[skill.slug];
          const difficulty = difficultyLabel(skill.difficulty);
          return (
            <li key={skill.slug}>
              <button
                type="button"
                className={cx(
                  "rd-next-card",
                  result?.status === "PARTIAL" && "is-partial",
                )}
                onClick={() => onSelect(skill.slug)}
              >
                <span className="rd-next-no num" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="rd-next-name">{skill.name}</span>
                <span className="rd-next-meta">
                  {result && (
                    <span className="small">{STATUS_LABEL[result.status]}</span>
                  )}
                  {difficulty && (
                    <span className="chip chip-outline">{difficulty}</span>
                  )}
                  {skill.estimatedHours !== undefined && (
                    <span className="small">{skill.estimatedHours} giờ</span>
                  )}
                  {targets.has(skill.slug) && (
                    <span className="chip chip-info">Mục tiêu</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    )}
  </section>
);

export default NextSkills;
