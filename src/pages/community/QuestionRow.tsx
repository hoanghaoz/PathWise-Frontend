import { Link } from "react-router-dom";

import Icon from "../../components/Icon";
import { communityQuestionPath } from "../../shared/routes";
import type { QuestionSummary } from "../../types/communityTypes";
import { formatDate } from "../roadmap/roadmapFormat";

/** One question of a list: title, excerpt and a line of facts (hairline row). */
const QuestionRow = ({
  question,
  showSkill = false,
}: {
  question: QuestionSummary;
  /** Name the skill too (questions of other skills). */
  showSkill?: boolean;
}) => (
  <li className="cm-row">
    <Link className="cm-row-title" to={communityQuestionPath(question.id)}>
      {question.title}
    </Link>
    {question.excerpt && <p className="cm-row-excerpt">{question.excerpt}</p>}
    <p className="cm-row-meta">
      {showSkill && <span>{question.skill.name}</span>}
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
