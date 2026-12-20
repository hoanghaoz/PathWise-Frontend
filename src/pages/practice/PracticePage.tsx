import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import LazyCodeEditor from "../../components/code/LazyCodeEditor";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { practiceService } from "../../services/practiceService";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import { toPracticeMessage } from "../../shared/practiceErrors";
import { ROUTES } from "../../shared/routes";
import type { NormalizedApiError } from "../../types/commonTypes";
import { MAX_CODE_LENGTH } from "../../types/practiceTypes";
import type {
  ExerciseDetail,
  Submission,
  SubmissionHint,
  SubmitOutcome,
} from "../../types/practiceTypes";
import ExercisePicker from "./ExercisePicker";
import ExerciseStatement from "./ExerciseStatement";
import SubmissionHistory from "./SubmissionHistory";
import SubmissionResult from "./SubmissionResult";

const loadMessage = (error: NormalizedApiError) => toPracticeMessage(error);

type Tab = "result" | "history";

/** /practice/:skillSlug: read an exercise, write code, get it judged. */
const PracticePage = () => {
  usePageTitle("Luyện tập");
  const { skillSlug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const itemId = params.get("item");
  const wantedId = params.get("exercise");

  const list = useLoad(
    `practice-list|${skillSlug}`,
    () => practiceService.listExercises(skillSlug),
    loadMessage,
  );
  const exercises = list.data;

  // Exercises passed during this visit, on top of `passed` from the list.
  const [passedIds, setPassedIds] = useState<ReadonlySet<string>>(new Set());
  const isPassed = (id: string, listed: boolean) => listed || passedIds.has(id);

  // The default pick looks only at what the list said when it loaded, so
  // passing an exercise does not jump the learner to the next one.
  const selectedId =
    exercises && exercises.length > 0
      ? (
          exercises.find((e) => e.publicId === wantedId) ??
          exercises.find((e) => !e.passed) ??
          exercises[0]
        ).publicId
      : null;

  const detail = useLoad(
    selectedId === null ? null : `practice-ex|${selectedId}`,
    () => practiceService.getExercise(selectedId ?? ""),
    loadMessage,
  );
  const history = useLoad(
    selectedId === null ? null : `practice-sub|${selectedId}`,
    () => practiceService.listSubmissions(selectedId ?? ""),
    loadMessage,
  );

  // What the learner typed; it only applies to the exercise it was typed for.
  const [draft, setDraft] = useState<{ id: string; code: string } | null>(null);
  const [outcome, setOutcome] = useState<{
    id: string;
    value: SubmitOutcome;
  } | null>(null);
  const [tab, setTab] = useState<Tab>("result");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const submitting = useRef(false);
  const currentId = useRef<string | null>(null);
  useEffect(() => {
    currentId.current = selectedId;
  }, [selectedId]);

  const exercise: ExerciseDetail | null | undefined = detail.data;
  const submissions: Submission[] | undefined = history.data;
  const historySettled =
    submissions !== undefined || history.status === "error";
  const code =
    draft && draft.id === selectedId
      ? draft.code
      : (submissions?.[0]?.code ?? exercise?.starterCode ?? "");
  const submitError =
    failure && failure.id === selectedId ? failure.message : "";
  const shownOutcome = outcome && outcome.id === selectedId ? outcome : null;

  const select = (id: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("exercise", id);
        return next;
      },
      { replace: true },
    );

  const submit = async () => {
    if (submitting.current || !exercise) return;
    const id = exercise.publicId;
    if (code.trim() === "") {
      setFailure({ id, message: "Hãy viết code trước khi nộp." });
      return;
    }
    if (code.length > MAX_CODE_LENGTH) {
      setFailure({
        id,
        message: `Code dài quá ${MAX_CODE_LENGTH.toLocaleString("vi-VN")} ký tự, hãy rút gọn lại.`,
      });
      return;
    }
    submitting.current = true;
    setPending(true);
    setFailure(null);
    try {
      const value = await practiceService.submit(id, code, itemId ?? undefined);
      if (value.submission.status === "PASSED") {
        setPassedIds((prev) => new Set(prev).add(id));
      }
      // The learner may have moved to another exercise while waiting.
      if (currentId.current === id) {
        setOutcome({ id, value });
        setTab("result");
        history.retry();
      }
    } catch (error) {
      if (currentId.current === id) {
        setFailure({ id, message: toPracticeMessage(handleApiError(error)) });
      }
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };

  // Keep an asked-for hint on the submission shown, and refresh the history,
  // which now carries it too.
  const attachHint = (
    exerciseId: string,
    submissionId: string,
    hint: SubmissionHint,
  ) => {
    setOutcome((prev) =>
      prev &&
      prev.id === exerciseId &&
      prev.value.submission.publicId === submissionId
        ? {
            ...prev,
            value: {
              ...prev.value,
              submission: { ...prev.value.submission, hint },
            },
          }
        : prev,
    );
    if (currentId.current === exerciseId) history.retry();
  };

  const passedCount = exercises
    ? exercises.filter((e) => isPassed(e.publicId, e.passed)).length
    : 0;

  return (
    <div className="page page-wide pr-page">
      <PageHead
        title="Luyện tập"
        lead={
          exercises && exercises.length > 0
            ? `Đã đạt ${passedCount}/${exercises.length} bài của kỹ năng này.`
            : "Viết code, nộp bài và xem từng test chạy ra sao."
        }
        actions={
          <Link to={ROUTES.roadmap} className="btn btn-secondary">
            Về lộ trình
          </Link>
        }
      />

      {list.status === "loading" && !exercises && (
        <SkeletonRows rows={4} label="Đang tải bài tập" />
      )}

      {list.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <div className="alert-body">
            <span className="alert-title">Không tải được bài tập</span>
            <p>{list.error}</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={list.retry}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {list.status === "ready" && exercises?.length === 0 && (
        <EmptyState
          icon="flag"
          title="Kỹ năng này chưa có bài tập"
          text="Bài tập sẽ được bổ sung sau. Bạn có thể quay lại lộ trình để học tiếp."
          actions={
            <Link to={ROUTES.roadmap} className="btn btn-primary">
              Về lộ trình
            </Link>
          }
        />
      )}

      {exercises && exercises.length > 0 && selectedId && (
        <>
          <ExercisePicker
            exercises={exercises}
            passedIds={passedIds}
            selectedId={selectedId}
            onSelect={select}
          />

          {detail.status === "error" && (
            <div className="alert alert-danger" role="alert">
              <div className="alert-body">
                <span className="alert-title">Không tải được bài tập</span>
                <p>{detail.error}</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={detail.retry}
                >
                  Thử lại
                </button>
              </div>
            </div>
          )}

          {detail.status === "loading" && !exercise && (
            <SkeletonRows rows={4} label="Đang tải đề bài" />
          )}

          {detail.status === "ready" && exercise === null && (
            <EmptyState
              icon="flag"
              title="Không tìm thấy bài tập này"
              text="Bài tập không tồn tại hoặc chưa được mở."
            />
          )}

          {exercise && (
            <div className="pr-layout">
              <section className="pr-pane" aria-labelledby="pr-exercise-title">
                <h2 id="pr-exercise-title" className="h3">
                  {exercise.title}
                </h2>
                <ExerciseStatement exercise={exercise} />
              </section>

              <section className="pr-pane" aria-label="Soạn code và kết quả">
                {historySettled ? (
                  <LazyCodeEditor
                    value={code}
                    onChange={(next) =>
                      setDraft({ id: exercise.publicId, code: next })
                    }
                    language={exercise.language}
                    label={`Code cho bài ${exercise.title}`}
                  />
                ) : (
                  <SkeletonRows rows={4} label="Đang tải code" />
                )}

                <div className="od-cluster pr-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={pending || !historySettled}
                    onClick={() => void submit()}
                  >
                    {pending ? (
                      <>
                        <span className="spinner" aria-hidden="true" />
                        Đang chấm…
                      </>
                    ) : (
                      "Chạy và chấm"
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={pending}
                    onClick={() =>
                      setDraft({
                        id: exercise.publicId,
                        code: exercise.starterCode,
                      })
                    }
                  >
                    Đặt lại về mẫu
                  </button>
                  <span className="pr-note num">
                    {code.length.toLocaleString("vi-VN")}/
                    {MAX_CODE_LENGTH.toLocaleString("vi-VN")}
                  </span>
                </div>
                {pending && (
                  <p className="pr-note" role="status">
                    Đang chấm bài, có thể mất tới 30 giây…
                  </p>
                )}
                {submitError && (
                  <div className="alert alert-danger" role="alert">
                    <div className="alert-body">
                      <p>{submitError}</p>
                    </div>
                  </div>
                )}

                {shownOutcome?.value.roadmapItemCompleted && (
                  <div className="alert alert-ok" role="status">
                    <div className="alert-body">
                      <span className="alert-title">Hoàn thành kỹ năng</span>
                      <p>
                        Bạn đã đạt hết bài tập của kỹ năng này, mục trong lộ
                        trình đã được đánh dấu xong.
                      </p>
                      <Link
                        to={ROUTES.roadmap}
                        className="btn btn-primary btn-sm"
                      >
                        Về lộ trình
                      </Link>
                    </div>
                  </div>
                )}

                <div
                  className="pr-tabs"
                  role="group"
                  aria-label="Kết quả hoặc lịch sử"
                >
                  <button
                    type="button"
                    className={cx("pr-tab", tab === "result" && "is-on")}
                    aria-pressed={tab === "result"}
                    onClick={() => setTab("result")}
                  >
                    Kết quả
                  </button>
                  <button
                    type="button"
                    className={cx("pr-tab", tab === "history" && "is-on")}
                    aria-pressed={tab === "history"}
                    onClick={() => setTab("history")}
                  >
                    Lịch sử nộp
                  </button>
                </div>

                {tab === "result" &&
                  (shownOutcome ? (
                    <SubmissionResult
                      submission={shownOutcome.value.submission}
                      visibleCases={exercise.visibleCases}
                      onHint={(submissionId, hint) =>
                        attachHint(exercise.publicId, submissionId, hint)
                      }
                    />
                  ) : (
                    <p className="pr-note">
                      Bấm “Chạy và chấm” để xem kết quả từng test.
                    </p>
                  ))}
                {tab === "history" &&
                  (history.status === "error" ? (
                    <p className="pr-note">{history.error}</p>
                  ) : (
                    <SubmissionHistory
                      submissions={submissions ?? []}
                      onRestore={(submission) => {
                        setDraft({
                          id: exercise.publicId,
                          code: submission.code,
                        });
                        setOutcome({
                          id: exercise.publicId,
                          value: { submission, roadmapItemCompleted: false },
                        });
                      }}
                    />
                  ))}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PracticePage;
