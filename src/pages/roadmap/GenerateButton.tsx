import Icon from "../../components/Icon";
import { cx } from "../../shared/cx";

/**
 * Starts POST /roadmap/generate. While the (slow, LLM-backed) request runs it
 * shows a spinner, stays disabled and is marked aria-busy.
 */
export function GenerateButton({
  label,
  generating,
  disabled = false,
  primary = false,
  describedBy,
  onClick,
}: {
  label: string;
  generating: boolean;
  disabled?: boolean;
  primary?: boolean;
  /** Id of the text explaining the quota or why the button is disabled. */
  describedBy?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cx("btn", primary ? "btn-primary" : "btn-secondary")}
      disabled={disabled || generating}
      aria-busy={generating || undefined}
      aria-describedby={describedBy}
      onClick={onClick}
    >
      {generating ? (
        <>
          <span className="spinner" aria-hidden="true" />
          Đang tạo lộ trình…
        </>
      ) : (
        <>
          <Icon name="sparkle" />
          {label}
        </>
      )}
    </button>
  );
}

/**
 * Polite live region: announces that generation started and warns that it is
 * slow. Always rendered so screen readers pick up the change.
 */
export function GeneratingNote({
  generating,
  replacing,
}: {
  generating: boolean;
  /** A roadmap is already shown and stays until the new one is ready. */
  replacing: boolean;
}) {
  return (
    <p role="status" className={cx("rm-generating", generating && "is-on")}>
      {generating ? (
        <>
          <span className="spinner" aria-hidden="true" />
          <span>
            Đang tạo lộ trình… Việc này có thể mất đến một phút, bạn cứ giữ
            trang này mở nhé.
            {replacing
              ? " Lộ trình hiện tại vẫn giữ nguyên cho đến khi bản mới sẵn sàng."
              : ""}
          </span>
        </>
      ) : null}
    </p>
  );
}
