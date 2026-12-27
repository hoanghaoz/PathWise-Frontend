import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { communityService } from "../../services/communityService";
import { toCommunityMessage } from "../../shared/communityErrors";
import { cx } from "../../shared/cx";
import { PAGE_SIZE } from "../../types/communityTypes";
import type { InboxSort } from "../../types/communityTypes";
import QuestionRow from "./QuestionRow";

const TABS = {
  mine: "Câu hỏi của tôi",
  "to-answer": "Chờ bạn trả lời",
} as const;

type Tab = keyof typeof TABS;

const EMPTY: Record<Tab, { title: string; text: string }> = {
  mine: {
    title: "Bạn chưa đặt câu hỏi nào",
    text: "Mở một kỹ năng trong lộ trình rồi bấm Hỏi đáp.",
  },
  "to-answer": {
    title: "Chưa có câu hỏi nào chờ bạn",
    text: "Câu hỏi ở những kỹ năng bạn nắm 100% sẽ hiện ở đây.",
  },
};

const SORT_OPTIONS: Record<InboxSort, string> = {
  new: "Mới nhất",
  skill: "Theo kỹ năng",
};

/** One of the two lists with its search, skill filter, sort and paging. */
const QuestionList = ({ tab }: { tab: Tab }) => {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [skill, setSkill] = useState("");
  const [sort, setSort] = useState<InboxSort>("new");
  const [page, setPage] = useState(1);

  // Search once the typing pauses.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(text.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [text]);

  const skills = useLoad(`community-inbox-skills|${tab}`, () =>
    communityService.listInboxSkills(tab),
  );
  const list = useLoad(
    `community-home|${tab}|${search}|${skill}|${sort}|${page}`,
    () =>
      communityService.listInbox(tab, {
        q: search || undefined,
        skill: skill || undefined,
        sort,
        page,
        pageSize: PAGE_SIZE,
      }),
    toCommunityMessage,
  );
  const data = list.data;
  const filtered = Boolean(search || skill);
  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;

  return (
    <>
      <div className="cm-filters">
        <input
          type="search"
          className="input"
          aria-label="Tìm câu hỏi"
          placeholder="Tìm theo tiêu đề hoặc nội dung"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select
          className="select"
          aria-label="Lọc theo kỹ năng"
          value={skill}
          onChange={(e) => {
            setSkill(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả kỹ năng</option>
          {skills.data?.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          className="select"
          aria-label="Sắp xếp"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as InboxSort);
            setPage(1);
          }}
        >
          {(Object.keys(SORT_OPTIONS) as InboxSort[]).map((key) => (
            <option key={key} value={key}>
              {SORT_OPTIONS[key]}
            </option>
          ))}
        </select>
      </div>

      {list.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <Icon name="alert" />
          <div className="alert-body">
            <div>{list.error}</div>
            <button type="button" className="link-btn" onClick={list.retry}>
              Thử lại
            </button>
          </div>
        </div>
      )}
      {!data && list.status === "loading" && (
        <SkeletonRows rows={4} label="Đang tải câu hỏi" />
      )}
      {data?.total === 0 && (
        <EmptyState
          icon="info"
          {...(filtered
            ? {
                title: "Không tìm thấy câu hỏi",
                text: "Thử từ khóa khác hoặc chọn tất cả kỹ năng.",
              }
            : EMPTY[tab])}
        />
      )}
      {data && data.total > 0 && (
        <ul
          className="list-reset cm-list"
          aria-label={TABS[tab]}
          aria-busy={list.status === "loading"}
        >
          {data.items.map((question) => (
            <QuestionRow key={question.id} question={question} showSkill />
          ))}
        </ul>
      )}
      {data && totalPages > 1 && (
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
      )}
    </>
  );
};

/** /community: my questions, and the ones I am able to answer. */
const CommunityHomePage = () => {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "to-answer" ? "to-answer" : "mine";
  usePageTitle("Hỏi đáp");

  return (
    <div className="page page-wide cm-page">
      <PageHead title="Hỏi đáp" />
      <div className="cm-main">
        <div className="pr-tabs" role="group" aria-label="Loại câu hỏi">
          {(Object.keys(TABS) as Tab[]).map((key) => (
            <button
              key={key}
              type="button"
              className={cx("pr-tab", tab === key && "is-on")}
              aria-pressed={tab === key}
              onClick={() => setParams({ tab: key }, { replace: true })}
            >
              {TABS[key]}
            </button>
          ))}
        </div>
        <QuestionList key={tab} tab={tab} />
      </div>
    </div>
  );
};

export default CommunityHomePage;
