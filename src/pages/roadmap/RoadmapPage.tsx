import { useEffect, useRef, useState } from "react";

import { Link } from "react-router-dom";

import Icon from "../../components/Icon";
import HeadHills from "../../components/layout/HeadHills";
import { SkeletonRows } from "../../components/Skeleton";
import { useLearningProfile } from "../../contexts/useLearningProfile";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { roadmapService } from "../../services/roadmapService";
import { handleApiError } from "../../shared/handleApiError";
import { toRoadmapMessage } from "../../shared/roadmapErrors";
import { ROUTES } from "../../shared/routes";
import type { NormalizedApiError } from "../../types/commonTypes";
import type {
  Item,
  ItemStatus,
  Roadmap,
  RoadmapProgress,
  RoadmapQuota,
} from "../../types/roadmapTypes";
import { toGenerateFailure } from "./generateFailure";
import type { GenerateFailure } from "./generateFailure";
import { GenerateFailureView } from "./GenerateFailureView";
import { RegenerateModal } from "./RegenerateModal";
import { RoadmapEmpty } from "./RoadmapEmpty";
import { RoadmapSummary } from "./RoadmapSummary";
import { RoadmapTimeline } from "./RoadmapTimeline";

interface ScreenData {
  roadmap: Roadmap | null;
  quota: RoadmapQuota;
  progress: RoadmapProgress | null;
}

const loadScreen = async (): Promise<ScreenData> => {
  const [roadmap, quota, progress] = await Promise.all([
    roadmapService.getActive(),
    roadmapService.getQuota(),
    roadmapService.getProgress(),
  ]);
  return { roadmap, quota, progress };
};

const loadMessage = (error: NormalizedApiError) =>
  toRoadmapMessage(error, "load");

const setItem = (
  roadmap: Roadmap,
  itemId: string,
  status: ItemStatus,
  completedAt: string | null,
): Roadmap => ({
  ...roadmap,
  weeks: roadmap.weeks.map((week) =>
    week.items.some((i) => i.publicId === itemId)
      ? {
          ...week,
          items: week.items.map((i) =>
            i.publicId === itemId ? { ...i, status, completedAt } : i,
          ),
        }
      : week,
  ),
});

