import { useMemo, useRef, useState } from "react";

import ExplorerGraph from "../../components/graph/ExplorerGraph";
import Icon from "../../components/Icon";
import PageHead from "../../components/PageHead";
import { SkeletonRows } from "../../components/Skeleton";
import { useToast } from "../../contexts/useToast";
import { useLoad } from "../../hooks/useLoad";
import { usePageTitle } from "../../hooks/usePageTitle";
import { skillGraphService } from "../../services/skillGraphService";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { cx } from "../../shared/cx";
import { buildIndex, layoutExplore } from "../../shared/graphExplore";
import { handleApiError } from "../../shared/handleApiError";
import { relatedSlugs, toGraphSkills } from "../../shared/skillGraph";
import type { NormalizedApiError } from "../../types/commonTypes";
import type { DirectionSkillGraph } from "../../types/skillGraphTypes";
import FocusStage from "./graph/FocusStage";
import { buildEditIndex } from "./graph/graphEdit";
import SkillList from "./graph/SkillList";

const CYCLE_PREFIX = "Prerequisites would form a cycle";

/** Text for a failed add/remove of a prerequisite edge. */
const edgeErrorMessage = (error: NormalizedApiError): string => {
  if (error.statusCode === 409) {
    // The backend names the loop with skill slugs: show it as is.
    return error.message.startsWith(CYCLE_PREFIX)
      ? `Quan hệ này tạo vòng lặp: ${error.message.slice(CYCLE_PREFIX.length).replace(/^:\s*/, "")}`
      : "Quan hệ tiên quyết này đã tồn tại.";
  }
  if (error.statusCode === 400) {
    return "Hai kỹ năng phải khác nhau và cùng thuộc một hướng (hoặc hướng chung).";
  }
  if (error.statusCode === 404) {
    return "Không tìm thấy kỹ năng hoặc quan hệ này. Hãy tải lại trang.";
  }
  return toUserMessage(error);
};

type View = "edit" | "map";

/** The whole direction drawn step by step; picking a skill opens it for editing. */
const MapView = ({
  graph,
  selectedSlug,
  onSelect,
  onEdit,
}: {
  graph: DirectionSkillGraph;
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
  onEdit: () => void;
}) => {
  const skills = useMemo(() => toGraphSkills(graph), [graph]);
  const index = useMemo(() => buildIndex(skills, {}), [skills]);
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(index.children.keys()),
  );
  const [zoom, setZoom] = useState(0.8);
  const canvas = useRef<HTMLDivElement>(null);
  const layout = useMemo(
    () => layoutExplore(index, expanded, {}),
    [index, expanded],
  );
  const toggle = (slug: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(slug)) next.add(slug);
      return next;
    });
  const clamp = (z: number) =>
    Math.min(1.4, Math.max(0.3, Math.round(z * 10) / 10));
  const fit = () => {
    const room = (canvas.current?.clientWidth ?? 0) - 8;
    if (room > 0) setZoom(clamp(room / layout.width));
  };
  const chosen = selectedSlug ? index.bySlug.get(selectedSlug) : undefined;
  // The path of the chosen skill: all it needs and all that needs it.
  const focus = useMemo(
    () =>
      selectedSlug
        ? new Set([selectedSlug, ...relatedSlugs(skills, selectedSlug)])
        : null,
    [skills, selectedSlug],
  );
  // Picking a skill also opens its path, so the whole path can be seen.
  const pickSlug = (slug: string) => {
    const path = new Set([slug, ...relatedSlugs(skills, slug)]);
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const s of path) if (index.children.has(s)) next.add(s);
      return next;
    });
    onSelect(slug);
  };

  return (
    <div className="ag-map">
      <div className="ag-map-bar">
        <span className="ag-map-hint">
          {chosen ? chosen.name : "Bấm vào một kỹ năng để chọn nó"}
        </span>
        {chosen && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onEdit}
          >
            Sửa quan hệ <Icon name="arrowR" />
          </button>
        )}
        <div className="rd-zoom" role="group" aria-label="Thu phóng">
          <button
            type="button"
            className="icon-btn"
            aria-label="Thu nhỏ"
            onClick={() => setZoom((z) => clamp(z - 0.1))}
          >
            <Icon name="minus" />
          </button>
          <output aria-live="polite">{Math.round(zoom * 100)}%</output>
          <button
            type="button"
            className="icon-btn"
            aria-label="Phóng to"
            onClick={() => setZoom((z) => clamp(z + 0.1))}
          >
            <Icon name="plus" />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Vừa khung nhìn"
            onClick={fit}
          >
            <Icon name="fit" />
          </button>
        </div>
      </div>
      <div className="rd-canvas ag-map-canvas" ref={canvas}>
        <ExplorerGraph
          index={index}
          layout={layout}
          results={{}}
          targets={new Set()}
          selected={selectedSlug}
          zoom={zoom}
          plain
          focus={focus}
          onSelect={pickSlug}
          onToggle={toggle}
          label="Toàn bộ skill graph của hướng. Bấm một kỹ năng để chọn nó."
        />
      </div>
    </div>
  );
};

