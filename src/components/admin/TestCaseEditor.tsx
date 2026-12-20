import Icon from "../Icon";
import { cx } from "../../shared/cx";
import { EXERCISE_LIMITS } from "../../types/adminExerciseTypes";

/** One row of the editor. Rows with an `id` already exist on the server. */
export interface TestCaseRow {
  /** Local key, stable across edits. */
  key: string;
  /** Server id of a saved test case; absent for a new row. */
  id?: number;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
  /** A saved row marked for removal; it is deleted when the form is saved. */
  removed?: boolean;
}

interface TestCaseEditorProps {
  rows: TestCaseRow[];
  onChange: (rows: TestCaseRow[]) => void;
  error?: string;
  disabled?: boolean;
}

let counter = 0;
const newRowKey = () => `tc-${(counter += 1)}`;

/**
 * Table of test cases: add, remove and hide/show. The backend has no route to
 * edit a saved test case, so saved rows are read-only (remove and re-add).
 */
const TestCaseEditor = ({
  rows,
  onChange,
  error,
  disabled,
}: TestCaseEditorProps) => {
  const live = rows.filter((r) => !r.removed);
  const full = live.length >= EXERCISE_LIMITS.maxTestCases;
  const visibleCount = live.filter((r) => !r.isHidden).length;

  const patch = (key: string, change: Partial<TestCaseRow>) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...change } : r)));

  const remove = (row: TestCaseRow) =>
    onChange(
      row.id === undefined
        ? rows.filter((r) => r.key !== row.key)
        : rows.map((r) => (r.key === row.key ? { ...r, removed: true } : r)),
    );

  return (
    <fieldset className="field ac-cases" disabled={disabled}>
      <legend>
        Test case ({live.length}/{EXERCISE_LIMITS.maxTestCases})
      </legend>
      <p className="muted tiny">
        {visibleCount} test hiển thị, {live.length - visibleCount} test ẩn. Test
        ẩn không hiện cho học viên. Test case đã lưu không sửa được: hãy xóa rồi
        thêm lại.
      </p>

      {live.length === 0 && <p className="muted">Chưa có test case nào.</p>}

      <ol className="list-reset ac-case-list">
        {live.map((row, index) => {
          const saved = row.id !== undefined;
          const n = index + 1;
          return (
            <li key={row.key} className="ac-case">
              <div className="ac-case-head">
                <strong>Test #{n}</strong>
                {saved && <span className="chip chip-outline">Đã lưu</span>}
                {row.isHidden && <span className="chip chip-info">Ẩn</span>}
                <span className="ac-case-actions">
                  {!saved && (
                    <label className="check-row ac-case-hide">
                      <input
                        type="checkbox"
                        checked={row.isHidden}
                        onChange={(e) =>
                          patch(row.key, { isHidden: e.target.checked })
                        }
                      />
                      <span>Test ẩn</span>
                    </label>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => remove(row)}
                    aria-label={`Xóa test #${n}`}
                  >
                    <Icon name="minus" className="icon-sm" />
                    Xóa
                  </button>
                </span>
              </div>
              <div className="ac-case-grid">
                <div className="field">
                  <label htmlFor={`${row.key}-in`}>Input (stdin)</label>
                  <textarea
                    id={`${row.key}-in`}
                    className={cx("textarea", "ac-mono")}
                    value={row.input}
                    readOnly={saved}
                    maxLength={EXERCISE_LIMITS.text}
                    onChange={(e) => patch(row.key, { input: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${row.key}-out`}>Output mong đợi</label>
                  <textarea
                    id={`${row.key}-out`}
                    className={cx("textarea", "ac-mono")}
                    value={row.expectedOutput}
                    readOnly={saved}
                    maxLength={EXERCISE_LIMITS.text}
                    onChange={(e) =>
                      patch(row.key, { expectedOutput: e.target.value })
                    }
                    rows={3}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="error-text" hidden={!error} role="alert">
        {error}
      </p>
      <div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={full}
          onClick={() =>
            onChange([
              ...rows,
              {
                key: newRowKey(),
                input: "",
                expectedOutput: "",
                isHidden: true,
              },
            ])
          }
        >
          <Icon name="plus" className="icon-sm" />
          Thêm test case
        </button>
      </div>
    </fieldset>
  );
};

export default TestCaseEditor;
