import { useState } from "react";
import type { FormEvent } from "react";
import Markdown from "react-markdown";

import LazyCodeEditor from "../../components/code/LazyCodeEditor";
import TestCaseEditor from "../../components/admin/TestCaseEditor";
import type { TestCaseRow } from "../../components/admin/TestCaseEditor";
import Modal from "../../components/Modal";
import { useLoad } from "../../hooks/useLoad";
import { adminExerciseService } from "../../services/adminExerciseService";
import { toAdminMessage } from "../../shared/adminErrors";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import {
  intInRange,
  kebabSlug,
  maxLength,
  optionalIntInRange,
  required,
} from "../../shared/validators";
import type {
  AdminExercise,
  AdminExerciseLanguage,
  UpdateExerciseRequest,
} from "../../types/adminExerciseTypes";
import {
  ADMIN_EXERCISE_LANGUAGES,
  EXERCISE_LIMITS,
  LANGUAGE_LABELS,
} from "../../types/adminExerciseTypes";
import { difficultyLabel } from "../practice/practiceFormat";

interface ExerciseFormModalProps {
  skillPublicId: string;
  /** Present when editing; the full exercise is fetched (test cases too). */
  exercisePublicId?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

type Field =
  | "title"
  | "slug"
  | "statement"
  | "difficulty"
  | "starterCode"
  | "timeLimitSeconds"
  | "memoryLimitKb"
  | "position"
  | "testCases";
type Errors = Partial<Record<Field, string>>;

const FIELD_IDS: Record<Field, string> = {
  title: "ex-title",
  slug: "ex-slug",
  statement: "ex-statement",
  difficulty: "ex-difficulty",
  starterCode: "ex-starter",
  timeLimitSeconds: "ex-time",
  memoryLimitKb: "ex-memory",
  position: "ex-position",
  testCases: "ex-cases",
};

const VISIBLE_CASE_MESSAGE =
  "Bài đã publish cần ít nhất một test case hiển thị (không ẩn). Hãy thêm một test hiển thị (bỏ chọn “Test ẩn”), hoặc bỏ chọn Publish.";

const numberOrUndefined = (value: string): number | undefined =>
  value.trim() ? Number(value) : undefined;

/** Loads the exercise when editing, then shows the form. */
const ExerciseFormModal = (props: ExerciseFormModalProps) => {
  const { exercisePublicId, onClose } = props;
  const detail = useLoad(
    exercisePublicId ? `exercise|${exercisePublicId}` : null,
    () => adminExerciseService.get(exercisePublicId ?? ""),
    toAdminMessage,
  );

  if (exercisePublicId && !detail.data) {
    return (
      <Modal title="Sửa bài tập" onClose={onClose}>
        {detail.error ? (
          <div className="alert alert-danger" role="alert">
            <div className="alert-body">
              <div>{detail.error}</div>
              <button type="button" className="link-btn" onClick={detail.retry}>
                Thử lại
              </button>
            </div>
          </div>
        ) : (
          <p className="od-row muted" role="status">
            <span className="spinner" aria-hidden="true" />
            Đang tải bài tập…
          </p>
        )}
      </Modal>
    );
  }
  return <ExerciseForm {...props} exercise={detail.data} />;
};

const ExerciseForm = ({
  skillPublicId,
  exercise,
  onClose,
  onSaved,
}: ExerciseFormModalProps & { exercise?: AdminExercise }) => {
  const creating = !exercise;

  const [slug, setSlug] = useState(exercise?.slug ?? "");
  const [title, setTitle] = useState(exercise?.title ?? "");
  const [statement, setStatement] = useState(exercise?.statement ?? "");
  const [preview, setPreview] = useState(false);
  const [difficulty, setDifficulty] = useState(
    String(exercise?.difficulty ?? 2),
  );
  const [language, setLanguage] = useState<AdminExerciseLanguage>(
    exercise?.language ?? "JAVASCRIPT",
  );
  const [starterCode, setStarterCode] = useState(exercise?.starterCode ?? "");
  const [timeLimit, setTimeLimit] = useState(
    exercise ? String(exercise.timeLimitSeconds) : "",
  );
  const [memoryLimit, setMemoryLimit] = useState(
    exercise ? String(exercise.memoryLimitKb) : "",
  );
  const [position, setPosition] = useState(
    exercise ? String(exercise.position) : "",
  );
  const [isPublished, setIsPublished] = useState(
    exercise?.isPublished ?? false,
  );
  const [rows, setRows] = useState<TestCaseRow[]>(
    () =>
      exercise?.testCases?.map((t) => ({
        key: `saved-${t.id}`,
        id: t.id,
        input: t.input,
        expectedOutput: t.expectedOutput,
        isHidden: t.isHidden,
      })) ?? [],
  );
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // A published exercise needs a test case learners can see (not hidden), also
  // after the removals and new rows of this very save.
  const hasVisibleCase = rows.some((r) => !r.removed && !r.isHidden);

  const clear = (field: Field) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const validate = (): Errors => {
    const next: Errors = {
      slug: kebabSlug(slug),
      title:
        required("tiêu đề")(title) ||
        maxLength("tiêu đề", EXERCISE_LIMITS.title)(title),
      statement:
        required("đề bài")(statement) ||
        maxLength("đề bài", EXERCISE_LIMITS.text)(statement),
      difficulty: intInRange(
        "độ khó",
        EXERCISE_LIMITS.difficulty.min,
        EXERCISE_LIMITS.difficulty.max,
      )(difficulty),
      starterCode: maxLength(
        "code khởi tạo",
        EXERCISE_LIMITS.starterCode,
      )(starterCode),
      timeLimitSeconds: optionalIntInRange(
        "thời gian chạy",
        EXERCISE_LIMITS.timeSeconds.min,
        EXERCISE_LIMITS.timeSeconds.max,
      )(timeLimit),
      memoryLimitKb: optionalIntInRange(
        "giới hạn bộ nhớ",
        EXERCISE_LIMITS.memoryKb.min,
        EXERCISE_LIMITS.memoryKb.max,
      )(memoryLimit),
      position: optionalIntInRange("vị trí", 0, 1_000_000)(position),
    };
    if (isPublished && !hasVisibleCase) {
      next.testCases = VISIBLE_CASE_MESSAGE;
    }
    for (const key of Object.keys(next) as Field[]) {
      if (!next[key]) delete next[key];
    }
    return next;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    const found = validate();
    const first = (Object.keys(FIELD_IDS) as Field[]).find((f) => found[f]);
    if (first) {
      setErrors(found);
      document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }

    setSaving(true);
    try {
      const live = rows.filter((r) => !r.removed);
      if (!exercise) {
        await adminExerciseService.create({
          skillPublicId,
          slug: slug.trim(),
          title: title.trim(),
          statement,
          difficulty: Number(difficulty),
          language,
          starterCode,
          timeLimitSeconds: numberOrUndefined(timeLimit),
          memoryLimitKb: numberOrUndefined(memoryLimit),
          position: numberOrUndefined(position),
          isPublished,
          testCases: live.map((r) => ({
            input: r.input,
            expectedOutput: r.expectedOutput,
            isHidden: r.isHidden,
          })),
        });
        onSaved("Đã thêm bài tập.");
        return;
      }

      const body: UpdateExerciseRequest = {};
      if (slug.trim() !== exercise.slug) body.slug = slug.trim();
      if (title.trim() !== exercise.title) body.title = title.trim();
      if (statement !== exercise.statement) body.statement = statement;
      if (Number(difficulty) !== exercise.difficulty)
        body.difficulty = Number(difficulty);
      if (language !== exercise.language) body.language = language;
      if (starterCode !== exercise.starterCode) body.starterCode = starterCode;
      const time = numberOrUndefined(timeLimit);
      if (time !== undefined && time !== exercise.timeLimitSeconds)
        body.timeLimitSeconds = time;
      const memory = numberOrUndefined(memoryLimit);
      if (memory !== undefined && memory !== exercise.memoryLimitKb)
        body.memoryLimitKb = memory;
      const pos = numberOrUndefined(position);
      if (pos !== undefined && pos !== exercise.position) body.position = pos;
      if (isPublished !== exercise.isPublished) body.isPublished = isPublished;

      const added = rows.filter((r) => r.id === undefined && !r.removed);
      const removed = rows.filter((r) => r.id !== undefined && r.removed);
      if (
        Object.keys(body).length === 0 &&
        added.length === 0 &&
        removed.length === 0
      ) {
        onClose();
        return;
      }

      // Order matters for the backend rules (a published exercise always keeps
      // a visible test case): add first, so publishing finds one and a
      // replacement exists before an old one goes; then change the exercise,
      // so unpublishing happens before the last visible case is removed; then
      // remove.
      for (const row of added) {
        await adminExerciseService.addTestCase(exercise.publicId, {
          input: row.input,
          expectedOutput: row.expectedOutput,
          isHidden: row.isHidden,
        });
      }
      if (Object.keys(body).length > 0) {
        await adminExerciseService.update(exercise.publicId, body);
      }
      for (const row of removed) {
        if (row.id !== undefined) {
          await adminExerciseService.removeTestCase(exercise.publicId, row.id);
        }
      }
      onSaved("Đã cập nhật bài tập.");
    } catch (e) {
      const failure = handleApiError(e);
      const fields = failure.fieldErrors;
      const mapped: Errors = {};
      for (const key of Object.keys(FIELD_IDS) as Field[]) {
        if (fields[key]) mapped[key] = fields[key];
      }
      if (failure.statusCode === 409 && /slug/i.test(failure.message)) {
        mapped.slug = toAdminMessage(failure);
      }
      if (Object.keys(mapped).length > 0) {
        setErrors(mapped);
        const firstKey = (Object.keys(FIELD_IDS) as Field[]).find(
          (f) => mapped[f],
        );
        if (firstKey) document.getElementById(FIELD_IDS[firstKey])?.focus();
      } else {
        setFormError(toAdminMessage(failure));
      }
    } finally {
      setSaving(false);
    }
  };

  const text =
    (setter: (value: string) => void, field: Field) =>
    (e: { target: { value: string } }) => {
      setter(e.target.value);
      clear(field);
    };

  const errorProps = (field: Field) => ({
    "aria-invalid": errors[field] ? ("true" as const) : ("false" as const),
    "aria-describedby": `${FIELD_IDS[field]}-err`,
  });
  const errorText = (field: Field) => (
    <p
      id={`${FIELD_IDS[field]}-err`}
      className="error-text"
      hidden={!errors[field]}
    >
      {errors[field]}
    </p>
  );

  return (
    <Modal
      wide
      title={creating ? "Thêm bài tập" : "Sửa bài tập"}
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
            form="exercise-form"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? "Đang lưu…" : creating ? "Thêm bài tập" : "Lưu thay đổi"}
          </button>
        </>
      }
    >
      <form
        id="exercise-form"
        className="od-stack"
        onSubmit={(e) => void onSubmit(e)}
        noValidate
      >
        {formError && (
          <div className="alert alert-danger" role="alert">
            {formError}
          </div>
        )}

