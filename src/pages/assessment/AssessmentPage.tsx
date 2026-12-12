import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";

import Brand from "../../components/Brand";
import SkipLink from "../../components/layout/SkipLink";
import ThemeScope from "../../components/layout/ThemeScope";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { assessmentService } from "../../services/assessmentService";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { handleApiError } from "../../shared/handleApiError";
import { ROUTES } from "../../shared/routes";
import type {
  AssessmentQuestion,
  AssessmentStep,
} from "../../types/assessmentTypes";

interface QuestionCardProps {
  question: AssessmentQuestion;
  busy: boolean;
  onSubmit: (selectedIndex: number) => void;
}

/** One question. Keyed by question id, so the choice resets for the next. */
const QuestionCard = ({ question, busy, onSubmit }: QuestionCardProps) => {
  const [selected, setSelected] = useState<number | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (selected !== null && !busy) onSubmit(selected);
  };

  return (
    <form className="od-stack" noValidate onSubmit={submit}>
      <fieldset className="opts" aria-labelledby="quiz-question">
        <legend id="quiz-question" className="question">
          {question.content}
        </legend>
        {question.options.map((option, index) => (
          <label key={index} className="opt">
            <input
              type="radio"
              name="answer"
              value={index}
              checked={selected === index}
              onChange={() => setSelected(index)}
            />
            <span className="key" aria-hidden="true">
              {String.fromCharCode(65 + index)}
            </span>
            <span className="opt-text">{option}</span>
          </label>
        ))}
      </fieldset>
      <div className="od-cluster">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={selected === null || busy}
        >
          {busy ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Đang gửi…
            </>
          ) : (
            "Trả lời"
          )}
        </button>
      </div>
    </form>
  );
};

/**
 * Entry quiz: POST /assessment/start (resumes a running session), then one
 * POST /assessment/:id/answer per question. The server decides what to ask
 * next and when to stop, so there is no fixed question count. When it
 * answers COMPLETED the user is sent to the result screen.
 */
const AssessmentPage = () => {
  usePageTitle("Đánh giá đầu vào");
  const start = useLoad("start", assessmentService.start);
  // Newer step from an answer; falls back to the one from `start`.
  const [latest, setLatest] = useState<AssessmentStep | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);

  const step = latest ?? start.data;

  const restart = () => {
    setLatest(null);
    setError("");
    setExpired(false);
    start.retry();
  };

  const onAnswer = async (selectedIndex: number) => {
    if (!step?.question) return;
    setBusy(true);
    setError("");
    try {
      const outcome = await assessmentService.answer(step.sessionId, {
        questionId: step.question.publicId,
        selectedIndex,
      });
      setLatest(outcome.step);
    } catch (e) {
      const apiError = handleApiError(e);
      if (apiError.statusCode === 409) setExpired(true);
      else setError(toUserMessage(apiError));
    } finally {
      setBusy(false);
    }
  };

  if (step?.status === "COMPLETED") {
    return <Navigate to={ROUTES.result} replace />;
  }

  return (
    <>
      <SkipLink />
      <ThemeScope />
      <div className="auth-wrap">
        <header className="focus-bar">
          <Brand to={ROUTES.roadmap} />
          <Link to={ROUTES.roadmap} className="btn btn-ghost btn-sm">
            Để sau
          </Link>
        </header>
        <main id="main" tabIndex={-1} className="page page-narrow route-enter">
          <PageHead
            eyebrow="Đánh giá đầu vào"
            title="Quiz kiểm tra kiến thức"
            lead="Trả lời để PathWise biết bạn đã nắm kỹ năng nào. Bạn có thể thoát và quay lại làm tiếp trong 24 giờ."
          />

          {start.status === "loading" && (
            <SkeletonRows rows={4} label="Đang chuẩn bị câu hỏi" />
          )}

          {start.status === "error" && (
            <div className="alert alert-danger" role="alert">
              <div className="alert-body">
                <span className="alert-title">Không bắt đầu được quiz</span>
                <p>{start.error}</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={start.retry}
                >
                  Thử lại
                </button>
              </div>
            </div>
          )}

          {expired && (
            <div className="alert alert-warn" role="alert">
              <div className="alert-body">
                <span className="alert-title">Phiên làm bài đã kết thúc</span>
                <p>
                  Phiên đã hết hạn hoặc hồ sơ học tập của bạn vừa thay đổi. Các
                  câu trả lời cũ không còn được dùng, hãy làm lại từ đầu.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={restart}
                >
                  Làm lại quiz
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="alert alert-danger" role="alert">
              <div className="alert-body">
                <p>{error}</p>
              </div>
            </div>
          )}

          {step?.question && !expired && (
            <section className="od-stack" aria-label="Câu hỏi">
              <div className="quiz-meta">
                <span>
                  Câu {step.answered + 1} · tối đa {step.maxQuestions} câu
                </span>
                <span className="chip chip-info">
                  {step.question.skill.name}
                </span>
              </div>
              <QuestionCard
                key={step.question.publicId}
                question={step.question}
                busy={busy}
                onSubmit={(index) => void onAnswer(index)}
              />
            </section>
          )}
        </main>
      </div>
    </>
  );
};

export default AssessmentPage;
