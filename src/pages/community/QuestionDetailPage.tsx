import { useState } from "react";
import Markdown from "react-markdown";
import { Link, useNavigate, useParams } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { communityService } from "../../services/communityService";
import { toCommunityMessage } from "../../shared/communityErrors";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import { ROUTES, communitySkillPath } from "../../shared/routes";
import type { Answer, QuestionDetail } from "../../types/communityTypes";
import { formatDate } from "../roadmap/roadmapFormat";
import AnswerForm from "./AnswerForm";
import AttachmentView from "./AttachmentView";

type Dialog = { kind: "question" } | { kind: "answer"; answer: Answer } | null;

function AnswerItem({
  answer,
  canAccept,
  busy,
  onAccept,
  onUnaccept,
  onDelete,
}: {
  answer: Answer;
  /** The viewer asked the question, and the answer is not theirs. */
  canAccept: boolean;
  busy: boolean;
  onAccept: (answer: Answer) => void;
  onUnaccept: () => void;
  onDelete: (answer: Answer) => void;
}) {
  return (
    <li className={cx("cm-answer", answer.isAccepted && "is-accepted")}>
      <p className="cm-row-meta">
        <strong>{answer.author.username}</strong>
        <span>{formatDate(answer.createdAt)}</span>
        {answer.isAccepted && (
          <span className="chip chip-mastered">
            <Icon name="check" />
            Đáp án được chọn
          </span>
        )}
        {answer.status === "HIDDEN" && (
          <span className="chip">Đã bị ẩn, chỉ bạn thấy</span>
        )}
      </p>
      <div className="pr-statement cm-md">
        <Markdown>{answer.body}</Markdown>
      </div>
      {(canAccept || answer.isMine) && (
        <div className="od-cluster">
          {canAccept &&
            (answer.isAccepted ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={onUnaccept}
              >
                Bỏ chọn đáp án
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => onAccept(answer)}
              >
                <Icon name="check" className="icon-sm" />
                Chọn làm đáp án
              </button>
            ))}
          {answer.isMine && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={busy}
              onClick={() => onDelete(answer)}
            >
              Xóa
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** /community/questions/:id: the question, its answers and the answer form. */
const QuestionDetailPage = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const detail = useLoad(
    `community-question|${id}`,
    () => communityService.getQuestion(id),
    toCommunityMessage,
  );
  const question: QuestionDetail | null | undefined = detail.data;
  usePageTitle(question?.title ?? "Hỏi đáp");

  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);

  /** Runs a write, then reloads the question; a failure is a toast. */
  const run = async (
    action: () => Promise<unknown>,
    done: string,
    after?: () => void,
  ) => {
    setBusy(true);
    try {
      await action();
      showToast(done);
      if (after) after();
      else detail.retry();
    } catch (error) {
      showToast(toCommunityMessage(handleApiError(error)), "warn");
      detail.retry();
    } finally {
      setBusy(false);
      setDialog(null);
    }
  };

  return (
    <div className="page cm-page cm-read">
      {detail.status === "loading" && !question && (
        <SkeletonRows rows={5} label="Đang tải câu hỏi" />
      )}

      {detail.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <Icon name="alert" />
          <div className="alert-body">
            <div>{detail.error}</div>
            <button type="button" className="link-btn" onClick={detail.retry}>
              Thử lại
            </button>
          </div>
        </div>
      )}

      {detail.status === "ready" && question === null && (
        <EmptyState
          icon="info"
          title="Không tìm thấy câu hỏi"
          text="Câu hỏi không tồn tại, đã bị xóa hoặc bị ẩn."
          actions={
            <Link to={ROUTES.roadmap} className="btn btn-primary">
              Về lộ trình
            </Link>
          }
        />
      )}

      {question && (
        <>
          <PageHead
            title={question.title}
            lead={`${question.skill.name} · ${question.author.username} · ${formatDate(question.createdAt)}`}
            actions={
              <>
                <Link
                  to={communitySkillPath(question.skill.slug)}
                  state={{ skillName: question.skill.name }}
                  className="btn btn-secondary"
                >
                  <Icon name="arrowL" className="icon-sm" />
                  Về hỏi đáp
                </Link>
                {question.isMine && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setDialog({ kind: "question" })}
                  >
                    Xóa câu hỏi
                  </button>
                )}
              </>
            }
          />

          {question.status === "HIDDEN" && (
            <div className="alert alert-warn" role="status">
              <Icon name="info" />
              <div className="alert-body">
                Quản trị viên đã ẩn câu hỏi này, chỉ bạn còn thấy nó.
              </div>
            </div>
          )}

          <div className="pr-statement cm-md">
            <Markdown>{question.body}</Markdown>
          </div>

          {question.attachment && (
            <AttachmentView attachment={question.attachment} />
          )}

          <section className="cm-answers" aria-labelledby="cm-answers-h">
            <h2 id="cm-answers-h" className="h3">
              {question.answers.length} trả lời
            </h2>
            {question.answers.length > 0 && (
              <ul className="list-reset cm-list">
                {question.answers.map((answer) => (
                  <AnswerItem
                    key={answer.id}
                    answer={answer}
                    canAccept={question.isMine && !answer.isMine}
                    busy={busy}
                    onAccept={(target) =>
                      void run(
                        () => communityService.acceptAnswer(id, target.id),
                        "Đã chọn đáp án.",
                      )
                    }
                    onUnaccept={() =>
                      void run(
                        () => communityService.unacceptAnswer(id),
                        "Đã bỏ chọn đáp án.",
                      )
                    }
                    onDelete={(target) =>
                      setDialog({ kind: "answer", answer: target })
                    }
                  />
                ))}
              </ul>
            )}
          </section>

          {question.status === "VISIBLE" && (
            <AnswerForm questionId={id} onPosted={detail.retry} />
          )}
        </>
      )}

      {dialog && (
        <Modal
          alert
          title={
            dialog.kind === "question" ? "Xóa câu hỏi này?" : "Xóa câu trả lời?"
          }
          onClose={() => setDialog(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDialog(null)}
                disabled={busy}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger-solid"
                disabled={busy}
                onClick={() =>
                  void (dialog.kind === "question"
                    ? run(
                        () => communityService.deleteQuestion(id),
                        "Đã xóa câu hỏi.",
                        () =>
                          navigate(
                            question
                              ? communitySkillPath(question.skill.slug)
                              : ROUTES.roadmap,
                            { replace: true },
                          ),
                      )
                    : run(
                        () => communityService.deleteAnswer(dialog.answer.id),
                        "Đã xóa câu trả lời.",
                      ))
                }
              >
                {busy ? "Đang xóa…" : "Xóa"}
              </button>
            </>
          }
        >
          <p>
            {dialog.kind === "question"
              ? "Câu hỏi và các câu trả lời của nó sẽ không còn hiện với mọi người."
              : "Câu trả lời sẽ không còn hiện với mọi người."}
          </p>
        </Modal>
      )}
    </div>
  );
};

export default QuestionDetailPage;
