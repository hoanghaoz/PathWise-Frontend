import type { ReactNode } from "react";

import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import type { LoadStatus } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { statisticsService } from "../../services/statisticsService";
import { cx } from "../../shared/cx";

const STUCK_LIMIT = 10;

const formatPercent = (value: number) =>
  `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;

interface SectionProps {
  id: string;
  title: string;
  hint?: string;
  status: LoadStatus;
  error: string;
  onRetry: () => void;
  children: ReactNode;
}

/** A block with its own loading and error state, so one failing request
 *  does not blank the whole page. */
const Section = ({
  id,
  title,
  hint,
  status,
  error,
  onRetry,
  children,
}: SectionProps) => (
  <section className="od-stack" aria-labelledby={id}>
    <div className="od-stack">
      <h2 id={id} className="h3">
        {title}
      </h2>
      {hint && <p className="muted small">{hint}</p>}
    </div>
    {status === "loading" && (
      <SkeletonRows rows={3} label={`Đang tải: ${title}`} />
    )}
    {status === "error" && (
      <div className="alert alert-danger" role="alert">
        <div className="alert-body">
          <span className="alert-title">Không tải được số liệu</span>
          <p>{error}</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRetry}
          >
            Thử lại
          </button>
        </div>
      </div>
    )}
    {status === "ready" && children}
  </section>
);

interface StatCardProps {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}

const StatCard = ({ label, value, note }: StatCardProps) => (
  <li className="card card-pad od-stack">
    <span className="small muted">{label}</span>
    <p className="figure-xl">
      <span className="num">{value}</span>
    </p>
    {note && <p className="small muted">{note}</p>}
  </li>
);

/**
 * Admin statistics (read only): totals, learning profiles per direction,
 * skills learners leave unfinished and how many still update progress after
 * two weeks. Every block loads on its own; definitions are in the backend's
 * docs/statistics-module.md.
 */
const AdminStatisticsPage = () => {
  usePageTitle("Thống kê");
  const overview = useLoad("overview", statisticsService.overview);
  const directions = useLoad("directions", statisticsService.directions);
  const stuck = useLoad("stuck", () =>
    statisticsService.stuckSkills(STUCK_LIMIT),
  );
  const retention = useLoad("retention", statisticsService.retention);

  const reloadAll = () => {
    overview.retry();
    directions.retry();
    stuck.retry();
    retention.retry();
  };

  const retained = retention.data;
  const retentionNote = !retained
    ? undefined
    : retained.retentionPercent === null
      ? `Chưa có ai dùng đủ ${retained.afterDays} ngày để đánh giá.`
      : `${retained.retainedUsers}/${retained.eligibleUsers} người đủ ${retained.afterDays} ngày. Chỉ tiêu: từ ${retained.targetPercent}%.`;

  return (
    <div className="page page-wide">
      <PageHead
        eyebrow="Quản trị"
        title="Thống kê"
        lead="Số liệu chỉ đọc về người dùng, lộ trình và tiến độ học."
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={reloadAll}
          >
            Tải lại số liệu
          </button>
        }
      />

      <Section
        id="stat-overview"
        title="Tổng quan"
        status={overview.status}
        error={overview.error}
        onRetry={overview.retry}
      >
        {overview.data && (
          <ul className="grid-3 list-reset">
            <StatCard label="Người dùng" value={overview.data.totalUsers} />
            <StatCard
              label="Lộ trình đã sinh"
              value={overview.data.totalRoadmaps}
              note="Tính cả bản đã lưu trữ khi người dùng tạo lại."
            />
            <StatCard
              label="Lộ trình đang hoạt động"
              value={overview.data.activeRoadmaps}
              note="Mỗi người chỉ có một lộ trình đang hoạt động."
            />
          </ul>
        )}
      </Section>

      <Section
        id="stat-retention"
        title="Còn cập nhật tiến độ sau 2 tuần"
        hint="Người có lộ trình đầu tiên từ 14 ngày trở lên và vẫn đánh dấu hoàn thành bài từ ngày thứ 14 trở đi."
        status={retention.status}
        error={retention.error}
        onRetry={retention.retry}
      >
        {retained && (
          <div className="card card-pad od-stack">
            <p className="figure-xl">
              <span className="num">
                {retained.retentionPercent === null
                  ? "—"
                  : formatPercent(retained.retentionPercent)}
              </span>
            </p>
            {retained.retentionPercent !== null && (
              <div
                className="progress"
                role="progressbar"
                aria-label="Tỉ lệ còn cập nhật tiến độ"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={retained.retentionPercent}
              >
                <span
                  style={{ width: `${retained.retentionPercent}%` }}
                  className={cx(
                    retained.retentionPercent >= retained.targetPercent &&
                      "progress-ok",
                  )}
                />
              </div>
            )}
            <p className="small muted">{retentionNote}</p>
          </div>
        )}
      </Section>

      <Section
        id="stat-directions"
        title="Hướng học phổ biến"
        hint="Số hồ sơ học theo từng hướng."
        status={directions.status}
        error={directions.error}
        onRetry={directions.retry}
      >
        {directions.data &&
          (directions.data.totalProfiles === 0 ? (
            <p className="muted card card-pad">Chưa có hồ sơ học nào.</p>
          ) : (
            <ul className="list-reset card card-pad od-stack">
              {directions.data.items.map((item) => (
                <li key={item.publicId} className="bar-row bar-row-wide">
                  <span>{item.name}</span>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label={`${item.name}: ${formatPercent(item.sharePercent)}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.sharePercent}
                  >
                    <span style={{ width: `${item.sharePercent}%` }} />
                  </div>
                  <span className="small muted">
                    {item.profileCount} hồ sơ ·{" "}
                    {formatPercent(item.sharePercent)}
                  </span>
                </li>
              ))}
            </ul>
          ))}
      </Section>

      <Section
        id="stat-stuck"
        title="Kỹ năng hay bị bỏ dở"
        hint="Người dùng bị tính là bỏ dở khi còn bài chưa xong dù tuần đã qua, trong lộ trình đang hoạt động. Tỉ lệ = số người bị trễ / số người được xếp học kỹ năng."
        status={stuck.status}
        error={stuck.error}
        onRetry={stuck.retry}
      >
        {stuck.data &&
          (stuck.data.items.length === 0 ? (
            <p className="muted card card-pad">Chưa có kỹ năng nào bị bỏ dở.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <caption className="sr-only">
                  Kỹ năng hay bị bỏ dở, tỉ lệ cao nhất trước
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Kỹ năng</th>
                    <th scope="col">Được xếp học</th>
                    <th scope="col">Bị trễ</th>
                    <th scope="col">Tỉ lệ bỏ dở</th>
                  </tr>
                </thead>
                <tbody>
                  {stuck.data.items.map((item) => (
                    <tr key={item.skillPublicId}>
                      <td>
                        <strong>{item.name}</strong>
                        <br />
                        <span className="mono tiny">{item.slug}</span>
                      </td>
                      <td className="num">{item.assignedUsers}</td>
                      <td className="num">{item.stuckUsers}</td>
                      <td>
                        <div className="bar-row-stat">
                          <div
                            className="progress"
                            role="progressbar"
                            aria-label={`${item.name}: ${formatPercent(item.stuckPercent)}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={item.stuckPercent}
                          >
                            <span style={{ width: `${item.stuckPercent}%` }} />
                          </div>
                          <span className="small num">
                            {formatPercent(item.stuckPercent)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
      </Section>
    </div>
  );
};

export default AdminStatisticsPage;