        <div className="field">
          <label htmlFor="ex-title">
            Tiêu đề
            <span className="req" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="ex-title"
            className="input"
            value={title}
            onChange={text(setTitle, "title")}
            maxLength={EXERCISE_LIMITS.title}
            aria-required="true"
            {...errorProps("title")}
          />
          {errorText("title")}
        </div>

        <div className="field">
          <label htmlFor="ex-slug">
            Slug
            <span className="req" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="ex-slug"
            className="input mono"
            value={slug}
            onChange={text(setSlug, "slug")}
            aria-required="true"
            {...errorProps("slug")}
          />
          <p className="help">
            Chữ thường, số và dấu gạch ngang, ví dụ: sum-of-two-numbers.
          </p>
          {errorText("slug")}
        </div>

        <div className="field">
          <div className="ac-label-row">
            <label htmlFor="ex-statement">
              Đề bài (Markdown)
              <span className="req" aria-hidden="true">
                *
              </span>
            </label>
            <div className="pr-tabs" role="group" aria-label="Chế độ đề bài">
              <button
                type="button"
                className={cx("pr-tab", !preview && "is-on")}
                aria-pressed={!preview}
                onClick={() => setPreview(false)}
              >
                Soạn
              </button>
              <button
                type="button"
                className={cx("pr-tab", preview && "is-on")}
                aria-pressed={preview}
                onClick={() => setPreview(true)}
              >
                Xem trước
              </button>
            </div>
          </div>
          {preview ? (
            <div className="pr-statement ac-preview" aria-live="polite">
              {statement.trim() ? (
                <Markdown>{statement}</Markdown>
              ) : (
                <p className="muted">Chưa có nội dung để xem trước.</p>
              )}
            </div>
          ) : (
            <textarea
              id="ex-statement"
              className="textarea ac-statement"
              value={statement}
              onChange={text(setStatement, "statement")}
              aria-required="true"
              {...errorProps("statement")}
            />
          )}
          {errorText("statement")}
        </div>

