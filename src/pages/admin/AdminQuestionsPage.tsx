import { useState } from "react";

import SkillPicker from "../../components/admin/SkillPicker";
import type { SkillSelection } from "../../components/admin/SkillPicker";
import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import PageHead from "../../components/PageHead";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { adminQuestionService } from "../../services/adminQuestionService";
import { toAdminMessage } from "../../shared/adminErrors";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import type {
  AdminQuestion,
  QuestionDifficulty,
} from "../../types/adminQuestionTypes";
import {
  QUESTION_DIFFICULTIES,
  QUESTION_DIFFICULTY_LABELS,
} from "../../types/adminQuestionTypes";
import QuestionFormModal from "./QuestionFormModal";

type Dialog =
  | { kind: "form"; difficulty: QuestionDifficulty; question?: AdminQuestion }
  | { kind: "delete"; question: AdminQuestion };

/**
 * Entry-assessment questions of one skill: three fixed slots (difficulty 2, 3
 * and 4), each empty or holding one question.
 */
const AdminQuestionsPage = () => {
  usePageTitle("Câu hỏi đầu vào");
  const { showToast } = useToast();

  const [selection, setSelection] = useState<SkillSelection>({
    directionId: "",
    skillId: "",
  });
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Bumped after every write so the slots reload.
  const [version, setVersion] = useState(0);

  const questions = useLoad(
    selection.skillId ? `questions|${selection.skillId}|${version}` : null,
    () => adminQuestionService.list(selection.skillId),
    toAdminMessage,
  );

  const loading = questions.status === "loading";
  const bySlot = (difficulty: QuestionDifficulty) =>
    questions.data?.find((q) => q.difficulty === difficulty);

  const onSaved = (message: string) => {
    setDialog(null);
    showToast(message);
    setVersion((v) => v + 1);
  };

  const confirmDelete = async (question: AdminQuestion) => {
    setDeleting(true);
    try {
      await adminQuestionService.remove(question.publicId);
      setDialog(null);
      showToast("Đã xóa câu hỏi.");
    } catch (e) {
      showToast(toAdminMessage(handleApiError(e)), "warn");
      setDialog(null);
    } finally {
      setDeleting(false);
      setVersion((v) => v + 1);
    }
  };

  return (
    <div className="page page-wide">
      <PageHead
        eyebrow="Quản trị"
        title="Câu hỏi đầu vào"
        lead="Mỗi kỹ năng có tối đa ba câu hỏi đánh giá, mỗi độ khó một câu."
      />

      <SkillPicker value={selection} onChange={setSelection} />

      {questions.error && (
        <div className="alert alert-danger" role="alert">
          <Icon name="alert" />
          <div className="alert-body">
            <div>{questions.error}</div>
            <button
              type="button"
              className="link-btn"
              onClick={questions.retry}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {!selection.skillId ? (
        <EmptyState
          icon="list"
          title="Chọn một kỹ năng"
          text="Chọn hướng học rồi kỹ năng để xem và sửa câu hỏi của kỹ năng đó."
        />
      ) : loading && !questions.data ? (
        <p className="od-row muted" role="status">
          <span className="spinner" aria-hidden="true" />
          Đang tải câu hỏi…
        </p>
      ) : (
        questions.data && (
          <ul className="list-reset ac-slots" aria-busy={loading}>
            {QUESTION_DIFFICULTIES.map((difficulty) => {
              const question = bySlot(difficulty);
              const label = QUESTION_DIFFICULTY_LABELS[difficulty];
              return (
                <li key={difficulty} className="ac-slot">
                  <div className="ac-slot-head">
                    <h2 className="ac-slot-title">
                      Mức {label.toLowerCase()}{" "}
                      <span className="muted tiny">(độ khó {difficulty})</span>
                    </h2>
                    {question ? (
                      <div className="od-cluster">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setDialog({ kind: "form", difficulty, question })
                          }
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setDialog({ kind: "delete", question })
                          }
                        >
                          Xóa
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setDialog({ kind: "form", difficulty })}
                      >
                        <Icon name="plus" className="icon-sm" />
                        Thêm
                      </button>
                    )}
                  </div>

                  {question ? (
                    <div className="od-stack">
                      <p className="ac-question">{question.content}</p>
                      <ol className="list-reset ac-answers">
                        {question.options.map((option, i) => (
                          <li
                            key={i}
                            className={cx(
                              "ac-answer",
                              i === question.correctIndex && "is-correct",
                            )}
                          >
                            <span>{option}</span>
                            {i === question.correctIndex && (
                              <span className="chip chip-mastered">
                                <Icon name="check" className="icon-sm" />
                                Đáp án đúng
                              </span>
                            )}
                          </li>
                        ))}
                      </ol>
                      <p className="muted tiny">
                        <strong>Giải thích (AI, chỉ đọc): </strong>
                        {question.explanation ??
                          "Chưa có. AI sẽ viết khi có người trả lời sai."}
                      </p>
                    </div>
                  ) : (
                    <p className="muted">Chưa có câu hỏi ở mức này.</p>
                  )}
                </li>
              );
            })}
          </ul>
        )
      )}

      {dialog?.kind === "form" && (
        <QuestionFormModal
          skillPublicId={selection.skillId}
          difficulty={dialog.difficulty}
          question={dialog.question}
          onClose={() => setDialog(null)}
          onSaved={onSaved}
        />
      )}
      {dialog?.kind === "delete" && (
        <Modal
          alert
          title="Xóa câu hỏi này?"
          onClose={() => setDialog(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDialog(null)}
                disabled={deleting}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger-solid"
                onClick={() => void confirmDelete(dialog.question)}
                disabled={deleting}
              >
                {deleting ? "Đang xóa…" : "Xóa câu hỏi"}
              </button>
            </>
          }
        >
          <p>
            Câu hỏi “{dialog.question.content}” sẽ bị xóa. Câu hỏi đã có người
            trả lời trong bài đánh giá sẽ không xóa được.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default AdminQuestionsPage;
