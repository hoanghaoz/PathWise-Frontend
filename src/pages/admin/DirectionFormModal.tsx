import { useState } from "react";
import type { FormEvent } from "react";

import FormField from "../../components/form/FormField";
import Modal from "../../components/Modal";
import { catalogService } from "../../services/catalogService";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { handleApiError } from "../../shared/handleApiError";
import { optionalSlug, required } from "../../shared/validators";
import {
  DIRECTION_MATURITIES,
  MATURITY_LABELS,
} from "../../types/catalogTypes";
import type {
  AdminDirection,
  DirectionMaturity,
  UpdateDirectionRequest,
} from "../../types/catalogTypes";

interface DirectionFormModalProps {
  /** Direction being edited, or undefined to create one. */
  direction?: AdminDirection;
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface FormValues {
  name: string;
  slug: string;
  description: string;
  maturity: DirectionMaturity;
  ownerNote: string;
  isShare: boolean;
}

type Errors = Partial<Record<keyof FormValues, string>>;

const NAME_MAX = 255;

const validate = (values: FormValues): Errors => {
  const errors: Errors = {};
  const name = required("tên hướng học")(values.name);
  if (name) errors.name = name;
  else if (values.name.trim().length > NAME_MAX)
    errors.name = `Tên tối đa ${NAME_MAX} ký tự.`;
  const slug = optionalSlug(values.slug);
  if (slug) errors.slug = slug;
  const description = required("mô tả")(values.description);
  if (description) errors.description = description;
  return errors;
};

const DirectionFormModal = ({
  direction,
  onClose,
  onSaved,
}: DirectionFormModalProps) => {
  const creating = !direction;
  const [values, setValues] = useState<FormValues>({
    name: direction?.name ?? "",
    slug: direction?.slug ?? "",
    description: direction?.description ?? "",
    maturity: direction?.maturity ?? "PILOT",
    ownerNote: direction?.ownerNote ?? "",
    isShare: direction?.isShare ?? false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const set =
    <K extends keyof FormValues>(name: K) =>
    (value: FormValues[K]) => {
      setValues((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    };
  const text =
    (name: "name" | "slug" | "description" | "ownerNote") =>
    (event: { target: { value: string } }) =>
      set(name)(event.target.value);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      document.getElementById(`dr-${Object.keys(found)[0]}`)?.focus();
      return;
    }

    const name = values.name.trim();
    const slug = values.slug.trim();
    const description = values.description.trim();
    const ownerNote = values.ownerNote.trim();

    setSaving(true);
    setFormError("");
    try {
      if (direction) {
        // Send only what changed: an empty PATCH is a 400.
        const body: UpdateDirectionRequest = {};
        if (name !== direction.name) body.name = name;
        if (slug && slug !== direction.slug) body.slug = slug;
        if (description !== direction.description)
          body.description = description;
        if (values.maturity !== direction.maturity)
          body.maturity = values.maturity;
        if (ownerNote !== (direction.ownerNote ?? ""))
          body.ownerNote = ownerNote || null;
        if (values.isShare !== direction.isShare) body.isShare = values.isShare;
        if (Object.keys(body).length === 0) {
          onClose();
          return;
        }
        await catalogService.updateDirection(direction.publicId, body);
        onSaved("Đã cập nhật hướng học.");
      } else {
        await catalogService.createDirection({
          name,
          description,
          maturity: values.maturity,
          ...(slug && { slug }),
          ...(ownerNote && { ownerNote }),
          ...(values.isShare && { isShare: true }),
        });
        onSaved("Đã thêm hướng học.");
      }
    } catch (error) {
      const failure = handleApiError(error);
      if (Object.keys(failure.fieldErrors).length > 0) {
        setErrors(failure.fieldErrors as Errors);
      } else if (failure.statusCode === 409 || failure.statusCode === 400) {
        // Duplicate slug, a prerequisite edge broken by isShare, or no slug
        // derivable from the name: the backend wording is safe to show.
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
      title={creating ? "Thêm hướng học" : "Sửa hướng học"}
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
            form="direction-form"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? "Đang lưu…" : "Lưu hướng học"}
          </button>
        </>
      }
    >
      <form
        id="direction-form"
        className="od-stack"
        onSubmit={onSubmit}
        noValidate
      >
        {formError && (
          <div className="alert alert-danger" role="alert">
            {formError}
          </div>
        )}

        <FormField
          id="dr-name"
          name="name"
          label="Tên hướng học"
          value={values.name}
          onChange={text("name")}
          error={errors.name}
          required
        />
        <FormField
          id="dr-slug"
          name="slug"
          label="Slug"
          value={values.slug}
          onChange={text("slug")}
          error={errors.slug}
          help={
            creating
              ? "Để trống để tạo từ tên, ví dụ: backend_web."
              : "Đổi slug có thể ảnh hưởng tới các liên kết đang dùng."
          }
        />

        <div className="field">
          <label htmlFor="dr-description">
            Mô tả
            <span className="req" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="dr-description"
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

        <div className="field">
          <label htmlFor="dr-maturity">Mức độ hoàn thiện</label>
          <select
            id="dr-maturity"
            className="select"
            value={values.maturity}
            onChange={(e) =>
              set("maturity")(e.target.value as DirectionMaturity)
            }
          >
            {DIRECTION_MATURITIES.map((m) => (
              <option key={m} value={m}>
                {MATURITY_LABELS[m]}
              </option>
            ))}
          </select>
          <p className="help">
            Đầy đủ: đồ thị kỹ năng đã hoàn chỉnh. Thử nghiệm: vẫn đang bổ sung.
          </p>
        </div>

        <div className="field">
          <label htmlFor="dr-ownerNote">Ghi chú người phụ trách</label>
          <textarea
            id="dr-ownerNote"
            className="textarea"
            value={values.ownerNote}
            onChange={text("ownerNote")}
          />
        </div>

        <label className="check-row">
          <input
            type="checkbox"
            checked={values.isShare}
            onChange={(e) => set("isShare")(e.target.checked)}
          />
          <span>
            <strong>Hướng dùng chung</strong>
            <span className="check-meta">
              Kỹ năng trong hướng này có thể làm điều kiện tiên quyết cho mọi
              hướng khác (ví dụ Git). Bỏ chọn sẽ bị từ chối nếu còn cạnh tiên
              quyết đang dựa vào nó.
            </span>
          </span>
        </label>
      </form>
    </Modal>
  );
};

export default DirectionFormModal;