/** /roadmap: generate, follow and regenerate the learner's weekly plan. */
const RoadmapPage = () => {
  usePageTitle("Lộ trình học");
  const { showToast } = useToast();
  const { reload: reloadProfile } = useLearningProfile();
  const load = useLoad("roadmap", loadScreen, loadMessage);

  // Changes made on this screen, laid over what was loaded.
  const [changes, setChanges] = useState<Partial<ScreenData>>({});
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [generating, setGenerating] = useState(false);
  const [failure, setFailure] = useState<GenerateFailure | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [progressFailed, setProgressFailed] = useState(false);
  const generatingRef = useRef(false);
  const progressRequest = useRef(0);
  const summaryHeading = useRef<HTMLHeadingElement>(null);
  const focusSummary = useRef(false);

  const data = load.data ? { ...load.data, ...changes } : undefined;
  const roadmap = data?.roadmap ?? null;
  // Progress of another roadmap (e.g. right after regenerating) is not shown.
  const progress =
    data?.progress && roadmap
      ? data.progress.roadmapPublicId === roadmap.publicId
        ? data.progress
        : null
      : null;

  // After a new roadmap renders, the timeline remounts and the button that
  // opened the dialog is disabled: send focus to the summary instead.
  const roadmapId = roadmap?.publicId;
  useEffect(() => {
    if (!roadmapId || !focusSummary.current) return;
    focusSummary.current = false;
    summaryHeading.current?.focus();
  }, [roadmapId]);

  const refreshProgress = async (announce: boolean) => {
    const request = ++progressRequest.current;
    setProgressFailed(false);
    try {
      const next = await roadmapService.getProgress();
      if (request !== progressRequest.current) return;
      setChanges((prev) => ({ ...prev, progress: next }));
      if (!next) setProgressFailed(true);
      if (announce && next) {
        setAnnouncement(
          `Đã hoàn thành ${Math.round(next.totalPercent)}% lộ trình, xong ${next.skillsCompleted}/${next.skillsTotal} kỹ năng.`,
        );
      }
    } catch {
      // Keep the last numbers if there are any; with none, the summary
      // offers a retry instead of loading forever.
      if (request === progressRequest.current) setProgressFailed(true);
    }
  };

  const refreshQuota = async () => {
    try {
      const quota = await roadmapService.getQuota();
      setChanges((prev) => ({ ...prev, quota }));
    } catch {
      // Keep the last known quota.
    }
  };

  const generate = async () => {
    if (generatingRef.current || !data) return;
    generatingRef.current = true;
    const replacing = data.roadmap !== null;
    setConfirming(false);
    setFailure(null);
    setGenerating(true);
    try {
      const next = await roadmapService.generate();
      progressRequest.current++; // drop any progress of the old roadmap
      focusSummary.current = true;
      setChanges((prev) => ({ ...prev, roadmap: next, progress: null }));
      setPending(new Set());
      showToast(replacing ? "Đã tạo lại lộ trình." : "Đã tạo lộ trình.", "ok");
      void refreshProgress(false);
      void refreshQuota();
    } catch (e) {
      const error = handleApiError(e);
      setFailure(toGenerateFailure(error));
      // 429: out of slots. 409: a concurrent request may have used one.
      if (error.statusCode === 429 || error.statusCode === 409) {
        void refreshQuota();
      }
      // The profile is gone: let the guards send the learner to onboarding.
      if (error.statusCode === 404) void reloadProfile();
    } finally {
      generatingRef.current = false;
      setGenerating(false);
    }
  };

  const toggleItem = async (item: Item, done: boolean) => {
    // The roadmap on screen: after a first generation or a regenerate it
    // lives only in `changes`, not in what was loaded.
    if (!roadmap || pending.has(item.publicId)) return;
    const roadmapId = roadmap.publicId;
    const loaded = load.data?.roadmap ?? null;
    const status: ItemStatus = done ? "DONE" : "TODO";
    const apply = (s: ItemStatus, completedAt: string | null) =>
      setChanges((prev) => {
        const current = prev.roadmap !== undefined ? prev.roadmap : loaded;
        // Replaced meanwhile (regenerated): leave the new roadmap alone.
        if (!current || current.publicId !== roadmapId) return prev;
        return {
          ...prev,
          roadmap: setItem(current, item.publicId, s, completedAt),
        };
      });

    setPending((prev) => new Set(prev).add(item.publicId));
    apply(status, done ? (item.completedAt ?? new Date().toISOString()) : null);
    try {
      const result = await roadmapService.setItemStatus(item.publicId, status);
      apply(result.item.status, result.item.completedAt);
      if (status === "DONE" && result.warnings.length > 0) {
        const names = [
          ...new Set(result.warnings.map((w) => w.skill.name)),
        ].join(", ");
        showToast(
          `Bạn vừa tick ${item.skill.name} nhưng chưa xong tiên quyết: ${names}.`,
          "warn",
        );
      }
      void refreshProgress(true);
    } catch (e) {
      apply(item.status, item.completedAt);
      showToast(
        `Chưa lưu được ${item.skill.name}. ${toRoadmapMessage(handleApiError(e), "itemStatus")}`,
        "warn",
      );
    } finally {
      setPending((prev) => {
        const next = new Set(prev);
        next.delete(item.publicId);
        return next;
      });
    }
  };

  const retryLoad = () => {
    setChanges({});
    load.retry();
  };

  const failureView = failure && (
    <GenerateFailureView
      failure={failure}
      hasRoadmap={roadmap !== null}
      onRetry={() => void generate()}
      onDismiss={() => setFailure(null)}
    />
  );

  return (
    <div className="page page-wide rm-page rp-page">
      <header className="rd-head">
        <HeadHills />
        <span className="rd-head-icon" aria-hidden="true">
          <Icon name="route" />
        </span>
        <div className="rd-head-text">
          <p className="eyebrow">Lộ trình</p>
          <h1 id="page-title" tabIndex={-1}>
            Lộ trình học
          </h1>
          <p className="lead">
            {roadmap?.explanation ??
              "Mỗi tuần là một chặng. Tick từng mục khi học xong để PathWise theo kịp tiến độ của bạn."}
          </p>
        </div>
        <Link to={ROUTES.roadmapHistory} className="btn btn-secondary">
          Lịch sử lộ trình
        </Link>
      </header>

      {load.status === "loading" && !data && (
        <SkeletonRows rows={4} label="Đang tải lộ trình" />
      )}

      {load.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <div className="alert-body">
            <span className="alert-title">Không tải được lộ trình</span>
            <p>{load.error}</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={retryLoad}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}

      {load.status === "ready" && data && !roadmap && (
        <>
          {failureView}
          {failure?.kind !== "time" && (
            <RoadmapEmpty
              quota={data.quota}
              generating={generating}
              onGenerate={() => void generate()}
            />
          )}
        </>
      )}

      {load.status === "ready" && data && roadmap && (
        <>
          {failureView}
          <RoadmapSummary
            roadmap={roadmap}
            progress={progress}
            progressFailed={progressFailed}
            onRetryProgress={() => void refreshProgress(false)}
            headingRef={summaryHeading}
            quota={data.quota}
            generating={generating}
            saving={pending.size > 0}
            announcement={announcement}
            onRegenerate={() => setConfirming(true)}
          />
          <RoadmapTimeline
            key={roadmap.publicId}
            roadmap={roadmap}
            progress={progress}
            pending={pending}
            locked={generating}
            onToggleItem={(item, done) => void toggleItem(item, done)}
          />
        </>
      )}

      {confirming && data && (
        <RegenerateModal
          quota={data.quota}
          onConfirm={() => void generate()}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  );
};

export default RoadmapPage;
