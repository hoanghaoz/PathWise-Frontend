import { useId } from "react";

import { useLoad } from "../../hooks/useLoad";
import { catalogService } from "../../services/catalogService";
import { toAdminMessage } from "../../shared/adminErrors";
import type { AdminSkill } from "../../types/catalogTypes";

export interface SkillSelection {
  directionId: string;
  skillId: string;
}

interface SkillPickerProps {
  value: SkillSelection;
  onChange: (next: SkillSelection) => void;
  /** Called once the chosen skill is known (or `undefined` when none). */
  onSkill?: (skill: AdminSkill | undefined) => void;
}

const FETCH_SIZE = 100;
const MAX_FETCHES = 5;

const loadDirectionSkills = async (
  directionPublicId: string,
): Promise<AdminSkill[]> => {
  const all: AdminSkill[] = [];
  for (let page = 1; page <= MAX_FETCHES; page += 1) {
    const result = await catalogService.listSkills({
      directionPublicId,
      page,
      pageSize: FETCH_SIZE,
    });
    all.push(...result.items);
    if (all.length >= result.total || result.items.length === 0) break;
  }
  return all.sort((a, b) => a.name.localeCompare(b.name, "vi"));
};

/**
 * Two linked selects: a direction, then one of its skills. Exercises and
 * questions hang off a skill, so their screens start from this.
 */
const SkillPicker = ({ value, onChange, onSkill }: SkillPickerProps) => {
  const id = useId();
  const directions = useLoad(
    "skill-picker|directions",
    () => catalogService.listDirections(),
    toAdminMessage,
  );
  const skills = useLoad(
    value.directionId ? `skill-picker|skills|${value.directionId}` : null,
    () => loadDirectionSkills(value.directionId),
    toAdminMessage,
  );

  const error = directions.error || skills.error;

  return (
    <div className="toolbar">
      <div className="field">
        <label htmlFor={`${id}-direction`}>Hướng học</label>
        <select
          id={`${id}-direction`}
          className="select"
          value={value.directionId}
          onChange={(e) => {
            onChange({ directionId: e.target.value, skillId: "" });
            onSkill?.(undefined);
          }}
        >
          <option value="">Chọn hướng học…</option>
          {directions.data?.map((d) => (
            <option key={d.publicId} value={d.publicId}>
              {d.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${id}-skill`}>Kỹ năng</label>
        <select
          id={`${id}-skill`}
          className="select"
          value={value.skillId}
          disabled={!value.directionId || skills.status === "loading"}
          onChange={(e) => {
            onChange({ ...value, skillId: e.target.value });
            onSkill?.(skills.data?.find((s) => s.publicId === e.target.value));
          }}
        >
          <option value="">
            {skills.status === "loading" ? "Đang tải…" : "Chọn kỹ năng…"}
          </option>
          {skills.data?.map((s) => (
            <option key={s.publicId} value={s.publicId}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p className="error-text" role="alert">
          {error}{" "}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              if (directions.error) directions.retry();
              if (skills.error) skills.retry();
            }}
          >
            Thử lại
          </button>
        </p>
      )}
    </div>
  );
};

export default SkillPicker;
