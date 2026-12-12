import Modal from "../../components/Modal";
import type { RoadmapQuota } from "../../types/roadmapTypes";

/** Asks before POST /roadmap/generate replaces the current roadmap. */
export function RegenerateModal({
  quota,
  onConfirm,
  onClose,
}: {
  quota: RoadmapQuota;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Tạo lại lộ trình?"
      alert
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Giữ lộ trình hiện tại
          </button>
          <button type="button" className="btn btn-primary" onClick={onConfirm}>
            Tạo lại
          </button>
        </>
      }
    >
      <div className="od-stack">
        <p>
          PathWise sẽ xếp một lộ trình mới theo hồ sơ học tập hiện tại của bạn,
          và lộ trình mới sẽ thay cho lộ trình đang hiển thị.
        </p>
        <ul className="rm-modal-list">
          <li>Kỹ năng bạn đã hoàn thành sẽ không bị xếp học lại.</li>
          <li>
            Kỹ năng bị chia nhiều tuần mà bạn mới xong một phần sẽ được xếp lại
            từ đầu.
          </li>
          <li>
            Hôm nay bạn còn {quota.remaining}/{quota.limit} lượt tạo, lần này
            dùng 1 lượt.
          </li>
        </ul>
        <p className="small muted">Việc tạo có thể mất đến một phút.</p>
      </div>
    </Modal>
  );
}
