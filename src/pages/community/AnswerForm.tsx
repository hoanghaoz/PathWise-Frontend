import FormAlert from "../../components/form/FormAlert";
import SubmitButton from "../../components/form/SubmitButton";
import { useToast } from "../../contexts/useToast";
import { useForm } from "../../hooks/useForm";
import { communityService } from "../../services/communityService";
import { toCommunityMessage } from "../../shared/communityErrors";
import { handleApiError } from "../../shared/handleApiError";
import { requiredText } from "../../shared/validators";
import { COMMUNITY_LIMITS } from "../../types/communityTypes";
import MarkdownField from "./MarkdownField";

/** Write an answer to a question; `onPosted` reloads the question. */
const AnswerForm = ({
  questionId,
  onPosted,
}: {
  questionId: string;
  onPosted: () => void;
}) => {
  const { showToast } = useToast();
  const form = useForm({
    idPrefix: "ca",
    initial: { body: "" },
    rules: { body: requiredText("câu trả lời", COMMUNITY_LIMITS.body) },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await communityService.createAnswer(questionId, values.body.trim());
      form.reset();
      showToast("Đã gửi câu trả lời.");
      onPosted();
    } catch (error) {
      const apiError = handleApiError(error);
      form.applyServerErrors(apiError.fieldErrors);
      form.setFormError(toCommunityMessage(apiError, "answer"));
    }
  });

  return (
    <form
      className="form-stack"
      noValidate
      onSubmit={onSubmit}
      aria-label="Trả lời"
    >
      <FormAlert issues={form.issues} formError={form.formError} />
      <MarkdownField
        {...form.field("body")}
        label="Câu trả lời của bạn (Markdown)"
        max={COMMUNITY_LIMITS.body}
        required
      />
      <div>
        <SubmitButton loading={form.submitting} loadingText="Đang gửi…">
          Gửi trả lời
        </SubmitButton>
      </div>
    </form>
  );
};

export default AnswerForm;
