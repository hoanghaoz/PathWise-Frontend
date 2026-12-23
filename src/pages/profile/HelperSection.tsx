import { useState } from "react";

import { SkeletonRows } from "../../components/Skeleton";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { communityService } from "../../services/communityService";
import { toCommunityMessage } from "../../shared/communityErrors";
import { handleApiError } from "../../shared/handleApiError";

/** "Hỏi đáp" section of the profile: opt in to the helper lists (GET/PUT /community/me/helper). */
const HelperSection = () => {
  const { showToast } = useToast();
  const state = useLoad(
    "community-helper",
    communityService.getHelperState,
    toCommunityMessage,
  );
  // What the learner just chose, until the next reload.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const enabled = chosen ?? state.data?.enabled ?? false;

  const onToggle = async (next: boolean) => {
    setSaving(true);
    try {
      const saved = await communityService.setHelperState(next);
      setChosen(saved.enabled);
      showToast(
        saved.enabled
          ? "Bạn đã xuất hiện trong danh sách người giúp."
          : "Bạn đã rời danh sách người giúp.",
      );
    } catch (error) {
      showToast(toCommunityMessage(handleApiError(error)), "warn");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card-raised card-pad" aria-labelledby="hp-h">
      <div className="form-stack">
        <h2 id="hp-h" className="h3">
          Hỏi đáp
        </h2>
        {state.status === "loading" && (
          <SkeletonRows rows={1} label="Đang tải" />
        )}
        {state.status === "error" && (
          <div className="alert alert-danger" role="alert">
            <div className="alert-body">
              <p>{state.error}</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={state.retry}
              >
                Thử lại
              </button>
            </div>
          </div>
        )}
        {state.status === "ready" && (
          <label className="check-row">
            <input
              type="checkbox"
              checked={enabled}
              disabled={saving}
              onChange={(e) => void onToggle(e.target.checked)}
            />
            <span>
              <strong>Xuất hiện trong danh sách người giúp</strong>
              <span className="check-meta">
                Ở kỹ năng bạn đã nắm vững, tên bạn được gợi ý cho người đang
                hỏi.
              </span>
            </span>
          </label>
        )}
      </div>
    </section>
  );
};

export default HelperSection;
