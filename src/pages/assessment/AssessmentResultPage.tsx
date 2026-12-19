import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import ExplorerGraph from "../../components/graph/ExplorerGraph";
import Icon from "../../components/Icon";
import HeadHills from "../../components/layout/HeadHills";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import FeedbackSection from "./result/FeedbackSection";
import NextSkills from "./result/NextSkills";
import ReviewModal from "./result/ReviewModal";
import SkillPanel from "./result/SkillPanel";
import SkillSearch from "./result/SkillSearch";
import { useLearningProfile } from "../../contexts/useLearningProfile";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { assessmentService } from "../../services/assessmentService";
import { skillGraphService } from "../../services/skillGraphService";
import { cx } from "../../shared/cx";
import {
  buildIndex,
  layoutExplore,
  nextSkills,
  pathTo,
} from "../../shared/graphExplore";
import { ROUTES } from "../../shared/routes";
import { STATUS_LABEL, toGraphSkills } from "../../shared/skillGraph";
import type { NodeResult, SkillStatus } from "../../shared/skillGraph";
import type {
  AssessmentResult,
  SkillResult,
} from "../../types/assessmentTypes";

const GROUPS: { status: SkillStatus }[] = [
  { status: "NOT_MASTERED" },
  { status: "PARTIAL" },
  { status: "MASTERED" },
];

const clampZoom = (z: number) =>
  Math.min(1.6, Math.max(0.4, Math.round(z * 10) / 10));

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const SkillRow = ({ skill }: { skill: SkillResult }) => (
  <li className="edge-row">
    <span className="od-fill">{skill.name}</span>
    {skill.source === "INFERRED" ? (
      <span className="chip chip-outline">Suy luận, không hỏi</span>
    ) : (
      skill.score !== null && (
        <span className="muted small">Đúng {skill.score}%</span>
      )
    )}
  </li>
);

