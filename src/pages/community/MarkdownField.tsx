import { useState } from "react";
import type { ChangeEvent } from "react";
import Markdown from "react-markdown";

import Icon from "../../components/Icon";
import { cx } from "../../shared/cx";

interface MarkdownFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: () => void;
  error?: string;
  /** Character limit shown as a counter. */
  max: number;
  required?: boolean;
}

/** A textarea with a Markdown preview (react-markdown never renders raw HTML). */
const MarkdownField = ({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  error = "",
  max,
  required = false,
}: MarkdownFieldProps) => {
  const [preview, setPreview] = useState(false);
  return (
    <div className="field">
      <div className="ac-label-row">
        <label htmlFor={id}>
          {label}
          {required && (
            <span className="req" aria-hidden="true">
              *
            </span>
          )}
        </label>
        <div className="pr-tabs" role="group" aria-label={`Chế độ ${label}`}>
          <button
            type="button"
            className={cx("pr-tab", !preview && "is-on")}
            aria-pressed={!preview}
            onClick={() => setPreview(false)}
          >
            Soạn
          </button>
          <button
            type="button"
            className={cx("pr-tab", preview && "is-on")}
            aria-pressed={preview}
            onClick={() => setPreview(true)}
          >
            Xem trước
          </button>
        </div>
      </div>
      {preview ? (
        <div className="pr-statement cm-preview" aria-live="polite">
          {value.trim() ? (
            <Markdown>{value}</Markdown>
          ) : (
            <p className="muted">Chưa có gì để xem trước.</p>
          )}
        </div>
      ) : (
        <textarea
          id={id}
          name={name}
          className="textarea cm-textarea"
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          aria-required={required || undefined}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={`${id}-err`}
        />
      )}
      <p className="cm-count num" aria-hidden="true">
        {value.length.toLocaleString("vi-VN")}/{max.toLocaleString("vi-VN")}
      </p>
      <p className="error-text" id={`${id}-err`} hidden={!error}>
        {error && (
          <>
            <Icon name="alert" />
            <span>{error}</span>
          </>
        )}
      </p>
    </div>
  );
};

export default MarkdownField;
