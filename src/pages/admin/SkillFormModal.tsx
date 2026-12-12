import { useState } from "react";
import type { FormEvent } from "react";

import FormField from "../../components/form/FormField";
import Modal from "../../components/Modal";
import { catalogService } from "../../services/catalogService";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { handleApiError } from "../../shared/handleApiError";
import { intInRange, optionalSlug, required } from "../../shared/validators";
import type {
  AdminDirection,
  AdminSkill,
  UpdateSkillRequest,
} from "../../types/catalogTypes";

interface SkillFormModalProps {
  /** Skill being edited, or undefined to create one. */
  skill?: AdminSkill;
  directions: AdminDirection[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface FormValues {
  name: string;
  slug: string;
  description: string;
  difficulty: string;
  estimatedHours: string;
}

type Errors = Partial<Record<keyof FormValues | "directionPublicIds", string>>;

const NAME_MAX = 255;
const DIRECTIONS_MAX = 20;

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

const SkillFormModal = ({
  skill,
  directions,
  onClose,
  onSaved,
}: SkillFormModalProps) => {
  const creating = !skill;
  const [values, setValues] = useState<FormValues>({
    name: skill?.name ?? "",
    slug: skill?.slug ?? "",
    description: skill?.description ?? "",
    difficulty: String(skill?.difficulty ?? 1),
    estimatedHours: String(skill?.estimatedHours ?? 10),
  });
  const [selected, setSelected] = useState<string[]>(
    skill?.directions.map((d) => d.publicId) ?? [],
  );
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const text =
    (name: keyof FormValues) => (event: { target: { value: string } }) => {
      setValues((prev) => ({ ...prev, [name]: event.target.value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

  const toggleDirection = (publicId: string, on: boolean) => {
    setSelected((prev) =>
      on ? [...prev, publicId] : prev.filter((id) => id !== publicId),
    );
    setErrors((prev) => ({ ...prev, directionPublicIds: undefined }));
  };

  const validate = (): Errors => {
    const found: Errors = {};
    const name = required("tên kỹ năng")(values.name);
    if (name) found.name = name;
    else if (values.name.trim().length > NAME_MAX)
      found.name = `Tên tối đa ${NAME_MAX} ký tự.`;
    const slug = optionalSlug(values.slug);
    if (slug) found.slug = slug;
    const description = required("mô tả")(values.description);
    if (description) found.description = description;
    const difficulty = intInRange("độ khó", 1, 5)(values.difficulty);
    if (difficulty) found.difficulty = difficulty;
    const hours = intInRange("số giờ học", 1, 500)(values.estimatedHours);
    if (hours) found.estimatedHours = hours;
    if (selected.length === 0)
      found.directionPublicIds = "Chọn ít nhất một hướng học.";
    else if (selected.length > DIRECTIONS_MAX)
      found.directionPublicIds = `Tối đa ${DIRECTIONS_MAX} hướng học.`;
    return found;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`sk-${first}`)?.focus();
      return;
    }

    const name = values.name.trim();
    const slug = values.slug.trim();
    const description = values.description.trim();
    const difficulty = Number(values.difficulty);
    const estimatedHours = Number(values.estimatedHours);

    setSaving(true);
    setFormError("");
    try {
      if (skill) {
        // Send only what changed: an empty PATCH is a 400, and sending
        // directionPublicIds replaces all of the skill's directions.
        const body: UpdateSkillRequest = {};
        if (name !== skill.name) body.name = name;
        if (slug && slug !== skill.slug) body.slug = slug;
        if (description !== skill.description) body.description = description;
        if (difficulty !== skill.difficulty) body.difficulty = difficulty;
        if (estimatedHours !== skill.estimatedHours)
          body.estimatedHours = estimatedHours;
        if (
          !sameSet(
            selected,
            skill.directions.map((d) => d.publicId),
          )
        )
          body.directionPublicIds = selected;
        if (Object.keys(body).length === 0) {
          onClose();
          return;
        }
        await catalogService.updateSkill(skill.publicId, body);
        onSaved("Đã cập nhật kỹ năng.");
      } else {
        await catalogService.createSkill({
          name,
          description,
          difficulty,
          estimatedHours,
          directionPublicIds: selected,
          ...(slug && { slug }),
        });
        onSaved("Đã thêm kỹ năng.");
      }
    } catch (error) {
      const failure = handleApiError(error);
      if (Object.keys(failure.fieldErrors).length > 0) {
        setErrors(failure.fieldErrors as Errors);
      } else if ([400, 404, 409].includes(failure.statusCode)) {
        // Duplicate slug, unknown direction, or a prerequisite edge broken by
        // the new directions: the backend wording is safe to show.
        setFormError(failure.message);
      } else {
        setFormError(toUserMessage(failure));
      }
      setSaving(false);
    }
  };

  return (
    <Modal
      wide
      title={creating ? "Thêm kỹ năng" : "Sửa kỹ năng"}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Hủy
          </button>
          <button
            type="submit"
            form="skill-form"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? "Đang lưu…" : "Lưu kỹ năng"}
          </button>
        </>
      }
    >
      <form id="skill-form" className="od-stack" onSubmit={onSubmit} noValidate>
        {formError && (
          <div className="alert alert-danger" role="alert">
            {formError}
          </div>
        )}

        <FormField
          id="sk-name"
          name="name"
          label="Tên kỹ năng"
          value={values.name}
          onChange={text("name")}
          error={errors.name}
          required
        />
        <FormField
          id="sk-slug"
          name="slug"
          label="Slug"
          value={values.slug}
          onChange={text("slug")}
          error={errors.slug}
          help={
            creating
              ? "Để trống để tạo từ tên, ví dụ: web_fundamental."
              : "Đổi slug có thể ảnh hưởng tới các liên kết đang dùng."
          }
        />

        <div className="field">
          <label htmlFor="sk-description">
            Mô tả
            <span className="req" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="sk-description"
            className="textarea"
            value={values.description}
            onChange={text("description")}
            aria-required="true"
            aria-invalid={errors.description ? "true" : "false"}
          />
          <p className="error-text" hidden={!errors.description}>
            {errors.description}
          </p>
        </div>

        <div className="od-row-wrap">
          <FormField
            id="sk-difficulty"
            name="difficulty"
            label="Độ khó (1–5)"
            value={values.difficulty}
            onChange={text("difficulty")}
            error={errors.difficulty}
            inputMode="numeric"
            required
          />
          <FormField
            id="sk-estimatedHours"
            name="estimatedHours"
            label="Số giờ học (1–500)"
            value={values.estimatedHours}
            onChange={text("estimatedHours")}
            error={errors.estimatedHours}
            inputMode="numeric"
            required
          />
        </div>

        <fieldset
          className="field"
          aria-describedby="sk-directionPublicIds-err"
        >
          <legend>
            Thuộc hướng học
            <span className="req" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="od-stack">
            {directions.map((d, i) => (
              <label className="check-row" key={d.publicId}>
                <input
                  id={i === 0 ? "sk-directionPublicIds" : undefined}
                  type="checkbox"
                  checked={selected.includes(d.publicId)}
                  onChange={(e) =>
                    toggleDirection(d.publicId, e.target.checked)
                  }
                />
                <span>
                  <strong>{d.name}</strong>
                  {d.isShare && <span className="check-meta">Dùng chung</span>}
                </span>
              </label>
            ))}
          </div>
          {!creating && (
            <p className="help">
              Danh sách chọn ở đây thay thế toàn bộ hướng học hiện tại của kỹ
              năng.
            </p>
          )}
          <p
            className="error-text"
            id="sk-directionPublicIds-err"
            hidden={!errors.directionPublicIds}
          >
            {errors.directionPublicIds}
          </p>
        </fieldset>
      </form>
    </Modal>
  );
};

export default SkillFormModal;
