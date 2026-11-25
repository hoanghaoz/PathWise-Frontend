import { useMemo } from "react";
import { Link } from "react-router-dom";

import EmptyState from "../../components/EmptyState";
import GraphLegend from "../../components/graph/GraphLegend";
import SkillGraph from "../../components/graph/SkillGraph";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useLearningProfile } from "../../contexts/useLearningProfile";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { assessmentService } from "../../services/assessmentService";
import { skillGraphService } from "../../services/skillGraphService";
import { cx } from "../../shared/cx";
import { ROUTES } from "../../shared/routes";
import { STATUS_LABEL, toGraphSkills } from "../../shared/skillGraph";
import type { NodeResult, SkillStatus } from "../../shared/skillGraph";
import type {
  AssessmentResult,
  SkillResult,
} from "../../types/assessmentTypes";

const GROUPS: { status: SkillStatus; chip: string; hint: string }[] = [
  {
    status: "NOT_MASTERED",
    chip: "chip-not",
    hint: "Sẽ được xếp vào lộ trình học đầy đủ.",
  },
  {
    status: "PARTIAL",
    chip: "chip-partial",
    hint: "Vẫn học lại, nhưng chỉ khoảng một nửa thời gian.",
  },
  {
    status: "MASTERED",
    chip: "chip-mastered",
    hint: "Không cần học lại trong lộ trình.",
  },
];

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
    const byslug: Record<string, NodeResult> = {};
    for (const skill of result.skills) {
      byslug[skill.slug] = { status: skill.status, source: skill.source };
    }
    return byslug;
  }, [result]);
  const targets = useMemo(
    () => new Set(profile?.targetSkills.map((s) => s.slug) ?? []),
    [profile],
  );

  const counts: Record<SkillStatus, number> = {
    MASTERED: result.summary.mastered,
    PARTIAL: result.summary.partial,
    NOT_MASTERED: result.summary.notMastered,
  };

  return (
    <>
      <p className="summary-line">
        <span>Làm ngày {formatDate(result.completedAt)}</span>
        <span>{result.questionsAsked} câu đã trả lời</span>
        <span>{result.skills.length} kỹ năng được đánh giá</span>
      </p>

      <ul className="grid-3 list-reset" aria-label="Tổng hợp theo trạng thái">
        {GROUPS.slice()
          .reverse()
          .map((group) => (
            <li key={group.status} className="card card-pad od-stack">
              <span className={cx("chip", group.chip)}>
                {STATUS_LABEL[group.status]}
              </span>
              <p className="figure-xl">
                <span className="num">{counts[group.status]}</span>
              </p>
            </li>
          ))}
      </ul>

      <section className="od-stack min-w-0" aria-labelledby="graph-h">
        <h2 id="graph-h" className="h3">
          Skill graph của bạn
        </h2>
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
            <div className="graph-wrap">
              <SkillGraph
                id="result"
                skills={graphSkills}
                results={nodeResults}
                targets={targets}
                naturalSize
                label="Skill graph tô màu theo kết quả đánh giá: đã nắm, nắm một phần, chưa nắm."
              />
            </div>
            <GraphLegend withTarget />
          </>
        )}
      </section>

      <section className="od-stack" aria-labelledby="list-h">
        <h2 id="list-h" className="h3">
          Chi tiết từng kỹ năng
        </h2>
        {GROUPS.map((group) => {
          const skills = result.skills.filter((s) => s.status === group.status);
          if (skills.length === 0) return null;
          return (
            <div key={group.status} className="card card-pad od-stack">
              <h3 className="small strong">
                {STATUS_LABEL[group.status]} ({skills.length})
              </h3>
              <p className="muted small">{group.hint}</p>
              <ul className="list-reset">
                {skills.map((skill) => (
                  <SkillRow key={skill.skillPublicId} skill={skill} />
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </>
  );
};

/** GET /assessment/latest: result of the most recent finished quiz. */
const AssessmentResultPage = () => {
  usePageTitle("Kết quả đánh giá");
  const latest = useLoad("latest-result", assessmentService.getLatestResult);

  return (
    <div className="page page-wide">
      <PageHead
        eyebrow="Đánh giá đầu vào"
        title="Kết quả đánh giá"
        actions={
          latest.data ? (
            <Link to={ROUTES.assessment} className="btn btn-secondary">
              Làm lại quiz
            </Link>
          ) : undefined
        }
      />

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
      )}

      {latest.status === "ready" && latest.data && (
        <ResultBody result={latest.data} />
      )}
    </div>
  );
};

export default AssessmentResultPage;
