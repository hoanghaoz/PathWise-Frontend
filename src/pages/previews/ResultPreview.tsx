import GraphLegend from "../../components/graph/GraphLegend";
import SkillGraph from "../../components/graph/SkillGraph";
import { HERO_RESULTS, HERO_SKILLS, HERO_TARGETS } from "../landing/heroGraph";

// Static sample (reuses the landing page's illustration), not the user's result.
const ResultPreview = () => (
  <div className="pv-muted od-stack">
    <SkillGraph
      id="result-preview"
      skills={HERO_SKILLS}
      results={HERO_RESULTS}
      targets={HERO_TARGETS}
      vertical
      label="Ví dụ kết quả đánh giá mẫu trên skill graph Backend Web"
    />
    <GraphLegend withTarget />
  </div>
);

export default ResultPreview;
