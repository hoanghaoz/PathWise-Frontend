import { CompanionNote } from "../../components/journey/CompanionNote";
import type { RoadmapQuota } from "../../types/roadmapTypes";
import { GenerateButton, GeneratingNote } from "./GenerateButton";
import { quotaText } from "./roadmapFormat";

/** GET /roadmap/active answered 404: invite the learner to build one. */
export function RoadmapEmpty({
  quota,
  generating,
  onGenerate,
}: {
  quota: RoadmapQuota;
  generating: boolean;
  onGenerate: () => void;
}) {
  const noQuota = quota.remaining <= 0;
  return (
    <section
      className="card empty rm-empty"
      aria-labelledby="rm-empty-title"
      aria-busy={generating || undefined}
    >
      <CompanionNote>
        Mỗi tuần chỉ là một chặng nhỏ. Khi bạn sẵn sàng, mình xếp đường đi cho
        bạn nhé.
      </CompanionNote>
      <h2 id="rm-empty-title" className="h3">
        Bạn chưa có lộ trình
      </h2>
      <p>
        PathWise xếp những kỹ năng bạn còn thiếu thành từng tuần, dựa trên hồ sơ
        học tập và kết quả quiz đầu vào, vừa với số giờ bạn có mỗi tuần.
      </p>
      <div className="rm-regen">
        <GenerateButton
          primary
          label="Tạo lộ trình"
          generating={generating}
          disabled={noQuota}
          describedBy="rm-quota"
          onClick={onGenerate}
        />
        <p id="rm-quota" className="small muted">
          {quotaText(quota)}
        </p>
      </div>
      <GeneratingNote generating={generating} replacing={false} />
    </section>
  );
}
