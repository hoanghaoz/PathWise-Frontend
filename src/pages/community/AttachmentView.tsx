import Icon from "../../components/Icon";
import LazyCodeEditor from "../../components/code/LazyCodeEditor";
import { cx } from "../../shared/cx";
import type { Attachment } from "../../types/communityTypes";
import { submissionStatusLabel, verdictLabel } from "./communityFormat";

const noop = () => undefined;

/** The failed submission attached to a question: code and test verdicts. */
const AttachmentView = ({ attachment }: { attachment: Attachment }) => (
  <section className="cm-attach" aria-labelledby="cm-attach-h">
    <h2 id="cm-attach-h" className="h3">
      Bài nộp đính kèm
    </h2>
    <p className="cm-row-meta">
      <strong>{attachment.exercise.title}</strong>
      <span
        className={cx(
          "cm-status",
          attachment.status === "PASSED" ? "is-ok" : "is-bad",
        )}
      >
        {submissionStatusLabel(attachment.status)}
      </span>
      <span className="num">
        {attachment.passedCount}/{attachment.totalCount} test
      </span>
    </p>
    <div className="cm-code">
      <LazyCodeEditor
        value={attachment.code}
        onChange={noop}
        language={attachment.language}
        readOnly
        label={`Code bài ${attachment.exercise.title} (chỉ đọc)`}
      />
    </div>
    {attachment.visibleCases.length > 0 && (
      <ul className="list-reset cm-verdicts">
        {attachment.visibleCases.map((testCase) => {
          const ok = testCase.verdict === "ACCEPTED";
          return (
            <li
              key={testCase.position}
              className={cx("cm-verdict", ok ? "is-ok" : "is-bad")}
            >
              <Icon name={ok ? "check" : "x"} className="icon-sm" />
              <span>Test #{testCase.position}</span>
              <span className="chip chip-outline">
                {verdictLabel(testCase.verdict)}
              </span>
            </li>
          );
        })}
      </ul>
    )}
    {attachment.hiddenCaseCount > 0 && (
      <p className="cm-note">{attachment.hiddenCaseCount} test ẩn</p>
    )}
  </section>
);

export default AttachmentView;
