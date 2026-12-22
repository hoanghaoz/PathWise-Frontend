import { Fragment, useState } from "react";
import type { FormEvent } from "react";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import Modal from "../../components/Modal";
import PageHead from "../../components/PageHead";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { communityService } from "../../services/communityService";
import { toCommunityMessage } from "../../shared/communityErrors";
import { cx } from "../../shared/cx";
import { handleApiError } from "../../shared/handleApiError";
import type { AdminQuestion, ContentStatus } from "../../types/communityTypes";
import { PAGE_SIZE, STATUS_LABELS } from "../../types/communityTypes";
import { formatDate } from "../roadmap/roadmapFormat";
import AdminCommunityAnswers from "./AdminCommunityAnswers";
import StatusButtons from "./StatusButtons";

const STATUSES = Object.keys(STATUS_LABELS) as ContentStatus[];

type Target =
  | { kind: "question"; id: string; title: string }
  | { kind: "answer"; id: string; title: string };

/** Admin moderation of the community Q&A: questions, their answers, statuses. */
const AdminCommunityPage = () => {
  usePageTitle("Hỏi đáp");
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ContentStatus | "">("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState("");
  const [confirm, setConfirm] = useState<Target | null>(null);
  const [busy, setBusy] = useState(false);
  // Bumped after every write so the table and the open answers reload.
  const [version, setVersion] = useState(0);

  const questions = useLoad(
    `community-admin|${search}|${status}|${page}|${version}`,
    () =>
      communityService.adminListQuestions({
        q: search.trim() || undefined,
        status: status || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    toCommunityMessage,
  );
  const loading = questions.status === "loading";
  const data = questions.data;
  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = new FormData(event.currentTarget).get("search");
    setPage(1);
    setSearch(typeof field === "string" ? field : "");
  };

  const change = async (target: Target, next: ContentStatus) => {
    setBusy(true);
    try {
      if (target.kind === "question") {
        await communityService.adminSetQuestionStatus(target.id, next);
      } else {
        await communityService.adminSetAnswerStatus(target.id, next);
      }
      showToast(`Đã đổi trạng thái thành “${STATUS_LABELS[next]}”.`);
    } catch (e) {
      showToast(toCommunityMessage(handleApiError(e)), "warn");
    } finally {
      setBusy(false);
      setConfirm(null);
      setVersion((v) => v + 1);
    }
  };

  /** Deleting asks first; hiding and restoring are one click. */
  const request = (target: Target, next: ContentStatus) => {
    if (next === "DELETED") setConfirm(target);
    else void change(target, next);
  };

  const row = (item: AdminQuestion) => {
    const open = openId === item.id;
    const target: Target = {
      kind: "question",
      id: item.id,
      title: item.title,
    };
    return (
      <Fragment key={item.id}>
        <tr>
          <td className="cell-title">
            <strong>{item.title}</strong>
            <br />
            <span className="muted">
              {item.author.username} · {formatDate(item.createdAt)}
            </span>
          </td>
          <td>{item.skill.name}</td>
          <td className="num">{item.answerCount}</td>
          <td>
            <span
              className={cx(
                "chip",
                item.status === "VISIBLE" ? "chip-mastered" : "chip-outline",
              )}
            >
              {STATUS_LABELS[item.status]}
            </span>
          </td>
          <td>
            <div className="od-cluster">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                aria-expanded={open}
                onClick={() => setOpenId(open ? "" : item.id)}
              >
                {open ? "Thu gọn" : "Xem trả lời"}
              </button>
              <StatusButtons
                status={item.status}
                busy={busy}
                onStatus={(next) => request(target, next)}
              />
            </div>
          </td>
        </tr>
        {open && (
          <tr>
            <td colSpan={5} className="cm-admin-cell">
              <div className="cm-admin-detail">
                <p className="cm-plain">{item.body}</p>
                <AdminCommunityAnswers
                  questionId={item.id}
                  version={version}
                  busy={busy}
                  onStatus={(answerId, next) =>
                    request(
                      { kind: "answer", id: answerId, title: item.title },
                      next,
                    )
                  }
                />
              </div>
            </td>
          </tr>
        )}
      </Fragment>
    );
  };

  return (
    <div className="page page-wide">
      <PageHead
        eyebrow="Quản trị"
        title="Hỏi đáp"
        lead="Ẩn hoặc xóa câu hỏi và câu trả lời không phù hợp."
      />

      <form className="toolbar" onSubmit={onSearch} role="search">
        <div className="field grow">
          <label htmlFor="cma-search">Tìm theo tiêu đề hoặc nội dung</label>
          <input
            id="cma-search"
            name="search"
            className="input"
            defaultValue={search}
          />
        </div>
        <div className="field">
          <label htmlFor="cma-status">Trạng thái</label>
          <select
            id="cma-status"
            className="select"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as ContentStatus | "");
            }}
          >
            <option value="">Tất cả</option>
            {STATUSES.map((key) => (
              <option key={key} value={key}>
                {STATUS_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-secondary">
          Tìm
        </button>
      </form>

      {questions.error && (
        <div className="alert alert-danger" role="alert">
          <Icon name="alert" />
          <div className="alert-body">
            <div>{questions.error}</div>
            <button
              type="button"
              className="link-btn"
              onClick={questions.retry}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {loading && !data ? (
        <p className="od-row muted" role="status">
          <span className="spinner" aria-hidden="true" />
          Đang tải câu hỏi…
        </p>
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon="info"
          title="Không có câu hỏi phù hợp"
          text="Thử bỏ bộ lọc hoặc tìm bằng từ khóa khác."
        />
      ) : (
        data && (
          <>
            <div className="table-wrap" aria-busy={loading}>
              <table className="table">
                <caption className="sr-only">Danh sách câu hỏi</caption>
                <thead>
                  <tr>
                    <th scope="col">Câu hỏi</th>
                    <th scope="col">Kỹ năng</th>
                    <th scope="col">Trả lời</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>{data.items.map(row)}</tbody>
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
                Trang {data.page}/{totalPages} · {data.total} câu hỏi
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

      {confirm && (
        <Modal
          alert
          title={
            confirm.kind === "question"
              ? "Xóa câu hỏi này?"
              : "Xóa câu trả lời này?"
          }
          onClose={() => setConfirm(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirm(null)}
                disabled={busy}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger-solid"
                onClick={() => void change(confirm, "DELETED")}
                disabled={busy}
              >
                {busy ? "Đang xóa…" : "Xóa"}
              </button>
            </>
          }
        >
          <p>
            {confirm.kind === "answer" && "Câu trả lời của câu hỏi "}
            <strong>{confirm.title}</strong> sẽ không còn hiện với mọi người.
            Bạn có thể bật lại bằng “Hiện lại”.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default AdminCommunityPage;
