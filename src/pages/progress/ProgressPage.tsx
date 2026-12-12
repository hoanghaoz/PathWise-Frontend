import { Link } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import Icon from "../../components/Icon";
import HeadHills from "../../components/layout/HeadHills";
import { SkeletonRows } from "../../components/Skeleton";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { roadmapService } from "../../services/roadmapService";
import { cx } from "../../shared/cx";
import { toRoadmapMessage } from "../../shared/roadmapErrors";
import { ROUTES } from "../../shared/routes";
import type { NormalizedApiError } from "../../types/commonTypes";
import type { Roadmap, RoadmapProgress } from "../../types/roadmapTypes";
import { formatDay, formatMinutes, weekDates } from "../roadmap/roadmapFormat";
import { nextTodo, scheduleOf, skillsOf, toneOf } from "./progressStats";
import type { TodoItem } from "./progressStats";

interface ScreenData {
  roadmap: Roadmap | null;
  progress: RoadmapProgress | null;
}

const loadScreen = async (): Promise<ScreenData> => {
  const [roadmap, progress] = await Promise.all([
    roadmapService.getActive(),
    roadmapService.getProgress(),
  ]);
  return { roadmap, progress };
};

const loadMessage = (error: NormalizedApiError) =>
  toRoadmapMessage(error, "load");

const TONE_LABEL = {
  done: "Đã xong",
  now: "Tuần này",
  late: "Đang chậm",
  upcoming: "Sắp tới",
} as const;

const headline = (p: RoadmapProgress) => {
  const percent = Math.round(p.totalPercent);
  if (p.status === "BEHIND")
    return `Bạn đã xong ${percent}% lộ trình và đang chậm ${p.weeksBehind} tuần so với kế hoạch.`;
  return `Bạn đã xong ${percent}% lộ trình và đang đúng tiến độ.`;
};

const TodoRow = ({ todo }: { todo: TodoItem }) => (
  <li className="pg-todo">
    <span className="pg-todo-main">
      <span className="pg-todo-name">{todo.item.skill.name}</span>
      <span className="pg-todo-meta">
        {formatMinutes(todo.item.plannedMinutes)}
        {todo.item.partCount > 1 &&
          ` · phần ${todo.item.partIndex}/${todo.item.partCount}`}
      </span>
    </span>
    <span className={cx("pg-todo-week", todo.weeksLate > 0 && "is-late")}>
      Tuần {todo.week.weekNumber}
      {todo.weeksLate > 0 ? ` · trễ ${todo.weeksLate} tuần` : ""}
    </span>
  </li>
);

