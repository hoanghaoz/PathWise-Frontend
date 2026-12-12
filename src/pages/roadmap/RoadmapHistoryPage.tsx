import { Link } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { roadmapService } from "../../services/roadmapService";
import { cx } from "../../shared/cx";
import { toRoadmapMessage } from "../../shared/roadmapErrors";
import { ROUTES, roadmapHistoryPath } from "../../shared/routes";
import type { NormalizedApiError } from "../../types/commonTypes";
import type { RoadmapHistoryEntry } from "../../types/roadmapTypes";
import { basisText, formatDate } from "./roadmapFormat";

const loadMessage = (error: NormalizedApiError) =>
  toRoadmapMessage(error, "load");

function HistoryCard({ entry }: { entry: RoadmapHistoryEntry }) {
  const active = entry.status === "ACTIVE";
  const percent = Math.min(100, Math.max(0, Math.round(entry.percent)));
  const basis = basisText(entry.deadline, entry.hoursPerWeek);
  const titleId = `rm-history-${entry.publicId}`;

  return (
    <li>
      <article
        className={cx("card card-pad od-stack", active && "is-current")}
        aria-labelledby={titleId}
      >
        <div className="od-row-wrap">
          <h2 id={titleId} className="h3">
            Lộ trình ngày {formatDate(entry.generatedAt)}
          </h2>
          <span className={cx("chip", active ? "chip-info" : "chip-outline")}>
            {active && <Icon name="flag" />}
            {active ? "Đang học" : "Đã thay bằng bản mới"}
          </span>
        </div>

        <div
          className="progress"
          role="progressbar"
          aria-label={`Tiến độ lộ trình ngày ${formatDate(entry.generatedAt)}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={`${percent}%`}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
        <p className="small muted">
          Xong {percent}% · {entry.totalWeeks} tuần
        </p>
        {basis && <p className="small muted">{basis}</p>}

        <div>
          <Link
            to={active ? ROUTES.roadmap : roadmapHistoryPath(entry.publicId)}
            className="btn btn-secondary btn-sm"
          >
            {active ? "Tiếp tục học" : "Xem lại lộ trình"}
            <Icon name="arrowR" className="icon-sm" />
          </Link>
        </div>
      </article>
    </li>
  );
}

/** /roadmap/history: every roadmap the learner has had, newest first. */
const RoadmapHistoryPage = () => {
  usePageTitle("Lịch sử lộ trình");
  const load = useLoad(
    "roadmap-history",
    () => roadmapService.listHistory(),
    loadMessage,
  );

  return (
    <div className="page rm-page">
      <PageHead
        eyebrow="Lộ trình"
        title="Lịch sử lộ trình"
        lead="Mỗi lần tạo lại, lộ trình cũ được giữ lại để bạn xem. Lộ trình cũ chỉ để xem, không tick được nữa."
        actions={
          <Link to={ROUTES.roadmap} className="btn btn-secondary">
            <Icon name="arrowL" className="icon-sm" />
            Về lộ trình hiện tại
          </Link>
        }
      />

      {load.status === "loading" && !load.data && (
        <SkeletonRows rows={3} label="Đang tải lịch sử lộ trình" />
      )}

      {load.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <div className="alert-body">
            <span className="alert-title">Không tải được lịch sử lộ trình</span>
            <p>{load.error}</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={load.retry}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {load.status === "ready" && load.data && load.data.length === 0 && (
        <EmptyState
          icon="route"
          title="Bạn chưa có lộ trình nào"
          text="Tạo lộ trình đầu tiên, các bản sau này sẽ được lưu ở đây."
          actions={
            <Link to={ROUTES.roadmap} className="btn btn-primary">
              Tạo lộ trình
            </Link>
          }
        />
      )}

      {load.status === "ready" && load.data && load.data.length > 0 && (
        <ul className="list-reset od-stack">
          {load.data.map((entry) => (
            <HistoryCard key={entry.publicId} entry={entry} />
          ))}
        </ul>
      )}
    </div>
  );
};

export default RoadmapHistoryPage;
