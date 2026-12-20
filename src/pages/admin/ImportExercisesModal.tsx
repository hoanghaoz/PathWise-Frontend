import { useState } from "react";
import type { ChangeEvent } from "react";

import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import { adminExerciseService } from "../../services/adminExerciseService";
import { toAdminMessage } from "../../shared/adminErrors";
import { handleApiError } from "../../shared/handleApiError";
import type {
  ExerciseSeed,
  ImportReport,
} from "../../types/adminExerciseTypes";
import { EXERCISE_LIMITS } from "../../types/adminExerciseTypes";

type Check =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "clean"; report: ImportReport }
  | { kind: "problems"; problems: string[]; message: string };

const MAX_PROBLEMS_SHOWN = 100;

/** `details.problems` of a rejected import, if the backend sent a string list. */
const problemsOf = (details: unknown): string[] => {
  if (typeof details !== "object" || details === null) return [];
  const problems = (details as { problems?: unknown }).problems;
  if (!Array.isArray(problems)) return [];
  return problems
    .filter((p): p is string => typeof p === "string")
    .slice(0, MAX_PROBLEMS_SHOWN);
};

/**
 * Import from a JSON file. The file is always dry-run first; "Xác nhận nhập"
 * stays off until the dry run comes back clean for the file as chosen.
 */
const ImportExercisesModal = ({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: (message: string) => void;
}) => {
  const [fileName, setFileName] = useState("");
  const [seeds, setSeeds] = useState<ExerciseSeed[] | null>(null);
  const [check, setCheck] = useState<Check>({ kind: "idle" });
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setFileName(file.name);
    setSeeds(null);
    setError("");

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setCheck({
        kind: "problems",
        message: "Tệp không phải JSON hợp lệ.",
        problems: [],
      });
      return;
    }
    // Accept a bare array, or an object like { exercises: [...] }.
    const list = Array.isArray(parsed)
      ? parsed
      : typeof parsed === "object" &&
          parsed !== null &&
          Array.isArray((parsed as { exercises?: unknown }).exercises)
        ? (parsed as { exercises: unknown[] }).exercises
        : null;
    const { min, max } = EXERCISE_LIMITS.importBatch;
    if (!list) {
      setCheck({
        kind: "problems",
        message: "Tệp cần là một mảng các bài tập.",
        problems: [],
      });
      return;
    }
    if (list.length < min || list.length > max) {
      setCheck({
        kind: "problems",
        message: `Mỗi lần nhập từ ${min} đến ${max} bài tập (tệp có ${list.length}).`,
        problems: [],
      });
      return;
    }

    const batch = list as ExerciseSeed[];
    setSeeds(batch);
    setCheck({ kind: "checking" });
    try {
      const report = await adminExerciseService.importSeeds(batch, true);
      setCheck({ kind: "clean", report });
    } catch (e) {
      const failure = handleApiError(e);
      const problems = problemsOf(failure.details);
      setCheck({
        kind: "problems",
        // The backend wording ("Import rejected, N problem(s)...") is English.
        message: problems.length
          ? `Tệp có ${problems.length >= MAX_PROBLEMS_SHOWN ? `từ ${MAX_PROBLEMS_SHOWN}` : problems.length} lỗi.`
          : toAdminMessage(failure),
        problems,
      });
    }
  };

  const confirm = async () => {
    if (!seeds) return;
    setImporting(true);
    setError("");
    try {
      const report = await adminExerciseService.importSeeds(seeds, false);
      onImported(
        `Đã nhập: tạo mới ${report.created}, cập nhật ${report.updated} bài tập.`,
      );
    } catch (e) {
      setError(toAdminMessage(handleApiError(e)));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      wide
      title="Nhập bài tập từ JSON"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={importing}
          >
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void confirm()}
            disabled={check.kind !== "clean" || importing}
          >
            {importing ? "Đang nhập…" : "Xác nhận nhập"}
          </button>
        </>
      }
    >
      <div className="od-stack">
        <p className="muted">
          Chọn tệp JSON (mảng 1–200 bài tập, định dạng giống tệp “Xuất JSON”).
          Tệp được chạy thử trước, chưa ghi gì. Bài trùng slug sẽ được cập nhật
          và <strong>toàn bộ test case của nó bị thay</strong> bằng test case
          trong tệp.
        </p>

        <div className="field">
          <label htmlFor="imp-file">Tệp JSON</label>
          <input
            id="imp-file"
            type="file"
            accept="application/json,.json"
            className="input"
            onChange={(e) => void onFile(e)}
            disabled={importing}
          />
          {fileName && <p className="help">Đã chọn: {fileName}</p>}
        </div>

        <div aria-live="polite">
          {check.kind === "checking" && (
            <p className="od-row muted" role="status">
              <span className="spinner" aria-hidden="true" />
              Đang kiểm tra tệp…
            </p>
          )}
          {check.kind === "clean" && (
            <div className="alert alert-ok" role="status">
              <Icon name="check" />
              <div className="alert-body">
                Tệp hợp lệ. Sẽ tạo mới <strong>{check.report.created}</strong>{" "}
                và cập nhật <strong>{check.report.updated}</strong> bài tập.
              </div>
            </div>
          )}
          {check.kind === "problems" && (
            <div className="alert alert-danger" role="alert">
              <Icon name="alert" />
              <div className="alert-body">
                <div>
                  {check.message}
                  {check.problems.length > 0 &&
                    " Chưa có gì được ghi. Sửa các lỗi sau rồi chọn lại tệp:"}
                </div>
                {check.problems.length > 0 && (
                  <ul className="err-list">
                    {check.problems.map((problem, i) => (
                      <li key={i}>{problem}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
          {error && (
            <div className="alert alert-danger" role="alert">
              <Icon name="alert" />
              <div className="alert-body">{error}</div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ImportExercisesModal;
