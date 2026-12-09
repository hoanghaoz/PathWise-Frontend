import { CompanionNote } from "../../components/journey/CompanionNote";
import { JourneyPath } from "../../components/journey/JourneyPath";
import type { JourneyStop } from "../../components/journey/JourneyPath";

// Static sample, not loaded from the API.
const STOPS: JourneyStop[] = [
  {
    id: "s1",
    label: "JavaScript/TypeScript cơ bản",
    hint: "Tuần 1",
    state: "done",
  },
  { id: "s2", label: "HTTP & REST cơ bản", hint: "Tuần 2", state: "done" },
  {
    id: "s3",
    label: "Node.js & Express cơ bản",
    hint: "Tuần 3",
    state: "current",
  },
  { id: "s4", label: "NestJS cơ bản", hint: "Tuần 4", state: "locked" },
  { id: "s5", label: "Authentication & JWT", hint: "Tuần 5", state: "locked" },
];

const RoadmapPreview = () => (
  <div className="od-stack">
    <CompanionNote>
      Mỗi chặng chỉ là một bước nhỏ. Bạn cứ đi từng chặng một nhé.
    </CompanionNote>
    <JourneyPath stops={STOPS} aria-label="Lộ trình mẫu gồm 5 chặng" />
  </div>
);

export default RoadmapPreview;