const ResultBody = ({ result }: { result: AssessmentResult }) => {
  const { profile } = useLearningProfile();
  const directionId = profile?.direction.publicId ?? null;
  const graph = useLoad(directionId, () =>
    skillGraphService.getDirectionGraph(directionId ?? ""),
  );

  const graphSkills = useMemo(
    () => (graph.data ? toGraphSkills(graph.data) : []),
    [graph.data],
  );
  const nodeResults = useMemo(() => {
    const bySlug: Record<string, NodeResult> = {};
    for (const skill of result.skills) {
      bySlug[skill.slug] = {
        status: skill.status,
        source: skill.source,
        score: skill.score,
      };
    }
    return bySlug;
  }, [result]);
  const targets = useMemo(
    () => new Set(profile?.targetSkills.map((s) => s.slug) ?? []),
    [profile],
  );
  const index = useMemo(
    () => buildIndex(graphSkills, nodeResults),
    [graphSkills, nodeResults],
  );
  const next = useMemo(
    () => nextSkills(graphSkills, nodeResults, targets, 4),
    [graphSkills, nodeResults, targets],
  );

  const [mode, setMode] = useState<"graph" | "list">("graph");
  const [reviewing, setReviewing] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const canvas = useRef<HTMLDivElement>(null);

  const layout = useMemo(
    () => layoutExplore(index, expanded, nodeResults),
    [index, expanded, nodeResults],
  );

  const toggle = (slug: string) =>
    setExpanded((prev) => {
      const nextSet = new Set(prev);
      if (!nextSet.delete(slug)) nextSet.add(slug);
      return nextSet;
    });
  /** Picking a skill also draws the skills that follow it. */
  const pick = (slug: string) => {
    setSelected(slug);
    if (index.children.has(slug))
      setExpanded((prev) => (prev.has(slug) ? prev : new Set(prev).add(slug)));
  };
  /** Opens the skills above `slug` so it is on the graph, then picks it. */
  const reveal = (slug: string) => {
    setMode("graph");
    setExpanded((prev) => new Set([...prev, ...pathTo(index, slug)]));
    pick(slug);
  };
  const expandAll = () => setExpanded(new Set(index.children.keys()));
  const collapseAll = () => {
    setExpanded(new Set());
    setSelected(null);
  };
  const fit = () => {
    const room = (canvas.current?.clientWidth ?? 0) - 8;
    if (room > 0) setZoom(clampZoom(room / layout.width));
  };

  const counts: Record<SkillStatus, number> = {
    MASTERED: result.summary.mastered,
    PARTIAL: result.summary.partial,
    NOT_MASTERED: result.summary.notMastered,
  };
  const everythingOpen = expanded.size >= index.children.size;

  return (
    <>
      <div className="rd-top">
        {graphSkills.length > 0 ? (
          <SkillSearch
            skills={graphSkills}
            results={nodeResults}
            onPick={reveal}
          />
        ) : (
          <span />
        )}
        <div className="od-cluster">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReviewing(true)}
          >
            Xem lại câu sai
          </button>
          <Link to={ROUTES.assessment} className="btn btn-secondary">
            Làm lại quiz
          </Link>
        </div>
      </div>

      <header className="rd-head">
        <HeadHills />
        <span className="rd-head-icon" aria-hidden="true">
          <Icon name="graph" />
        </span>
        <div className="rd-head-text">
          <h1 id="page-title" tabIndex={-1}>
            Sơ đồ học tập
          </h1>
          <p className="lead">
            {result.skills.length} kỹ năng · làm ngày{" "}
            {formatDate(result.completedAt)}
          </p>
        </div>
        <div className="rd-seg" role="group" aria-label="Cách xem">
          <button
            type="button"
            aria-pressed={mode === "graph"}
            onClick={() => setMode("graph")}
          >
            <Icon name="graph" /> Đồ thị
          </button>
          <button
            type="button"
            aria-pressed={mode === "list"}
            onClick={() => setMode("list")}
          >
            <Icon name="list" /> Danh sách
          </button>
        </div>
      </header>

      <FeedbackSection feedback={result.feedback} />

      {mode === "graph" && (
        <section className="rd-board" aria-labelledby="graph-h">
          <h2 id="graph-h" className="sr-only">
            Skill graph của bạn
          </h2>
          <div className="rd-toolbar">
            <ul className="rd-legend list-reset" aria-label="Chú giải">
              {(["MASTERED", "PARTIAL", "NOT_MASTERED"] as const).map(
                (status) => (
                  <li key={status}>
                    <i
                      className={cx("rd-dot", `d-${status}`)}
                      aria-hidden="true"
                    />
                    {STATUS_LABEL[status]}
                    <strong className="num">{counts[status]}</strong>
                  </li>
                ),
              )}
              <li>
                <Icon name="star" className="icon-sm" />
                Kỹ năng mục tiêu
              </li>
            </ul>
            <div className="rd-tools">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={everythingOpen ? collapseAll : expandAll}
              >
                {everythingOpen ? "Thu gọn tất cả" : "Mở rộng tất cả"}
              </button>
              <div className="rd-zoom" role="group" aria-label="Thu phóng">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setZoom((z) => clampZoom(z - 0.1))}
                  aria-label="Thu nhỏ"
                >
                  <Icon name="minus" />
                </button>
                <output aria-live="polite">{Math.round(zoom * 100)}%</output>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setZoom((z) => clampZoom(z + 0.1))}
                  aria-label="Phóng to"
                >
                  <Icon name="plus" />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={fit}
                  aria-label="Vừa khung nhìn"
                >
                  <Icon name="fit" />
                </button>
              </div>
            </div>
          </div>

          <div className="rd-grid">
            <div className="rd-canvas" ref={canvas}>
              {graph.status === "loading" && (
                <SkeletonRows rows={3} label="Đang tải skill graph" />
              )}
              {graph.status === "error" && (
                <div className="alert alert-danger" role="alert">
                  <div className="alert-body">
                    <p>{graph.error}</p>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={graph.retry}
                    >
                      Thử lại
                    </button>
                  </div>
                </div>
              )}
              {graph.status === "ready" && (
                <>
                  <ExplorerGraph
                    index={index}
                    layout={layout}
                    results={nodeResults}
                    targets={targets}
                    selected={selected}
                    zoom={zoom}
                    onSelect={pick}
                    onToggle={toggle}
                    label="Skill graph tô màu theo kết quả đánh giá: đã nắm, nắm một phần, chưa nắm. Bấm vào một kỹ năng để vẽ các kỹ năng học sau nó."
                  />
                  {expanded.size === 0 && (
                    <p className="rd-hint">Bấm vào một kỹ năng để mở tiếp</p>
                  )}
                </>
              )}
            </div>
            <SkillPanel
              index={index}
              results={nodeResults}
              targets={targets}
              selected={selected}
              expanded={expanded}
              onSelect={reveal}
              onToggle={toggle}
              onClose={() => setSelected(null)}
            />
          </div>
        </section>
      )}

      {mode === "graph" && graph.status === "ready" && (
        <NextSkills
          skills={next}
          results={nodeResults}
          targets={targets}
          onSelect={reveal}
        />
      )}

      {mode === "list" && (
        <section className="od-stack" aria-labelledby="list-h">
          <h2 id="list-h" className="sr-only">
            Chi tiết từng kỹ năng
          </h2>
          <div className="rd-list">
            {GROUPS.map((group) => {
              const skills = result.skills.filter(
                (s) => s.status === group.status,
              );
              if (skills.length === 0) return null;
              return (
                <div key={group.status} className="rd-list-col">
                  <h3 className="strong">
                    {STATUS_LABEL[group.status]} ({skills.length})
                  </h3>
                  <ul className="list-reset">
                    {skills.map((skill) => (
                      <SkillRow key={skill.skillPublicId} skill={skill} />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {reviewing && (
        <ReviewModal
          sessionId={result.sessionId}
          onClose={() => setReviewing(false)}
        />
      )}
    </>
  );
};

/** GET /assessment/latest: result of the most recent finished quiz. */
const AssessmentResultPage = () => {
  usePageTitle("Sơ đồ học tập");
  const latest = useLoad("latest-result", assessmentService.getLatestResult);

  return (
    <div className="page page-wide rd-page">
      {latest.status === "loading" && (
        <SkeletonRows rows={4} label="Đang tải kết quả" />
      )}

      {latest.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <div className="alert-body">
            <span className="alert-title">Không tải được kết quả</span>
            <p>{latest.error}</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={latest.retry}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {latest.status === "ready" && latest.data === null && (
        <>
          <PageHead eyebrow="Đánh giá đầu vào" title="Sơ đồ học tập" />
          <EmptyState
            icon="graph"
            title="Bạn chưa làm quiz đầu vào"
            text="Làm quiz để PathWise biết kỹ năng nào bạn đã nắm, rồi chỉ xếp phần còn thiếu vào lộ trình."
            actions={
              <Link to={ROUTES.assessment} className="btn btn-primary">
                Bắt đầu quiz
              </Link>
            }
          />
        </>
      )}

      {latest.status === "ready" && latest.data && (
        <ResultBody result={latest.data} />
      )}
    </div>
  );
};

export default AssessmentResultPage;