const Overview = ({
  graph,
  orphans,
  onPick,
}: {
  graph: DirectionSkillGraph;
  orphans: { publicId: string; name: string }[];
  onPick: (id: string) => void;
}) => (
  <div className="ag-overview">
    <h2 className="ag-over-title">Chọn một kỹ năng ở bên trái</h2>
    <dl className="pg-stats">
      <div>
        <dt>Kỹ năng</dt>
        <dd className="num">{graph.skills.length}</dd>
      </div>
      <div>
        <dt>Quan hệ tiên quyết</dt>
        <dd className="num">{graph.edges.length}</dd>
      </div>
      <div>
        <dt>Chưa có quan hệ</dt>
        <dd className="num">{orphans.length}</dd>
      </div>
    </dl>
    {orphans.length > 0 && (
      <section aria-labelledby="ag-orphans-h">
        <h3 id="ag-orphans-h" className="h3">
          Nên xem trước
        </h3>
        <ul className="pg-todos list-reset">
          {orphans.map((s) => (
            <li key={s.publicId}>
              <button
                type="button"
                className="ag-orphan-row"
                onClick={() => onPick(s.publicId)}
              >
                {s.name}
                <Icon name="arrowR" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    )}
  </div>
);

const GraphEditor = ({
  graph,
  onChanged,
}: {
  graph: DirectionSkillGraph;
  /** Reload the graph after a change. */
  onChanged: () => void;
}) => {
  const { showToast } = useToast();
  const index = useMemo(() => buildEditIndex(graph), [graph]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("edit");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const selected = selectedId ? (index.byId.get(selectedId) ?? null) : null;
  const orphans = useMemo(
    () =>
      graph.skills.filter(
        (s) => !index.needs.has(s.publicId) && !index.neededBy.has(s.publicId),
      ),
    [graph.skills, index],
  );

  const pick = (id: string) => {
    setSelectedId(id);
    setError("");
    setView("edit");
  };

  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(edgeErrorMessage(handleApiError(e)));
      setBusy(false);
      return;
    }
    setBusy(false);
    showToast(done);
    onChanged();
  };

  return (
    <div className="ag-body">
      <SkillList
        graph={graph}
        index={index}
        selectedId={selectedId}
        query={query}
        onQuery={setQuery}
        onPick={pick}
      />

      <div className="ag-main">
        <div className="rd-seg ag-seg" role="group" aria-label="Cách xem">
          <button
            type="button"
            aria-pressed={view === "edit"}
            onClick={() => setView("edit")}
          >
            <Icon name="route" /> Sửa quan hệ
          </button>
          <button
            type="button"
            aria-pressed={view === "map"}
            onClick={() => setView("map")}
          >
            <Icon name="graph" /> Toàn cảnh
          </button>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <div>{error}</div>
          </div>
        )}

        {view === "map" ? (
          <MapView
            graph={graph}
            selectedSlug={selected?.slug ?? null}
            onSelect={(slug) => {
              const skill = graph.skills.find((s) => s.slug === slug);
              if (skill) setSelectedId(skill.publicId);
            }}
            onEdit={() => setView("edit")}
          />
        ) : selected ? (
          <FocusStage
            key={selected.publicId}
            index={index}
            skill={selected}
            busy={busy}
            onOpen={pick}
            onAdd={(skillId, prerequisiteId) =>
              void run(
                () =>
                  skillGraphService.addPrerequisite({
                    skillPublicId: skillId,
                    prerequisitePublicId: prerequisiteId,
                  }),
                "Đã thêm quan hệ.",
              )
            }
            onRemove={(edgeId) =>
              void run(
                () => skillGraphService.removePrerequisite(edgeId),
                "Đã bỏ quan hệ.",
              )
            }
          />
        ) : graph.skills.length === 0 ? (
          <p className="muted">Hướng này chưa có kỹ năng nào.</p>
        ) : (
          <Overview graph={graph} orphans={orphans} onPick={pick} />
        )}
      </div>
    </div>
  );
};

/** Admin skill graph: GET direction graph, POST/DELETE prerequisite edges. */
const AdminGraphPage = () => {
  usePageTitle("Skill graph");
  const directions = useLoad("directions", skillGraphService.listDirections);
  const [chosen, setChosen] = useState("");
  const selectedId = chosen || directions.data?.[0]?.publicId || null;
  const graph = useLoad(selectedId, () =>
    skillGraphService.getAdminDirectionGraph(selectedId ?? ""),
  );

  const failed = directions.status === "error" ? directions : graph;

  return (
    <div className="page page-wide ag-page">
      <PageHead title="Skill graph" />
      {directions.status === "ready" && directions.data && (
        <div className="ag-tabs" role="group" aria-label="Hướng học">
          {directions.data.map((d) => (
            <button
              key={d.publicId}
              type="button"
              className={cx("ag-tab")}
              aria-pressed={d.publicId === selectedId}
              onClick={() => setChosen(d.publicId)}
            >
              {d.name}
            </button>
          ))}
        </div>
      )}
      {(directions.status === "loading" ||
        (graph.status === "loading" && !graph.data)) && (
        <SkeletonRows rows={4} label="Đang tải skill graph" />
      )}
      {(directions.status === "error" || graph.status === "error") && (
        <div className="alert alert-danger" role="alert">
          <div className="alert-body">
            <span className="alert-title">Không tải được dữ liệu</span>
            <p>{failed.error}</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={failed.retry}
            >
              Thử lại
            </button>
          </div>
        </div>
      )}
      {graph.data && (
        <GraphEditor
          key={graph.data.direction.publicId}
          graph={graph.data}
          onChanged={graph.retry}
        />
      )}
    </div>
  );
};

export default AdminGraphPage;
