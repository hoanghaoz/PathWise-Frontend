import Icon from "../../components/Icon";
import { cx } from "../../shared/cx";
import type { ExerciseSummary } from "../../types/practiceTypes";
import { difficultyLabel } from "./practiceFormat";

/** The skill's exercises as a row of choices; passed ones carry a tick. */
const ExercisePicker = ({
  exercises,
  passedIds,
  selectedId,
  onSelect,
}: {
  exercises: ExerciseSummary[];
  /** Exercises passed during this visit, on top of `passed` from the list. */
  passedIds: ReadonlySet<string>;
  selectedId: string;
  onSelect: (publicId: string) => void;
}) => (
  <ul className="list-reset pr-picker" aria-label="Các bài tập của kỹ năng">
    {exercises.map((exercise) => {
      const passed = exercise.passed || passedIds.has(exercise.publicId);
      const selected = exercise.publicId === selectedId;
      return (
        <li key={exercise.publicId}>
          <button
            type="button"
            className={cx("pr-pick", selected && "is-selected")}
            aria-pressed={selected}
            onClick={() => onSelect(exercise.publicId)}
          >
            <span className="pr-pick-title">{exercise.title}</span>
            <span className="pr-pick-meta">
              {difficultyLabel(exercise.difficulty)}
              {passed && (
                <span className="chip chip-mastered">
                  <Icon name="check" />
                  Đã đạt
                </span>
              )}
            </span>
          </button>
        </li>
      );
    })}
  </ul>
);

export default ExercisePicker;
