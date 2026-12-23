import Icon from "../../components/Icon";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import { communityService } from "../../services/communityService";
import { toCommunityMessage } from "../../shared/communityErrors";
import { cx } from "../../shared/cx";
import type { ContentStatus } from "../../types/communityTypes";
import { STATUS_LABELS } from "../../types/communityTypes";
import { formatDate } from "../roadmap/roadmapFormat";
import StatusButtons from "./StatusButtons";

/** Every answer of one question, whatever its status, with moderation buttons. */
const AdminCommunityAnswers = ({
  questionId,
  version,
  busy,
  onStatus,
}: {
  questionId: string;
  /** Bumped after a write so the answers reload. */
  version: number;
  busy: boolean;
  onStatus: (answerId: string, status: ContentStatus) => void;
}) => {
  const answers = useLoad(
    `community-admin-answers|${questionId}|${version}`,
    () => communityService.adminListAnswers(questionId),
    toCommunityMessage,
  );

  if (answers.status === "loading" && !answers.data) {
    return <SkeletonRows rows={2} label="Đang tải câu trả lời" />;
  }
  if (answers.error) {
    return (
      <div className="alert alert-danger" role="alert">
        <Icon name="alert" />
        <div className="alert-body">
          <div>{answers.error}</div>
          <button type="button" className="link-btn" onClick={answers.retry}>
            Thử lại
          </button>
        </div>
      </div>
    );
  }
  if (answers.data?.length === 0) {
    return <p className="cm-note">Chưa có câu trả lời nào.</p>;
  }
  return (
    <ul className="list-reset cm-list" aria-label="Các câu trả lời">
      {answers.data?.map((answer) => (
        <li key={answer.id} className="cm-answer">
          <p className="cm-row-meta">
            <strong>{answer.author.username}</strong>
            <span>{formatDate(answer.createdAt)}</span>
            <span
              className={cx(
                "chip",
                answer.status === "VISIBLE" ? "chip-mastered" : "chip-outline",
              )}
            >
              {STATUS_LABELS[answer.status]}
            </span>
            {answer.isAccepted && (
              <span className="chip chip-info">Đáp án được chọn</span>
            )}
          </p>
          <p className="cm-plain">{answer.body}</p>
          <StatusButtons
            status={answer.status}
            busy={busy}
            onStatus={(status) => onStatus(answer.id, status)}
          />
        </li>
      ))}
    </ul>
  );
};

export default AdminCommunityAnswers;
