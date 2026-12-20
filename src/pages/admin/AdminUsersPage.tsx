import { useState } from "react";
import type { FormEvent } from "react";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import PageHead from "../../components/PageHead";
import { useAuth } from "../../contexts/useAuth";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { adminUserService } from "../../services/adminUserService";
import { toAdminMessage } from "../../shared/adminErrors";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import type { AdminUser } from "../../types/adminUserTypes";
import { ROLE_LABELS } from "../../types/adminUserTypes";
import type { UserRole } from "../../types/authTypes";
import { formatDate } from "../roadmap/roadmapFormat";

const PAGE_SIZE = 20;

/** Admin table of accounts: search, filter by role, page, promote or demote. */
const AdminUsersPage = () => {
  usePageTitle("Người dùng");
  const { showToast } = useToast();
  const { user: me } = useAuth();

  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole | "">("");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<AdminUser | null>(null);
  const [saving, setSaving] = useState(false);
  // Bumped after every write so the table reloads.
  const [version, setVersion] = useState(0);

  const users = useLoad(
    `users|${search}|${role}|${page}|${version}`,
    () =>
      adminUserService.list({
        search: search.trim() || undefined,
        role: role || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    toAdminMessage,
  );

  const loading = users.status === "loading";
  const data = users.data;
  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = new FormData(event.currentTarget).get("search");
    setPage(1);
    setSearch(typeof field === "string" ? field : "");
  };

  const nextRole = (user: AdminUser): UserRole =>
    user.role === "ADMIN" ? "USER" : "ADMIN";

  const confirmChange = async (user: AdminUser) => {
    setSaving(true);
    try {
      await adminUserService.changeRole(user.publicId, nextRole(user));
      setTarget(null);
      showToast(
        `Đã đổi quyền của ${user.username} thành ${ROLE_LABELS[nextRole(user)].toLowerCase()}.`,
      );
    } catch (e) {
      showToast(toAdminMessage(handleApiError(e)), "warn");
      setTarget(null);
    } finally {
      setSaving(false);
      setVersion((v) => v + 1);
    }
  };

  return (
    <div className="page page-wide">
      <PageHead eyebrow="Quản trị" title="Người dùng" />

      <form className="toolbar" onSubmit={onSearch} role="search">
        <div className="field grow">
          <label htmlFor="us-search">Tìm theo email hoặc tên người dùng</label>
          <input
            id="us-search"
            name="search"
            className="input"
            defaultValue={search}
            placeholder="Ví dụ: an@example.com"
          />
        </div>
        <div className="field">
          <label htmlFor="us-role">Quyền</label>
          <select
            id="us-role"
            className="select"
            value={role}
            onChange={(e) => {
              setPage(1);
              setRole(e.target.value as UserRole | "");
            }}
          >
            <option value="">Tất cả</option>
            <option value="USER">{ROLE_LABELS.USER}</option>
            <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
          </select>
        </div>
        <button type="submit" className="btn btn-secondary">
          Tìm
        </button>
      </form>

      {users.error && (
        <div className="alert alert-danger" role="alert">
          <Icon name="alert" />
          <div className="alert-body">
            <div>{users.error}</div>
            <button type="button" className="link-btn" onClick={users.retry}>
              Thử lại
            </button>
          </div>
        </div>
      )}

      {loading && !data ? (
        <p className="od-row muted" role="status">
          <span className="spinner" aria-hidden="true" />
          Đang tải người dùng…
        </p>
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon="user"
          title="Không có người dùng phù hợp"
          text="Thử bỏ bộ lọc hoặc tìm bằng từ khóa khác."
        />
      ) : (
        data && (
          <>
            <div className="table-wrap" aria-busy={loading}>
              <table className="table">
                <caption className="sr-only">Danh sách người dùng</caption>
                <thead>
                  <tr>
                    <th scope="col">Người dùng</th>
                    <th scope="col">Quyền</th>
                    <th scope="col">Ngày tạo</th>
                    <th scope="col">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => {
                    const isMe = item.publicId === me?.publicId;
                    return (
                      <tr key={item.publicId}>
                        <td className="cell-title">
                          <strong>{item.username}</strong>
                          {isMe && (
                            <>
                              {" "}
                              <span className="chip chip-outline">
                                Tài khoản của bạn
                              </span>
                            </>
                          )}
                          <br />
                          <span className="mono tiny">{item.email}</span>
                        </td>
                        <td>
                          <span
                            className={cx(
                              "chip",
                              item.role === "ADMIN"
                                ? "chip-info"
                                : "chip-outline",
                            )}
                          >
                            {ROLE_LABELS[item.role]}
                          </span>
                        </td>
                        <td>{formatDate(item.createdAt)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setTarget(item)}
                            disabled={isMe}
                            title={
                              isMe
                                ? "Bạn không thể tự đổi quyền của mình."
                                : undefined
                            }
                          >
                            {item.role === "ADMIN" ? "Hạ quyền" : "Thăng quyền"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <nav className="od-cluster" aria-label="Phân trang">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
              >
                <Icon name="arrowL" className="icon-sm" />
                Trước
              </button>
              <span className="muted" aria-live="polite">
                Trang {data.page}/{totalPages} · {data.total} người dùng
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages}
              >
                Sau
                <Icon name="arrowR" className="icon-sm" />
              </button>
            </nav>
          </>
        )
      )}

      {target && (
        <Modal
          alert
          title={
            target.role === "ADMIN"
              ? "Hạ quyền quản trị viên này?"
              : "Thăng người dùng này lên quản trị viên?"
          }
          onClose={() => setTarget(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setTarget(null)}
                disabled={saving}
              >
                Hủy
              </button>
              <button
                type="button"
                className={cx(
                  "btn",
                  target.role === "ADMIN" ? "btn-danger-solid" : "btn-primary",
                )}
                onClick={() => void confirmChange(target)}
                disabled={saving}
              >
                {saving
                  ? "Đang lưu…"
                  : target.role === "ADMIN"
                    ? "Hạ quyền"
                    : "Thăng quyền"}
              </button>
            </>
          }
        >
          <div className="od-stack">
            <p>
              <strong>{target.username}</strong> ({target.email}) sẽ trở thành{" "}
              <strong>{ROLE_LABELS[nextRole(target)].toLowerCase()}</strong>.
            </p>
            <p className="muted">
              Người này sẽ bị đăng xuất khỏi mọi thiết bị và phải đăng nhập lại.
              Phiên đang mở vẫn giữ quyền cũ tối đa 15 phút (đến khi access
              token hết hạn).
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminUsersPage;