const ProgressBody = ({
  roadmap,
  progress,
}: {
  roadmap: Roadmap;
  progress: RoadmapProgress;
}) => {
  const percent = Math.round(progress.totalPercent);
  const schedule = scheduleOf(roadmap, progress);
  const skills = skillsOf(roadmap);
  const finished = skills.filter((s) => s.done === s.total);
  const started = skills.filter((s) => s.done > 0 && s.done < s.total);
  const { late, upcoming } = nextTodo(roadmap, progress.currentWeek, 6);
  const byWeek = new Map(progress.weeks.map((w) => [w.weekNumber, w]));
  const behind = progress.status === "BEHIND";
  const past = progress.currentWeek > progress.totalWeeks;

  return (
    <>
      <section className="pg-top" aria-labelledby="pg-total-h">
        <h2 id="pg-total-h" className="sr-only">
          Tiến độ cả lộ trình
        </h2>
        <div className="rp-progress">
          <p className="rp-figure">
            <span className="num">{percent}</span>
            <span className="rp-figure-unit">%</span>
          </p>
          <div className="rp-progress-main">
            <p className="rp-progress-head">
              <span>
                Đã học {formatMinutes(progress.doneMinutes)} trên{" "}
                {formatMinutes(progress.totalMinutes)}
              </span>
              <span
                className={cx(
                  "chip",
                  behind ? "chip-partial" : "chip-mastered",
                )}
              >
                <Icon name={behind ? "alert" : "check"} />
                {behind ? `Chậm ${progress.weeksBehind} tuần` : "Đúng tiến độ"}
              </span>
            </p>
            <div
              className="rp-bar"
              role="progressbar"
              aria-label="Tiến độ cả lộ trình"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={`${percent}%`}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
          </div>
        </div>

        <dl className="pg-stats">
          <div>
            <dt>Kỹ năng đã xong</dt>
            <dd>
              <span className="num">{progress.skillsCompleted}</span>
              <small>/{progress.skillsTotal}</small>
            </dd>
          </div>
          <div>
            <dt>Tuần hiện tại</dt>
            <dd>
              <span className="num">
                {past ? progress.totalWeeks : progress.currentWeek}
              </span>
              <small>/{progress.totalWeeks}</small>
            </dd>
          </div>
          {schedule && (
            <div>
              <dt>Dự kiến xong</dt>
              <dd className="pg-date">{formatDay(schedule.estimatedEnd)}</dd>
            </div>
          )}
          {schedule?.daysToDeadline != null && (
            <div>
              <dt>Hạn {formatDay(roadmap.deadline ?? "")}</dt>
              <dd>
                <span className="num">{Math.abs(schedule.daysToDeadline)}</span>
                <small>
                  {schedule.daysToDeadline >= 0 ? " ngày nữa" : " ngày trước"}
                </small>
              </dd>
              {schedule.marginDays != null && (
                <dd
                  className={cx(
                    "pg-note",
                    schedule.marginDays < 0 && "is-late",
                  )}
                >
                  {schedule.marginDays >= 0
                    ? `Sớm ${schedule.marginDays} ngày`
                    : `Trễ ${-schedule.marginDays} ngày`}
                </dd>
              )}
            </div>
          )}
        </dl>
      </section>

      <section className="pg-weeks" aria-labelledby="pg-weeks-h">
        <div className="pg-sec-head">
          <h2 id="pg-weeks-h" className="h3">
            Từng tuần
          </h2>
          <ul className="pg-legend list-reset" aria-label="Chú giải">
            {(["done", "now", "late", "upcoming"] as const).map((tone) => (
              <li key={tone}>
                <i className={cx("pg-key", `is-${tone}`)} aria-hidden="true" />
                {TONE_LABEL[tone]}
              </li>
            ))}
          </ul>
        </div>
        <ol className="pg-chart list-reset">
          {roadmap.weeks.map((week) => {
            const w = byWeek.get(week.weekNumber);
            const pct = w ? Math.round(w.percent) : 0;
            const tone = toneOf(week, pct, progress.currentWeek);
            return (
              <li
                key={week.publicId}
                className={cx("pg-col", `is-${tone}`)}
                aria-label={`Tuần ${week.weekNumber}, ${weekDates(week)}: ${pct}%, ${formatMinutes(w?.doneMinutes ?? 0)} trên ${formatMinutes(w?.totalMinutes ?? week.totalMinutes)}. ${TONE_LABEL[tone]}`}
              >
                <span className="pg-pct num" aria-hidden="true">
                  {pct}%
                </span>
                <span className="pg-track" aria-hidden="true">
                  <span style={{ height: `${pct}%` }} />
                </span>
                <span className="pg-wk" aria-hidden="true">
                  T{week.weekNumber}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="pg-lists">
        <section aria-labelledby="pg-next-h">
          <h2 id="pg-next-h" className="h3">
            {late.length > 0 ? "Cần học tiếp" : "Sắp tới"}
          </h2>
          {(late.length > 0 ? late : upcoming).length === 0 ? (
            <p className="muted">Bạn đã tick xong mọi mục của lộ trình.</p>
          ) : (
            <ul className="pg-todos list-reset">
              {(late.length > 0 ? late : upcoming).map((todo) => (
                <TodoRow key={todo.item.publicId} todo={todo} />
              ))}
            </ul>
          )}
          <Link to={ROUTES.roadmap} className="btn btn-secondary pg-open">
            Mở lộ trình <Icon name="arrowR" />
          </Link>
        </section>

        <section aria-labelledby="pg-skills-h">
          <h2 id="pg-skills-h" className="h3">
            Kỹ năng
          </h2>
          {finished.length + started.length === 0 ? (
            <p className="muted">Chưa có kỹ năng nào được tick.</p>
          ) : (
            <ul className="pg-todos list-reset">
              {started.map((s) => (
                <li key={s.publicId} className="pg-todo">
                  <span className="pg-todo-main">
                    <span className="pg-todo-name">{s.name}</span>
                    <span className="pg-todo-meta">
                      Đã xong {s.done}/{s.total} phần
                    </span>
                  </span>
                  <span className="pg-skill-state is-part">Đang học</span>
                </li>
              ))}
              {finished.map((s) => (
                <li key={s.publicId} className="pg-todo">
                  <span className="pg-todo-main">
                    <span className="pg-todo-name">{s.name}</span>
                    <span className="pg-todo-meta">
                      {formatMinutes(s.minutes)}
                    </span>
                  </span>
                  <span className="pg-skill-state is-done">
                    <Icon name="check" /> Xong
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
};

/** /progress: how far the learner is through the active roadmap. */
const ProgressPage = () => {
  usePageTitle("Tiến độ học");
  const load = useLoad("progress-screen", loadScreen, loadMessage);
  const data = load.data;
  const ready = data?.roadmap && data.progress;

  return (
    <div className="page page-wide rp-page pg-page">
      <header className="rd-head">
        <HeadHills />
        <span className="rd-head-icon" aria-hidden="true">
          <Icon name="chart" />
        </span>
        <div className="rd-head-text">
          <h1 id="page-title" tabIndex={-1}>
            Tiến độ học
          </h1>
          <p className="lead">
            {ready && data.progress ? headline(data.progress) : null}
          </p>
        </div>
        <Link to={ROUTES.roadmap} className="btn btn-secondary">
          Mở lộ trình
        </Link>
      </header>

      {load.status === "loading" && (
        <SkeletonRows rows={4} label="Đang tải tiến độ" />
      )}

      {load.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <div className="alert-body">
            <span className="alert-title">Không tải được tiến độ</span>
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

      {load.status === "ready" && data && !ready && (
        <EmptyState
          icon="route"
          title="Chưa có tiến độ để xem"
          text="Tiến độ được tính từ lộ trình đang học. Tạo lộ trình rồi tick từng mục khi bạn học xong."
          actions={
            <Link to={ROUTES.roadmap} className="btn btn-primary">
              Đến lộ trình
            </Link>
          }
        />
      )}

      {load.status === "ready" && ready && data.roadmap && data.progress && (
        <ProgressBody roadmap={data.roadmap} progress={data.progress} />
      )}
    </div>
  );
};

export default ProgressPage;
