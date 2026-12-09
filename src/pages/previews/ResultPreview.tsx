import GraphLegend from "../../components/graph/GraphLegend";
import SkillGraph from "../../components/graph/SkillGraph";
import { HERO_RESULTS, HERO_SKILLS, HERO_TARGETS } from "../landing/heroGraph";

// Static sample (reuses the landing page's illustration), not the user's result.
const ResultPreview = () => (
  <div className="od-stack">
    <div className="pv-muted">
      <SkillGraph
        id="result-preview"
        skills={HERO_SKILLS}
        results={HERO_RESULTS}
        targets={HERO_TARGETS}
        vertical
        label="Ví dụ kết quả đánh giá mẫu trên skill graph Backend Web"
      />
    </div>
    <GraphLegend withTarget />
  </div>
);

export default ResultPreview;
