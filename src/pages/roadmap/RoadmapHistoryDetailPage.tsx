import { Link, Navigate, useParams } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { roadmapService } from "../../services/roadmapService";
import { toRoadmapMessage } from "../../shared/roadmapErrors";
import { ROUTES } from "../../shared/routes";
import type { NormalizedApiError } from "../../types/commonTypes";
import type { Roadmap } from "../../types/roadmapTypes";
import { RoadmapTimeline } from "./RoadmapTimeline";
import { basisText, formatDate, formatMinutes } from "./roadmapFormat";

const loadMessage = (error: NormalizedApiError) =>
  toRoadmapMessage(error, "load");

const NO_PENDING: ReadonlySet<string> = new Set();
const noop = () => {};

/** Minutes done over minutes planned, from the items themselves. */
const totals = (roadmap: Roadmap) => {
  let done = 0;
  let total = 0;
  for (const week of roadmap.weeks) {
    for (const item of week.items) {
      total += item.plannedMinutes;
      if (item.status === "DONE") done += item.plannedMinutes;
    }
  }
  return {
    done,
    total,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
};

/** /roadmap/history/:publicId: a past roadmap, read-only. */
const RoadmapHistoryDetailPage = () => {
  usePageTitle("Lộ trình cũ");
  const { publicId = "" } = useParams();
  const load = useLoad(
    `roadmap-history|${publicId}`,
    () => roadmapService.getById(publicId),
    loadMessage,
  );
  const roadmap = load.data;

  // The current roadmap is followed (and ticked) on its own screen.
  if (roadmap?.status === "ACTIVE") {
    return <Navigate to={ROUTES.roadmap} replace />;
  }

  const stats = roadmap ? totals(roadmap) : null;
  const basis = roadmap && basisText(roadmap.deadline, roadmap.hoursPerWeek);

  return (
    <div className="page page-wide rm-page rp-page">
      <PageHead
        eyebrow="Lịch sử lộ trình"
        title={
          roadmap
            ? `Lộ trình ngày ${formatDate(roadmap.generatedAt)}`
            : "Lộ trình cũ"
        }
        lead="Đây là bản đã được thay bằng lộ trình mới. Bạn chỉ xem được, không tick được."
        actions={
          <Link to={ROUTES.roadmapHistory} className="btn btn-secondary">
            Về lịch sử
          </Link>
        }
      />

      {load.status === "loading" && !roadmap && (
        <SkeletonRows rows={4} label="Đang tải lộ trình" />
      )}

      {load.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <div className="alert-body">
            <span className="alert-title">Không tải được lộ trình</span>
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

      {load.status === "ready" && roadmap === null && (
        <EmptyState
          icon="route"
          title="Không tìm thấy lộ trình này"
          text="Lộ trình không tồn tại hoặc không phải của bạn."
          actions={
            <Link to={ROUTES.roadmapHistory} className="btn btn-primary">
              Về lịch sử lộ trình
            </Link>
          }
        />
      )}

      {load.status === "ready" && roadmap && stats && (
        <>
          <section className="rp-strip" aria-labelledby="rm-summary-title">
            <h2 id="rm-summary-title" className="sr-only">
              Tổng quan lộ trình
            </h2>
            <div className="rp-progress">
              <p className="rp-figure">
                <span className="num">{stats.percent}</span>
                <span className="rp-figure-unit">%</span>
              </p>
              <div className="rp-progress-main">
                <p className="rp-progress-head">
                  <span>
                    Đã học {formatMinutes(stats.done)} trên{" "}
                    {formatMinutes(stats.total)}
                  </span>
                </p>
                <div
                  className="rp-bar"
                  role="progressbar"
                  aria-label="Tiến độ lộ trình"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={stats.percent}
                  aria-valuetext={`${stats.percent}%`}
                >
                  <span style={{ width: `${stats.percent}%` }} />
                </div>
                <ul className="rp-facts list-reset">
                  <li>{roadmap.weeks.length} tuần</li>
                  <li>Tạo ngày {formatDate(roadmap.generatedAt)}</li>
                </ul>
                {basis && <p className="rp-basis">{basis}</p>}
              </div>
            </div>
          </section>
          {roadmap.explanation && <p className="lead">{roadmap.explanation}</p>}
          <RoadmapTimeline
            key={roadmap.publicId}
            roadmap={roadmap}
            progress={null}
            pending={NO_PENDING}
            locked={false}
            readOnly
            onToggleItem={noop}
          />
        </>
      )}
    </div>
  );
};

export default RoadmapHistoryDetailPage;
