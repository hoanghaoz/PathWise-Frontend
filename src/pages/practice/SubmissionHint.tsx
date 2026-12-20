import { useRef, useState } from "react";
import Markdown from "react-markdown";

import Icon from "../../components/Icon";
import { practiceService } from "../../services/practiceService";
import { handleApiError } from "../../shared/handleApiError";
import { toHintMessage } from "../../shared/practiceErrors";
import type {
  Submission,
  SubmissionHint as Hint,
} from "../../types/practiceTypes";

/**
 * "Ask the AI why it failed" for a FAILED/ERROR submission. A stored hint
 * (`submission.hint`) is shown straight away; otherwise a button asks for it.
 * The hint text is Markdown without raw HTML (react-markdown).
 */
const SubmissionHint = ({
  submission,
  onHint,
}: {
  submission: Submission;
  /** Called with the new hint so the parent can keep it on the submission. */
  onHint: (submissionId: string, hint: Hint) => void;
}) => {
  const { publicId, hint } = submission;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  // Hints get more specific, so show them one at a time.
  const [revealed, setRevealed] = useState(1);
  const asking = useRef(false);

  if (submission.status === "PASSED") return null;

  const ask = async () => {
    if (asking.current) return;
    asking.current = true;
    setPending(true);
    setError("");
    try {
      onHint(publicId, await practiceService.askHint(publicId));
    } catch (e) {
      setError(toHintMessage(handleApiError(e)));
    } finally {
      asking.current = false;
      setPending(false);
    }
  };

  if (!hint) {
    return (
      <div className="pr-hint">
        <div className="od-cluster pr-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={ask}
            disabled={pending}
            aria-busy={pending}
          >
            <Icon name="sparkle" className="icon-sm" />
            {pending
              ? "AI đang xem bài của bạn…"
              : error
                ? "Thử lại"
                : "Hỏi AI vì sao sai"}
          </button>
          {pending && (
            <span className="pr-note" role="status">
              Có thể mất vài giây.
            </span>
          )}
        </div>
        {error && (
          <p className="pr-note pr-hint-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  const shown = Math.min(revealed, hint.hints.length);
  const allShown = shown >= hint.hints.length;
  return (
    <section className="pr-hint" aria-label="Gợi ý từ AI">
      <p className="pr-hint-title">
        <Icon name="sparkle" className="icon-sm" />
        Gợi ý từ AI
      </p>
      <div className="pr-hint-text">
        <Markdown>{hint.diagnosis}</Markdown>
      </div>
      <ol className="pr-hint-list">
        {hint.hints.slice(0, shown).map((text, index) => (
          <li key={index}>
            <Markdown>{text}</Markdown>
          </li>
        ))}
      </ol>
      {allShown ? (
        <div className="pr-hint-next">
          <p className="pr-label">Thử tiếp</p>
          <Markdown>{hint.nextStep}</Markdown>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setRevealed(shown + 1)}
        >
          Xem gợi ý cụ thể hơn
        </button>
      )}
    </section>
  );
};

export default SubmissionHint;
