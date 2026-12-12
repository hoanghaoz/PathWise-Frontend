import { cx } from "../../shared/cx";
import type { Submission } from "../../types/practiceTypes";

const STATUS_LABELS: Record<Submission["status"], string> = {
  PASSED: "Đạt",
  FAILED: "Chưa đạt",
  ERROR: "Lỗi biên dịch",
};

const formatWhen = (iso: string): string =>
  new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

/** The learner's latest submissions for one exercise, newest first. */
const SubmissionHistory = ({
  submissions,
  onRestore,
}: {
  submissions: Submission[];
  onRestore: (submission: Submission) => void;
}) => {
  if (submissions.length === 0) {
    return <p className="pr-note">Bạn chưa nộp bài nào cho bài tập này.</p>;
  }
  return (
    <ul className="list-reset pr-history">
      {submissions.map((submission) => (
        <li key={submission.publicId} className="pr-history-row">
          <span
            className={cx(
              "pr-history-status",
              submission.status === "PASSED" ? "is-ok" : "is-bad",
            )}
          >
            {STATUS_LABELS[submission.status]}
          </span>
          <span className="num">
            {submission.passedCount}/{submission.totalCount} test
          </span>
          <time dateTime={submission.createdAt}>
            {formatWhen(submission.createdAt)}
          </time>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onRestore(submission)}
          >
            Nạp lại code
          </button>
        </li>
      ))}
    </ul>
  );
};

export default SubmissionHistory;
