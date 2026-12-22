import { useState } from "react";
import { useNavigate } from "react-router-dom";

import FormAlert from "../../components/form/FormAlert";
import FormField from "../../components/form/FormField";
import SubmitButton from "../../components/form/SubmitButton";
import { useToast } from "../../contexts/useToast";
import { useForm } from "../../hooks/useForm";
import { useLoad } from "../../hooks/useLoad";
import { communityService } from "../../services/communityService";
import { toCommunityMessage } from "../../shared/communityErrors";
import { handleApiError } from "../../shared/handleApiError";
import { communityQuestionPath } from "../../shared/routes";
import { requiredText } from "../../shared/validators";
import { COMMUNITY_LIMITS } from "../../types/communityTypes";
import { formatDate } from "../roadmap/roadmapFormat";
import MarkdownField from "./MarkdownField";

/** Form to ask a question about a skill, optionally with a failed submission. */
const AskForm = ({
  skillSlug,
  onCancel,
}: {
  skillSlug: string;
  onCancel: () => void;
}) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submissionId, setSubmissionId] = useState("");
  const submissions = useLoad(`community-mine|${skillSlug}`, () =>
    communityService.listMySubmissions(skillSlug),
  );
  const form = useForm({
    idPrefix: "cq",
    initial: { title: "", body: "" },
    rules: {
      title: requiredText("tiêu đề", COMMUNITY_LIMITS.title),
      body: requiredText("nội dung", COMMUNITY_LIMITS.body),
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const question = await communityService.createQuestion(skillSlug, {
        title: values.title.trim(),
        body: values.body.trim(),
        ...(submissionId ? { submissionId } : {}),
      });
      showToast("Đã đăng câu hỏi.");
      navigate(communityQuestionPath(question.id));
    } catch (error) {
      const apiError = handleApiError(error);
      form.applyServerErrors(apiError.fieldErrors);
      form.setFormError(toCommunityMessage(apiError, "ask"));
    }
  });

  const attachable = submissions.data ?? [];

  return (
    <form
      className="form-stack cm-compose"
      noValidate
      onSubmit={onSubmit}
      aria-label="Đặt câu hỏi"
    >
      <FormAlert issues={form.issues} formError={form.formError} />
      <FormField
        {...form.field("title")}
        label="Tiêu đề"
        required
        help="Nêu ngắn gọn bạn đang vướng ở đâu."
      />
      <MarkdownField
        {...form.field("body")}
        label="Nội dung (Markdown)"
        max={COMMUNITY_LIMITS.body}
        required
      />
      {attachable.length > 0 && (
        <div className="field">
          <label htmlFor="cq-submission">Đính kèm bài nộp chưa đạt</label>
          <select
            id="cq-submission"
            className="select"
            value={submissionId}
            onChange={(e) => setSubmissionId(e.target.value)}
          >
            <option value="">Không đính kèm</option>
            {attachable.map((item) => (
              <option key={item.id} value={item.id}>
                {item.exercise.title} · {item.passedCount}/{item.totalCount}{" "}
                test · {formatDate(item.createdAt)}
              </option>
            ))}
          </select>
          <p className="help">
            Mọi người sẽ thấy code và kết quả test, không thấy test ẩn.
          </p>
        </div>
      )}
      <div className="od-cluster">
        <SubmitButton loading={form.submitting} loadingText="Đang đăng…">
          Đăng câu hỏi
        </SubmitButton>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onCancel}
          disabled={form.submitting}
        >
          Hủy
        </button>
      </div>
    </form>
  );
};

export default AskForm;
