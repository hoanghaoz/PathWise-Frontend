import { useState } from "react";
import type { FormEvent } from "react";

import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import { adminQuestionService } from "../../services/adminQuestionService";
import { toAdminMessage } from "../../shared/adminErrors";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import type {
  AdminQuestion,
  QuestionDifficulty,
  UpdateQuestionRequest,
} from "../../types/adminQuestionTypes";
import {
  QUESTION_DIFFICULTY_LABELS,
  QUESTION_LIMITS,
} from "../../types/adminQuestionTypes";

interface QuestionFormModalProps {
  skillPublicId: string;
  difficulty: QuestionDifficulty;
  /** Present when editing. */
  question?: AdminQuestion;
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface Errors {
  content?: string;
  options?: string;
  /** One message per option row. */
  option?: Record<number, string>;
}

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value, i) => value === b[i]);

/** Create or edit the question of one skill at one difficulty. */
const QuestionFormModal = ({
  skillPublicId,
  difficulty,
  question,
  onClose,
  onSaved,
}: QuestionFormModalProps) => {
  const creating = !question;
  const [content, setContent] = useState(question?.content ?? "");
  const [options, setOptions] = useState<string[]>(
    question?.options ?? ["", ""],
  );
  const [correctIndex, setCorrectIndex] = useState(question?.correctIndex ?? 0);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const setOption = (index: number, value: string) => {
    setOptions((prev) => prev.map((o, i) => (i === index ? value : o)));
    setErrors((prev) => ({ ...prev, options: undefined, option: undefined }));
  };

  const addOption = () => {
    if (options.length >= QUESTION_LIMITS.maxOptions) return;
    setOptions((prev) => [...prev, ""]);
  };

  const removeOption = (index: number) => {
    if (options.length <= QUESTION_LIMITS.minOptions) return;
    setOptions((prev) => prev.filter((_, i) => i !== index));
    // Keep pointing at the same answer (or the first one if it was removed).
    setCorrectIndex((prev) =>
      prev === index ? 0 : prev > index ? prev - 1 : prev,
    );
  };

  const validate = (cleaned: string[]): Errors => {
    const next: Errors = {};
    const text = content.trim();
    if (!text) next.content = "Hãy nhập nội dung câu hỏi.";
    else if (text.length > QUESTION_LIMITS.content)
      next.content = `Nội dung tối đa ${QUESTION_LIMITS.content} ký tự.`;

    const rowErrors: Record<number, string> = {};
    cleaned.forEach((option, i) => {
      if (!option) rowErrors[i] = "Đáp án không được để trống.";
      else if (option.length > QUESTION_LIMITS.option)
        rowErrors[i] = `Đáp án tối đa ${QUESTION_LIMITS.option} ký tự.`;
      else if (cleaned.indexOf(option) !== i)
        rowErrors[i] = "Đáp án này trùng với đáp án khác.";
    });
    if (Object.keys(rowErrors).length) next.option = rowErrors;
    return next;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    const cleaned = options.map((o) => o.trim());
    const found = validate(cleaned);
    if (found.content || found.option) {
      setErrors(found);
      const firstOption = Object.keys(found.option ?? {})[0];
      document
        .getElementById(
          found.content ? "qf-content" : `qf-option-${firstOption}`,
        )
        ?.focus();
      return;
    }

    setSaving(true);
    try {
      if (creating) {
        await adminQuestionService.create({
          skillPublicId,
          content: content.trim(),
          options: cleaned,
          correctIndex,
          difficulty,
        });
        onSaved("Đã thêm câu hỏi.");
        return;
      }
      // Only what changed; `options` and `correctIndex` travel together as the
      // backend checks them as a pair.
      const body: UpdateQuestionRequest = {};
      if (content.trim() !== question.content) body.content = content.trim();
      if (
        !sameList(cleaned, question.options) ||
        correctIndex !== question.correctIndex
      ) {
        body.options = cleaned;
        body.correctIndex = correctIndex;
      }
      if (Object.keys(body).length === 0) {
        onClose();
        return;
      }
      await adminQuestionService.update(question.publicId, body);
      onSaved("Đã cập nhật câu hỏi.");
    } catch (e) {
      const failure = handleApiError(e);
      if (failure.fieldErrors.content || failure.fieldErrors.options) {
        setErrors({
          content: failure.fieldErrors.content,
          options: failure.fieldErrors.options,
        });
      } else {
        setFormError(toAdminMessage(failure));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      wide
      title={`${creating ? "Thêm" : "Sửa"} câu hỏi mức ${QUESTION_DIFFICULTY_LABELS[difficulty].toLowerCase()}`}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Hủy
          </button>
          <button
            type="submit"
            form="question-form"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? "Đang lưu…" : creating ? "Thêm câu hỏi" : "Lưu thay đổi"}
          </button>
        </>
      }
    >
      <form
        id="question-form"
        className="od-stack"
        onSubmit={(e) => void onSubmit(e)}
        noValidate
      >
        {formError && (
          <div className="alert alert-danger" role="alert">
            {formError}
          </div>
        )}
        {!creating && (
          <div className="alert alert-warn">
            <Icon name="info" />
            <div className="alert-body">
              Sửa nội dung hoặc đáp án sẽ xóa phần giải thích hiện có. AI sẽ
              viết lại khi có người trả lời sai.
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor="qf-content">
            Nội dung câu hỏi
            <span className="req" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="qf-content"
            className="textarea"
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setErrors((prev) => ({ ...prev, content: undefined }));
            }}
            maxLength={QUESTION_LIMITS.content}
            aria-required="true"
            aria-invalid={errors.content ? "true" : "false"}
            aria-describedby="qf-content-err"
          />
          <p
            id="qf-content-err"
            className="error-text"
            hidden={!errors.content}
          >
            {errors.content}
          </p>
        </div>

        <fieldset className="field ac-options">
          <legend>
            Các đáp án (chọn một đáp án đúng)
            <span className="req" aria-hidden="true">
              *
            </span>
          </legend>
          {options.map((option, i) => (
            <div key={i} className="ac-option">
              <input
                type="radio"
                name="qf-correct"
                checked={correctIndex === i}
                onChange={() => setCorrectIndex(i)}
                aria-label={`Đáp án ${i + 1} là đáp án đúng`}
              />
              <input
                id={`qf-option-${i}`}
                className={cx("input", errors.option?.[i] && "is-invalid")}
                value={option}
                onChange={(e) => setOption(i, e.target.value)}
                aria-label={`Đáp án ${i + 1}`}
                aria-invalid={errors.option?.[i] ? "true" : "false"}
                aria-describedby={`qf-option-${i}-err`}
                maxLength={QUESTION_LIMITS.option}
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => removeOption(i)}
                disabled={options.length <= QUESTION_LIMITS.minOptions}
                aria-label={`Xóa đáp án ${i + 1}`}
              >
                <Icon name="minus" className="icon-sm" />
              </button>
              <p
                id={`qf-option-${i}-err`}
                className="error-text ac-option-err"
                hidden={!errors.option?.[i]}
              >
                {errors.option?.[i]}
              </p>
            </div>
          ))}
          <p className="error-text" hidden={!errors.options}>
            {errors.options}
          </p>
          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={addOption}
              disabled={options.length >= QUESTION_LIMITS.maxOptions}
            >
              <Icon name="plus" className="icon-sm" />
              Thêm đáp án
            </button>
            <span className="muted tiny">
              {" "}
              {QUESTION_LIMITS.minOptions}–{QUESTION_LIMITS.maxOptions} đáp án,
              khác nhau.
            </span>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
};

export default QuestionFormModal;
