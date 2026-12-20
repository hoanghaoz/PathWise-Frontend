import { useState } from "react";

import LazyCodeEditor from "../../components/code/LazyCodeEditor";
import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import { adminExerciseService } from "../../services/adminExerciseService";
import { toAdminMessage } from "../../shared/adminErrors";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import type {
  AdminExercise,
  DryRunCase,
  DryRunResult,
} from "../../types/adminExerciseTypes";
import {
  EXERCISE_LIMITS,
  LANGUAGE_LABELS,
} from "../../types/adminExerciseTypes";
import { VERDICT_LABELS } from "../practice/practiceFormat";

const SUMMARY: Record<DryRunResult["status"], string> = {
  PASSED: "Đạt tất cả test",
  FAILED: "Chưa đạt",
  ERROR: "Lỗi biên dịch hoặc chạy",
};

const formatTime = (seconds: number | null): string | null =>
  seconds === null ? null : `${seconds.toFixed(2)} giây`;

const CaseRow = ({ result }: { result: DryRunCase }) => {
  const ok = result.verdict === "ACCEPTED";
  const time = formatTime(result.timeSeconds);
  return (
    <li className={cx("pr-result", ok ? "is-ok" : "is-bad")}>
      <p className="pr-result-head">
        <Icon name={ok ? "check" : "x"} className="icon-sm" />
        <span className="pr-result-title">Test #{result.position}</span>
        {result.isHidden && <span className="chip chip-info">Test ẩn</span>}
        <span>{ok ? "Đạt" : "Chưa đạt"}</span>
        <span className="chip chip-outline">
          {VERDICT_LABELS[result.verdict]}
        </span>
        {time && <span className="pr-result-meta">{time}</span>}
        {result.memoryKb !== null && (
          <span className="pr-result-meta">{result.memoryKb} KB</span>
        )}
      </p>
      {/* Admins see every test, hidden ones included. */}
      <div className="ac-io">
        <div>
          <p className="pr-label">Input</p>
          <pre className="pr-code">{result.input}</pre>
        </div>
        <div>
          <p className="pr-label">Mong đợi</p>
          <pre className="pr-code">{result.expectedOutput}</pre>
        </div>
        <div>
          <p className="pr-label">Thực tế</p>
          <pre className="pr-code">{result.actualOutput ?? "(không có)"}</pre>
        </div>
      </div>
      {result.message && (
        <pre className="pr-code pr-code-error">{result.message}</pre>
      )}
    </li>
  );
};

/**
 * Runs a sample solution through every test case (hidden ones too) without
 * saving a submission. Judging is synchronous and can take ~30 s.
 */
const DryRunModal = ({
  exercise,
  onClose,
}: {
  exercise: AdminExercise;
  onClose: () => void;
}) => {
  const [code, setCode] = useState(exercise.starterCode);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DryRunResult | null>(null);

  const tooLong = code.length > EXERCISE_LIMITS.dryRunCode;

  const run = async () => {
    setRunning(true);
    setError("");
    setResult(null);
    try {
      setResult(await adminExerciseService.dryRun(exercise.publicId, code));
    } catch (e) {
      setError(toAdminMessage(handleApiError(e)));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Modal
      wide
      title={`Chạy thử: ${exercise.title}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void run()}
            disabled={running || tooLong || !code.trim()}
          >
            {running ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Đang chạy…
              </>
            ) : (
              <>
                <Icon name="play" className="icon-sm" />
                Chạy thử
              </>
            )}
          </button>
        </>
      }
    >
      <div className="od-stack">
        <p className="muted">
          Chạy lời giải mẫu ({LANGUAGE_LABELS[exercise.language]}) qua toàn bộ
          test case, kể cả test ẩn. Không lưu bài nộp và chạy được cả bài nháp.
          Có thể mất tới khoảng 30 giây.
        </p>

        <div className="field">
          <span className="ac-label">Lời giải mẫu</span>
          <LazyCodeEditor
            value={code}
            onChange={setCode}
            language={exercise.language}
            label="Lời giải mẫu để chạy thử"
          />
          <p className="error-text" hidden={!tooLong} role="alert">
            Code tối đa {EXERCISE_LIMITS.dryRunCode} ký tự.
          </p>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <Icon name="alert" />
            <div className="alert-body">{error}</div>
          </div>
        )}

        {result && (
          <section className="pr-results" aria-label="Kết quả chạy thử">
            <p
              className={cx(
                "pr-summary",
                result.status === "PASSED" ? "is-ok" : "is-bad",
              )}
              role="status"
            >
              <strong>{SUMMARY[result.status]}</strong>
              <span className="num">
                {result.passedCount}/{result.totalCount} test
              </span>
            </p>
            <ul className="list-reset pr-result-list">
              {result.results.map((r) => (
                <CaseRow key={r.position} result={r} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </Modal>
  );
};

export default DryRunModal;
