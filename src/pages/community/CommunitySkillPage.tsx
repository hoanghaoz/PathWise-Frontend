import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { communityService } from "../../services/communityService";
import { toCommunityMessage } from "../../shared/communityErrors";
import { cx } from "../../shared/cx";
import { ROUTES, practicePath } from "../../shared/routes";
import {
  FILTER_LABELS,
  PAGE_SIZE,
  SORT_LABELS,
} from "../../types/communityTypes";
import type { QuestionFilter, QuestionSort } from "../../types/communityTypes";
import AskForm from "./AskForm";
import { percent } from "./communityFormat";
import QuestionRow from "./QuestionRow";

const FILTERS = Object.keys(FILTER_LABELS) as QuestionFilter[];
const SORTS = Object.keys(SORT_LABELS) as QuestionSort[];

const asSkillName = (state: unknown): string | null => {
  if (typeof state !== "object" || state === null) return null;
  const name = (state as { skillName?: unknown }).skillName;
  return typeof name === "string" && name ? name : null;
};

/** The helpers and the prerequisite questions beside the list. */
const SideColumn = ({ skillSlug }: { skillSlug: string }) => {
  const helpers = useLoad(`community-helpers|${skillSlug}`, () =>
    communityService.listHelpers(skillSlug),
  );
  const prerequisites = useLoad(`community-prereq|${skillSlug}`, () =>
    communityService.listPrerequisiteQuestions(skillSlug),
  );

  return (
    <aside className="cm-side" aria-label="Gợi ý">
      <section aria-labelledby="cm-helpers-h">
        <h2 id="cm-helpers-h" className="h3">
          Người có thể giúp
        </h2>
        {helpers.status === "loading" && (
          <SkeletonRows rows={2} label="Đang tải người giúp" />
        )}
        {helpers.status === "error" && (
          <p className="cm-note">{helpers.error}</p>
        )}
        {helpers.data?.length === 0 && (
          <p className="cm-note">Chưa có ai ở kỹ năng này.</p>
        )}
        {helpers.data && helpers.data.length > 0 && (
          <ul className="list-reset cm-list">
            {helpers.data.map((helper) => (
              <li key={helper.username} className="cm-side-row">
                <strong className="od-truncate">{helper.username}</strong>
                <span className="cm-note num">
                  Nắm {percent(helper.mastery)}
                  {helper.acceptedAnswers > 0 &&
                    ` · ${helper.acceptedAnswers} đáp án`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="cm-prereq-h">
        <h2 id="cm-prereq-h" className="h3">
          Câu hỏi ở kỹ năng nền tảng
        </h2>
        {prerequisites.status === "loading" && (
          <SkeletonRows rows={2} label="Đang tải câu hỏi nền tảng" />
        )}
        {prerequisites.status === "error" && (
          <p className="cm-note">{prerequisites.error}</p>
        )}
        {prerequisites.data?.length === 0 && (
          <p className="cm-note">Chưa có câu hỏi nào đã được giải đáp.</p>
        )}
        {prerequisites.data && prerequisites.data.length > 0 && (
          <ul className="list-reset cm-list">
            {prerequisites.data.map((question) => (
              <QuestionRow key={question.id} question={question} showSkill />
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
};

/** /community/skills/:skillSlug: questions of one skill. */
const CommunitySkillPage = () => {
  const { skillSlug = "" } = useParams();
  const { state } = useLocation();
  const [filter, setFilter] = useState<QuestionFilter>("all");
  const [sort, setSort] = useState<QuestionSort>("new");
  const [page, setPage] = useState(1);
  const [asking, setAsking] = useState(false);

  const list = useLoad(
    `community-list|${skillSlug}|${filter}|${sort}|${page}`,
    () =>
      communityService.listQuestions(skillSlug, {
        filter,
        sort,
        page,
        pageSize: PAGE_SIZE,
      }),
    toCommunityMessage,
  );
  const data = list.data;
  const skill = useLoad(`community-skill|${skillSlug}`, () =>
    communityService.getSkill(skillSlug),
  );
  const skillName = skill.data?.name ?? asSkillName(state) ?? skillSlug;
  usePageTitle("Hỏi đáp");

  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;
  const loading = list.status === "loading";

  const pickFilter = (next: QuestionFilter) => {
    setFilter(next);
    setPage(1);
  };

  return (
    <div className="page page-wide cm-page">
      <PageHead
        title="Hỏi đáp"
        lead={`Kỹ năng: ${skillName}`}
        actions={
          <>
            <Link to={practicePath(skillSlug)} className="btn btn-secondary">
              Luyện tập
            </Link>
            <Link to={ROUTES.roadmap} className="btn btn-secondary">
              Về lộ trình
            </Link>
          </>
        }
      />

      <div className="cm-layout">
        <div className="cm-main">
          {asking ? (
            <AskForm skillSlug={skillSlug} onCancel={() => setAsking(false)} />
          ) : (
            <div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setAsking(true)}
              >
                <Icon name="plus" className="icon-sm" />
                Đặt câu hỏi
              </button>
            </div>
          )}

          <div className="cm-toolbar">
            <div className="pr-tabs" role="group" aria-label="Lọc câu hỏi">
              {FILTERS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={cx("pr-tab", filter === key && "is-on")}
                  aria-pressed={filter === key}
                  onClick={() => pickFilter(key)}
                >
                  {FILTER_LABELS[key]}
                </button>
              ))}
            </div>
            <div className="od-row">
              <label htmlFor="cm-sort" className="cm-note">
                Sắp xếp
              </label>
              <select
                id="cm-sort"
                className="select select-inline"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as QuestionSort);
                  setPage(1);
                }}
              >
                {SORTS.map((key) => (
                  <option key={key} value={key}>
                    {SORT_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading && !data && (
            <SkeletonRows rows={4} label="Đang tải câu hỏi" />
          )}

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

          {data && data.items.length === 0 && (
            <EmptyState
              icon="info"
              title="Chưa có câu hỏi nào"
              text="Hãy là người đầu tiên đặt câu hỏi cho kỹ năng này."
            />
          )}

          {data && data.items.length > 0 && (
            <>
              <ul
                className="list-reset cm-list"
                aria-busy={loading}
                aria-label="Danh sách câu hỏi"
              >
                {data.items.map((question) => (
                  <QuestionRow key={question.id} question={question} />
                ))}
              </ul>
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
          )}
        </div>

        <SideColumn skillSlug={skillSlug} />
      </div>
    </div>
  );
};

export default CommunitySkillPage;
