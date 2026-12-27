import { Link } from "react-router-dom";

import Icon from "../../components/Icon";
import { cx } from "../../shared/cx";
import { communityQuestionPath } from "../../shared/routes";
import type { QuestionSummary } from "../../types/communityTypes";
import { formatDate } from "../roadmap/roadmapFormat";

/** The same skill always gets the same tag colour (see community.css). */
const tone = (slug: string): number =>
  [...slug].reduce((hash, char) => (hash * 33 + char.charCodeAt(0)) >>> 0, 0) %
  6;

/** One question of a list: title, excerpt and a line of facts (hairline row). */
const QuestionRow = ({
  question,
  showSkill = false,
}: {
  question: QuestionSummary;
  /** Name the skill too (questions of other skills). */
  showSkill?: boolean;
}) => (
  <li className={cx("cm-row", showSkill && "cm-row--tagged")}>
    {showSkill && (
      <span
        className="cm-tag"
        data-tone={tone(question.skill.slug)}
        title={question.skill.name}
      >
        {question.skill.name}
      </span>
    )}
    <Link className="cm-row-title" to={communityQuestionPath(question.id)}>
      {question.title}
    </Link>
    {question.excerpt && <p className="cm-row-excerpt">{question.excerpt}</p>}
    <p className="cm-row-meta">
      <span>{question.author.username}</span>
      <span>{formatDate(question.createdAt)}</span>
      <span className="num">{question.answerCount} trả lời</span>
      {question.hasAcceptedAnswer && (
        <span className="chip chip-mastered">
          <Icon name="check" />
          Có đáp án
        </span>
      )}
      {question.hasAttachment && (
        <span className="chip chip-outline">Có code</span>
      )}
      {question.status === "HIDDEN" && (
        <span className="chip chip-partial">Đã bị ẩn</span>
      )}
    </p>
  </li>
);

export default QuestionRow;
