import { useState } from "react";
import type { FormEvent } from "react";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import PageHead from "../../components/PageHead";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { catalogService } from "../../services/catalogService";
import { handleApiError } from "../../shared/handleApiError";
import type { AdminSkill } from "../../types/catalogTypes";
import SkillFormModal from "./SkillFormModal";

const PAGE_SIZE = 20;

type Dialog =
  { kind: "form"; skill?: AdminSkill } | { kind: "delete"; skill: AdminSkill };

/** Admin table of skills: filter by direction or text, page, add, edit, delete. */
const AdminSkillsPage = () => {
  usePageTitle("Kỹ năng");
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [directionId, setDirectionId] = useState("");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Bumped after every write so the table reloads.
  const [version, setVersion] = useState(0);

  const directions = useLoad(`directions|${version}`, () =>
    catalogService.listDirections(),
  );
  const skills = useLoad(
    `skills|${search}|${directionId}|${page}|${version}`,
    () =>
      catalogService.listSkills({
        search: search.trim() || undefined,
        directionPublicId: directionId || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
  );

  const data = skills.data;
  const loading = skills.status === "loading";
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = new FormData(event.currentTarget).get("search");
    setPage(1);
    setSearch(typeof field === "string" ? field : "");
  };

  const onSaved = (message: string) => {
    setDialog(null);
    showToast(message);
    setVersion((v) => v + 1);
  };

  const confirmDelete = async (skill: AdminSkill) => {
    setDeleting(true);
    try {
      await catalogService.removeSkill(skill.publicId);
      setDialog(null);
      showToast("Đã xóa kỹ năng.");
      // Deleting the last row of the last page leaves an empty page behind.
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      setVersion((v) => v + 1);
    } catch (e) {
      // 409 (still used by resources, questions, edges, profiles...): the
      // backend message is safe to show as it is.
      showToast(handleApiError(e).message, "warn");
      setDialog(null);
    } finally {
      setDeleting(false);
    }
  };

  const loadError = skills.error || directions.error;

  return (
    <div className="page page-wide">
      <PageHead
        eyebrow="Quản trị"
        title="Kỹ năng"
        lead="Mỗi kỹ năng thuộc một hoặc nhiều hướng học. Cạnh tiên quyết giữa các kỹ năng được chỉnh ở trang Skill graph."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setDialog({ kind: "form" })}
            disabled={!directions.data || directions.data.length === 0}
            title={
              directions.data?.length === 0
                ? "Hãy tạo hướng học trước khi thêm kỹ năng."
                : undefined
            }
          >
            Thêm kỹ năng
          </button>
        }
      />

      <form className="toolbar" onSubmit={onSearch} role="search">
        <div className="field grow">
          <label htmlFor="sk-search">Tìm theo tên hoặc slug</label>
          <input
            id="sk-search"
            name="search"
            className="input"
            defaultValue={search}
            placeholder="Ví dụ: http, git, docker…"
          />
        </div>
        <div className="field">
          <label htmlFor="sk-filter-direction">Hướng học</label>
          <select
            id="sk-filter-direction"
            className="select"
            value={directionId}
            onChange={(e) => {
              setPage(1);
              setDirectionId(e.target.value);
            }}
          >
            <option value="">Tất cả</option>
            {directions.data?.map((d) => (
              <option key={d.publicId} value={d.publicId}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-secondary">
          Tìm
        </button>
      </form>

      {loadError && (
        <div className="alert alert-danger" role="alert">
          <Icon name="alert" />
          <div className="alert-body">
            <div>{loadError}</div>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                if (skills.error) skills.retry();
                if (directions.error) directions.retry();
              }}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {loading && !data ? (
        <p className="od-row muted" role="status">
          <span className="spinner" aria-hidden="true" />
          Đang tải kỹ năng…
        </p>
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon="layers"
          title="Không có kỹ năng phù hợp"
          text="Thử bỏ bộ lọc hoặc tìm bằng từ khóa khác."
        />
      ) : (
        data && (
          <>
            <div className="table-wrap" aria-busy={loading}>
              <table className="table">
                <caption className="sr-only">Danh sách kỹ năng</caption>
                <thead>
                  <tr>
                    <th scope="col">Kỹ năng</th>
                    <th scope="col">Hướng học</th>
                    <th scope="col">Độ khó</th>
                    <th scope="col">Giờ</th>
                    <th scope="col">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.publicId}>
                      <td className="cell-title">
                        <strong>{item.name}</strong>
                        {item.isShared && (
                          <>
                            {" "}
                            <span className="chip chip-outline">
                              Dùng chung
                            </span>
                          </>
                        )}
                        <br />
                        <span className="mono tiny">{item.slug}</span>
                      </td>
                      <td>
                        <div className="od-cluster">
                          {item.directions.map((d) => (
                            <span key={d.publicId} className="chip chip-info">
                              {d.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="num">{item.difficulty}</td>
                      <td className="num">{item.estimatedHours}</td>
                      <td>
                        <div className="od-cluster">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              setDialog({ kind: "form", skill: item })
                            }
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              setDialog({ kind: "delete", skill: item })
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

            <nav className="od-cluster" aria-label="Phân trang">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPage((p) => p - 1)}
                disabled={page <= 1}
              >
                <Icon name="arrowL" className="icon-sm" />
                Trước
              </button>
              <span className="muted" aria-live="polite">
                Trang {page}/{totalPages} · {data.total} kỹ năng
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= totalPages}
              >
                Sau
                <Icon name="arrowR" className="icon-sm" />
              </button>
            </nav>
          </>
        )
      )}

      {dialog?.kind === "form" && directions.data && (
        <SkillFormModal
          skill={dialog.skill}
          directions={directions.data}
          onClose={() => setDialog(null)}
          onSaved={onSaved}
        />
      )}
      {dialog?.kind === "delete" && (
        <Modal
          alert
          title="Xóa kỹ năng này?"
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
                onClick={() => void confirmDelete(dialog.skill)}
                disabled={deleting}
              >
                {deleting ? "Đang xóa…" : "Xóa kỹ năng"}
              </button>
            </>
          }
        >
          <p>
            <strong>{dialog.skill.name}</strong> sẽ bị xóa. Kỹ năng đang có tài
            liệu, câu hỏi, cạnh tiên quyết, hồ sơ học tập hoặc lộ trình dùng tới
            sẽ không xóa được.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default AdminSkillsPage;
