import Icon from "../../components/Icon";
import { cx } from "../../shared/cx";
import type {
  CaseResult,
  Submission,
  SubmissionHint as Hint,
  VisibleCase,
} from "../../types/practiceTypes";
import { VERDICT_LABELS } from "./practiceFormat";
import SubmissionHint from "./SubmissionHint";

const SUMMARY: Record<Submission["status"], string> = {
  PASSED: "Đạt tất cả test",
  FAILED: "Chưa đạt",
  ERROR: "Lỗi biên dịch",
};

const formatTime = (seconds: number | null): string | null =>
  seconds === null ? null : `${seconds.toFixed(2)} giây`;

function CaseRow({
  result,
  expected,
}: {
  result: CaseResult;
  expected?: VisibleCase;
}) {
  const ok = result.verdict === "ACCEPTED";
  const title = result.isHidden
    ? `Test ẩn #${result.position}`
    : `Test #${result.position}`;
  const time = formatTime(result.timeSeconds);
  return (
    <li className={cx("pr-result", ok ? "is-ok" : "is-bad")}>
      <p className="pr-result-head">
        <Icon name={ok ? "check" : "x"} className="icon-sm" />
        <span className="pr-result-title">{title}</span>
        <span>{ok ? "Đạt" : "Chưa đạt"}</span>
        <span className="chip chip-outline">
          {VERDICT_LABELS[result.verdict]}
        </span>
        {time && <span className="pr-result-meta">{time}</span>}
      </p>
      {/* Hidden cases never carry output, only (on a compile error) a message. */}
      {!result.isHidden && !ok && result.actualOutput !== null && (
        <>
          <p className="pr-label">Kết quả của bạn</p>
          <pre className="pr-code">{result.actualOutput}</pre>
          {expected && (
            <>
              <p className="pr-label">Kết quả mong đợi</p>
              <pre className="pr-code">{expected.expectedOutput}</pre>
            </>
          )}
        </>
      )}
      {result.message && (
        <pre className="pr-code pr-code-error">{result.message}</pre>
      )}
    </li>
  );
}

/** Verdicts of one submission, test by test. */
const SubmissionResult = ({
  submission,
  visibleCases,
  onHint,
}: {
  submission: Submission;
  visibleCases: VisibleCase[];
  onHint: (submissionId: string, hint: Hint) => void;
}) => {
  const byPosition = new Map(visibleCases.map((c) => [c.position, c]));
  return (
    <section className="pr-results" aria-label="Kết quả chấm bài">
      <p
        className={cx(
          "pr-summary",
          submission.status === "PASSED" ? "is-ok" : "is-bad",
        )}
        role="status"
      >
        <strong>{SUMMARY[submission.status]}</strong>
        <span className="num">
          {submission.passedCount}/{submission.totalCount} test
        </span>
      </p>
      <SubmissionHint
        key={submission.publicId}
        submission={submission}
        onHint={onHint}
      />
      <ul className="list-reset pr-result-list">
        {submission.results.map((result) => (
          <CaseRow
            key={result.position}
            result={result}
            expected={byPosition.get(result.position)}
          />
        ))}
      </ul>
    </section>
  );
};

export default SubmissionResult;
