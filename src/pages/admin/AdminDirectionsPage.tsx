import { useState } from "react";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import PageHead from "../../components/PageHead";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { catalogService } from "../../services/catalogService";
import { handleApiError } from "../../shared/handleApiError";
import { MATURITY_LABELS } from "../../types/catalogTypes";
import type { AdminDirection } from "../../types/catalogTypes";
import DirectionFormModal from "./DirectionFormModal";

type Dialog =
  | { kind: "form"; direction?: AdminDirection }
  | { kind: "delete"; direction: AdminDirection };

/** Admin table of directions (hướng học): add, edit and delete. */
const AdminDirectionsPage = () => {
  usePageTitle("Hướng học");
  const { showToast } = useToast();
  // Bumped after every write so the table reloads.
  const [version, setVersion] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { status, data, error, retry } = useLoad(`directions|${version}`, () =>
    catalogService.listDirections(),
  );

  const onSaved = (message: string) => {
    setDialog(null);
    showToast(message);
    setVersion((v) => v + 1);
  };

  const confirmDelete = async (direction: AdminDirection) => {
    setDeleting(true);
    try {
      await catalogService.removeDirection(direction.publicId);
      setDialog(null);
      showToast("Đã xóa hướng học.");
      setVersion((v) => v + 1);
    } catch (e) {
      // 409 (still has skills or learning profiles): the backend message is
      // safe to show as it is.
      showToast(handleApiError(e).message, "warn");
      setDialog(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page page-wide">
      <PageHead
        eyebrow="Quản trị"
        title="Hướng học"
        lead="Mỗi hướng học gom các kỹ năng của một lộ trình. Hướng dùng chung chứa kỹ năng nền tảng mà mọi hướng có thể yêu cầu trước."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setDialog({ kind: "form" })}
          >
            Thêm hướng học
          </button>
        }
      />

      {status === "error" && (
        <div className="alert alert-danger" role="alert">
          <Icon name="alert" />
          <div className="alert-body">
            <div>{error}</div>
            <button type="button" className="link-btn" onClick={retry}>
              Thử lại
            </button>
          </div>
        </div>
      )}

      {status === "loading" && !data ? (
        <p className="od-row muted" role="status">
          <span className="spinner" aria-hidden="true" />
          Đang tải hướng học…
        </p>
      ) : data && data.length === 0 ? (
        <EmptyState
          icon="compass"
          title="Chưa có hướng học nào"
          text="Thêm hướng học đầu tiên để bắt đầu xây dựng kỹ năng."
        />
      ) : (
        data && (
          <div className="table-wrap" aria-busy={status === "loading"}>
            <table className="table">
              <caption className="sr-only">Danh sách hướng học</caption>
              <thead>
                <tr>
                  <th scope="col">Hướng học</th>
                  <th scope="col">Mức độ</th>
                  <th scope="col">Số kỹ năng</th>
                  <th scope="col">Người phụ trách</th>
                  <th scope="col">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr key={item.publicId}>
                    <td className="cell-title">
                      <strong>{item.name}</strong>
                      {item.isShare && (
                        <>
                          {" "}
                          <span className="chip chip-outline">Dùng chung</span>
                        </>
                      )}
                      <br />
                      <span className="mono tiny">{item.slug}</span>
                    </td>
                    <td>
                      <span
                        className={
                          item.maturity === "FULL"
                            ? "chip chip-mastered"
                            : "chip chip-partial"
                        }
                      >
                        {MATURITY_LABELS[item.maturity]}
                      </span>
                    </td>
                    <td className="num">{item.skillCount}</td>
                    <td>{item.ownerNote ?? "—"}</td>
                    <td>
                      <div className="od-cluster">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            setDialog({ kind: "form", direction: item })
                          }
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            setDialog({ kind: "delete", direction: item })
                          }
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {dialog?.kind === "form" && (
        <DirectionFormModal
          direction={dialog.direction}
          onClose={() => setDialog(null)}
          onSaved={onSaved}
        />
      )}
      {dialog?.kind === "delete" && (
        <Modal
          alert
          title="Xóa hướng học này?"
          onClose={() => setDialog(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDialog(null)}
                disabled={deleting}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger-solid"
                onClick={() => void confirmDelete(dialog.direction)}
                disabled={deleting}
              >
                {deleting ? "Đang xóa…" : "Xóa hướng học"}
              </button>
            </>
          }
        >
          <p>
            <strong>{dialog.direction.name}</strong> sẽ bị xóa. Hướng học còn kỹ
            năng hoặc hồ sơ học tập sẽ không xóa được; hãy chuyển hoặc xóa chúng
            trước.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default AdminDirectionsPage;
