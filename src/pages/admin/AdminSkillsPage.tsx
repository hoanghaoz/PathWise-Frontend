import { useMemo, useState } from "react";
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
import type { AdminSkill, AdminSkillListQuery } from "../../types/catalogTypes";
import SkillFormModal from "./SkillFormModal";

const PAGE_SIZE = 20;
// The backend lists 20 at a time and cannot sort, so every match is loaded
// (100 per request) and sorted and paged here: a sort then covers all pages.
const FETCH_SIZE = 100;
const MAX_FETCHES = 20;

type SortKey = "name" | "direction" | "difficulty" | "hours";
interface Sort {
  key: SortKey;
  dir: "asc" | "desc";
}

const loadAllSkills = async (
  query: Pick<AdminSkillListQuery, "search" | "directionPublicId">,
): Promise<AdminSkill[]> => {
  const all: AdminSkill[] = [];
  for (let page = 1; page <= MAX_FETCHES; page += 1) {
    const result = await catalogService.listSkills({
      ...query,
      page,
      pageSize: FETCH_SIZE,
    });
    all.push(...result.items);
    if (all.length >= result.total || result.items.length === 0) break;
  }
  return all;
};

const byText = (a: string, b: string) => a.localeCompare(b, "vi");
const directionText = (skill: AdminSkill) =>
  skill.directions
    .map((d) => d.name)
    .sort(byText)
    .join(", ");

const COMPARE: Record<SortKey, (a: AdminSkill, b: AdminSkill) => number> = {
  name: (a, b) => byText(a.name, b.name),
  direction: (a, b) => byText(directionText(a), directionText(b)),
  difficulty: (a, b) => a.difficulty - b.difficulty,
  hours: (a, b) => a.estimatedHours - b.estimatedHours,
};

/** Column header that sorts on click: first ascending, then back and forth. */
const SortHead = ({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  sort: Sort | null;
  onSort: (key: SortKey) => void;
}) => {
  const active = sort?.key === sortKey ? sort.dir : null;
  return (
    <th
      scope="col"
      aria-sort={
        active === "asc"
          ? "ascending"
          : active === "desc"
            ? "descending"
            : "none"
      }
    >
      <button
        type="button"
        className={active ? "th-sort is-on" : "th-sort"}
        onClick={() => onSort(sortKey)}
      >
        {label}
        <Icon
          name={
            active === "asc"
              ? "sortUp"
              : active === "desc"
                ? "sortDown"
                : "sortBoth"
          }
          className="icon-sm"
        />
      </button>
    </th>
  );
};

type Dialog =
  { kind: "form"; skill?: AdminSkill } | { kind: "delete"; skill: AdminSkill };

/** Admin table of skills: filter by direction or text, page, add, edit, delete. */
const AdminSkillsPage = () => {
  usePageTitle("Kỹ năng");
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [directionId, setDirectionId] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<Sort | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Bumped after every write so the table reloads.
  const [version, setVersion] = useState(0);

  const directions = useLoad(`directions|${version}`, () =>
    catalogService.listDirections(),
  );
  const skills = useLoad(`skills|${search}|${directionId}|${version}`, () =>
    loadAllSkills({
      search: search.trim() || undefined,
      directionPublicId: directionId || undefined,
    }),
  );

  const loading = skills.status === "loading";
  const sorted = useMemo(() => {
    const list = skills.data ?? [];
    if (!sort) return list;
    const sign = sort.dir === "asc" ? 1 : -1;
    // Ties fall back to the name, so equal rows keep a steady order.
    return [...list].sort(
      (a, b) => sign * COMPARE[sort.key](a, b) || byText(a.name, b.name),
    );
  }, [skills.data, sort]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const data = skills.data ? { items: rows, total: sorted.length } : undefined;

  const onSort = (key: SortKey) => {
    setPage(1);
    setSort((prev) =>
      prev?.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );
  };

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
                    <SortHead
                      label="Kỹ năng"
                      sortKey="name"
                      sort={sort}
                      onSort={onSort}
                    />
                    <SortHead
                      label="Hướng học"
                      sortKey="direction"
                      sort={sort}
                      onSort={onSort}
                    />
                    <SortHead
                      label="Độ khó"
                      sortKey="difficulty"
                      sort={sort}
                      onSort={onSort}
                    />
                    <SortHead
                      label="Giờ"
                      sortKey="hours"
                      sort={sort}
                      onSort={onSort}
                    />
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
                onClick={() => setPage(current - 1)}
                disabled={current <= 1}
              >
                <Icon name="arrowL" className="icon-sm" />
                Trước
              </button>
              <span className="muted" aria-live="polite">
                Trang {current}/{totalPages} · {data.total} kỹ năng
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPage(current + 1)}
                disabled={current >= totalPages}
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
