import Icon from "../../../components/Icon";
import type { AssessmentFeedback } from "../../../types/assessmentTypes";

const Points = ({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "ok" | "bad";
}) => {
  if (items.length === 0) return null;
  return (
    <div className="rd-fb-col">
      <h3 className="strong">{title}</h3>
      <ul className="list-reset">
        {items.map((item) => (
          <li key={item} className={`rd-fb-point is-${tone}`}>
            <Icon name={tone === "ok" ? "check" : "flag"} className="icon-sm" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** The LLM's comments on the quiz: summary, strengths, weaknesses, advice. */
const FeedbackSection = ({ feedback }: { feedback: AssessmentFeedback }) => (
  <section className="rd-fb" aria-labelledby="feedback-h">
    <h2 id="feedback-h" className="h3">
      Nhận xét về bài làm
    </h2>
    <p className="rd-fb-summary">{feedback.summary}</p>
    {(feedback.strengths.length > 0 || feedback.weaknesses.length > 0) && (
      <div className="rd-fb-cols">
        <Points title="Điểm mạnh" items={feedback.strengths} tone="ok" />
        <Points title="Cần cải thiện" items={feedback.weaknesses} tone="bad" />
      </div>
    )}
    {feedback.advice && (
      <p className="rd-fb-advice">
        <Icon name="sparkle" className="icon-sm" />
        <span>{feedback.advice}</span>
      </p>
    )}
  </section>
);

export default FeedbackSection;