        <div className="ac-grid">
          <div className="field">
            <label htmlFor="ex-difficulty">Độ khó</label>
            <select
              id="ex-difficulty"
              className="select"
              value={difficulty}
              onChange={text(setDifficulty, "difficulty")}
              {...errorProps("difficulty")}
            >
              {[1, 2, 3, 4, 5].map((d) => (
                <option key={d} value={d}>
                  {difficultyLabel(d)}
                </option>
              ))}
            </select>
            {errorText("difficulty")}
          </div>
          <div className="field">
            <label htmlFor="ex-language">Ngôn ngữ</label>
            <select
              id="ex-language"
              className="select"
              value={language}
              onChange={(e) =>
                setLanguage(e.target.value as AdminExerciseLanguage)
              }
            >
              {ADMIN_EXERCISE_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_LABELS[l]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ex-time">Thời gian chạy (giây)</label>
            <input
              id="ex-time"
              className="input"
              inputMode="numeric"
              value={timeLimit}
              onChange={text(setTimeLimit, "timeLimitSeconds")}
              placeholder="Mặc định"
              {...errorProps("timeLimitSeconds")}
            />
            <p className="help">
              {EXERCISE_LIMITS.timeSeconds.min}–
              {EXERCISE_LIMITS.timeSeconds.max}
            </p>
            {errorText("timeLimitSeconds")}
          </div>
          <div className="field">
            <label htmlFor="ex-memory">Bộ nhớ (KB)</label>
            <input
              id="ex-memory"
              className="input"
              inputMode="numeric"
              value={memoryLimit}
              onChange={text(setMemoryLimit, "memoryLimitKb")}
              placeholder="Mặc định"
              {...errorProps("memoryLimitKb")}
            />
            <p className="help">
              {EXERCISE_LIMITS.memoryKb.min}–{EXERCISE_LIMITS.memoryKb.max}
            </p>
            {errorText("memoryLimitKb")}
          </div>
          <div className="field">
            <label htmlFor="ex-position">Vị trí</label>
            <input
              id="ex-position"
              className="input"
              inputMode="numeric"
              value={position}
              onChange={text(setPosition, "position")}
              placeholder="Mặc định"
              {...errorProps("position")}
            />
            {errorText("position")}
          </div>
        </div>

        <div className="field" id="ex-starter">
          <span className="ac-label" id="ex-starter-label">
            Code khởi tạo
          </span>
          <LazyCodeEditor
            value={starterCode}
            onChange={(code) => {
              setStarterCode(code);
              clear("starterCode");
            }}
            language={language}
            label="Code khởi tạo của bài tập"
          />
          <p
            id="ex-starter-err"
            className="error-text"
            hidden={!errors.starterCode}
          >
            {errors.starterCode}
          </p>
        </div>

        <div id="ex-cases" tabIndex={-1}>
          <TestCaseEditor
            rows={rows}
            onChange={(next) => {
              setRows(next);
              clear("testCases");
            }}
            error={errors.testCases}
            disabled={saving}
          />
        </div>

        <label className="check-row">
          <input
            type="checkbox"
            checked={isPublished}
            // Publishing needs a visible case; an already published exercise
            // stays tickable so it can be unpublished.
            disabled={!isPublished && !hasVisibleCase}
            onChange={(e) => {
              setIsPublished(e.target.checked);
              clear("testCases");
            }}
          />
          <span>
            <strong>Publish</strong>
            <span className="check-meta">
              Học viên chỉ thấy bài đã publish.{" "}
              {hasVisibleCase
                ? "Cần ít nhất một test case hiển thị."
                : "Chưa thể publish: cần ít nhất một test case hiển thị (không ẩn)."}
            </span>
          </span>
        </label>
      </form>
    </Modal>
  );
};

export default ExerciseFormModal;
