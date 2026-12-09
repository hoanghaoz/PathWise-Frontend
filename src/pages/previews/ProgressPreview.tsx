import { MilestoneRing } from "../../components/journey/MilestoneRing";

// Static sample, not loaded from the API.
const MILESTONES = [
  { id: "m1", label: "Hoàn thành chặng 1", note: "Đã qua", done: true },
  { id: "m2", label: "Hoàn thành chặng 2", note: "Đã qua", done: true },
  { id: "m3", label: "Hoàn thành chặng 3", note: "Chưa xong", done: false },
];

const ProgressPreview = () => (
  <div className="pv-progress">
    <MilestoneRing done={2} total={5} label="Tiến độ mẫu" />
    <ul className="pv-milestones list-reset">
      {MILESTONES.map((m) => (
        <li key={m.id} className="pv-milestone">
          <strong>{m.label}</strong>
          <span className="small muted">{m.note}</span>
        </li>
      ))}
    </ul>
  </div>
);

export default ProgressPreview;
