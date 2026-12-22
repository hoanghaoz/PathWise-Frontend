import type { ContentStatus } from "../../types/communityTypes";

/** Moderation buttons: the statuses a question or answer can move to. */
const StatusButtons = ({
  status,
  busy,
  onStatus,
}: {
  status: ContentStatus;
  busy: boolean;
  onStatus: (status: ContentStatus) => void;
}) => (
  <div className="od-cluster">
    {status !== "VISIBLE" && (
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={busy}
        onClick={() => onStatus("VISIBLE")}
      >
        Hiện lại
      </button>
    )}
    {status !== "HIDDEN" && (
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={busy}
        onClick={() => onStatus("HIDDEN")}
      >
        Ẩn
      </button>
    )}
    {status !== "DELETED" && (
      <button
        type="button"
        className="btn btn-danger btn-sm"
        disabled={busy}
        onClick={() => onStatus("DELETED")}
      >
        Xóa
      </button>
    )}
  </div>
);

export default StatusButtons;
