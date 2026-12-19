import Icon from "../../../components/Icon";
import Modal from "../../../components/Modal";
import { SkeletonRows } from "../../../components/Skeleton";
import { useLoad } from "../../../hooks/useLoad";
import { assessmentService } from "../../../services/assessmentService";
import { cx } from "../../../shared/cx";
import type { ReviewedAnswer } from "../../../types/assessmentTypes";

const Answer = ({ item, no }: { item: ReviewedAnswer; no: number }) => (
  <li className="rd-rv-item">
    <p className="rd-rv-q">
      <span className="num rd-rv-no" aria-hidden="true">
        {no}
      </span>
      <span>{item.question.content}</span>
    </p>
    <p className="small muted">Kỹ năng: {item.question.skill.name}</p>
    <ul className="rd-rv-options list-reset">
      {item.question.options.map((option, i) => {
        const right = i === item.correctIndex;
        const wrong = i === item.selectedIndex && !right;
        return (
          <li
            key={i}
            className={cx(
              "rd-rv-opt",
              right && "is-right",
              wrong && "is-wrong",
            )}
          >
            {right && <Icon name="check" className="icon-sm" />}
            {wrong && <Icon name="x" className="icon-sm" />}
            <span>{option}</span>
            {right && <span className="rd-rv-tag">Đáp án đúng</span>}
            {wrong && <span className="rd-rv-tag">Bạn chọn</span>}
          </li>
        );
      })}
    </ul>
    {item.explanation && (
      <p className="rd-rv-why">
        <strong>Giải thích: </strong>
        {item.explanation}
      </p>
    )}
  </li>
);

/** GET /assessment/:id/review: the wrong answers with the right ones shown. */
const ReviewModal = ({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose: () => void;
}) => {
  const review = useLoad(sessionId, () =>
    assessmentService.getReview(sessionId),
  );

  return (
    <Modal title="Xem lại câu sai" onClose={onClose} wide>
      {review.status === "loading" && (
        <>
          <p className="muted">Đang chuẩn bị lời giải thích, vài giây thôi…</p>
          <SkeletonRows rows={3} label="Đang tải các câu sai" />
        </>
      )}
      {review.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <div className="alert-body">
            <p>{review.error}</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={review.retry}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}
      {review.status === "ready" &&
        review.data &&
        (review.data.wrongAnswers.length === 0 ? (
          <p className="rd-rv-empty">
            <Icon name="check" className="icon-sm" />
            Bạn trả lời đúng tất cả, không có câu sai nào để xem lại.
          </p>
        ) : (
          <ol className="rd-rv list-reset">
            {review.data.wrongAnswers.map((item, i) => (
              <Answer key={item.question.publicId} item={item} no={i + 1} />
            ))}
          </ol>
        ))}
    </Modal>
  );
};

export default ReviewModal;
