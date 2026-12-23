import { useState } from "react";
import type { ChangeEvent, HTMLInputTypeAttribute } from "react";

import { cx } from "../../shared/cx";
import Icon from "../Icon";

interface FormFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
  error?: string;
  help?: string;
  type?: HTMLInputTypeAttribute;
  required?: boolean;
  autoComplete?: string;
  inputMode?: "email" | "numeric" | "text";
  maxLength?: number;
  /** Extra class on the <input>, e.g. "input-otp" for a code. */
  inputClassName?: string;
}

const EYE = (
  <>
    <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </>
);
const EYE_OFF = (
  <>
    <path d="M3 3l18 18" />
    <path d="M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 7.6C3.9 9.3 2 12 2 12s3.5 6.5 10 6.5c1.4 0 2.7-.3 3.8-.8" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </>
);

/** Label + input + help + error text, as the design's field() helper. */
const FormField = ({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  error = "",
  help,
  type = "text",
  required = false,
  autoComplete,
  inputMode,
  maxLength,
  inputClassName,
}: FormFieldProps) => {
  // A password field gets a button that shows or hides what was typed.
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";

  const input = (
    <input
      className={cx("input", inputClassName)}
      id={id}
      name={name}
      type={isPassword && shown ? "text" : type}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      aria-required={required || undefined}
      aria-invalid={error ? "true" : "false"}
      aria-describedby={`${help ? `${id}-help ` : ""}${id}-err`}
      autoComplete={autoComplete}
      inputMode={inputMode}
      maxLength={maxLength}
    />
  );

  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="req" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {isPassword ? (
        <div className="pw-wrap">
          {input}
          <button
            type="button"
            className="pw-toggle"
            aria-label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            aria-pressed={shown}
            onClick={() => setShown((v) => !v)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {shown ? EYE_OFF : EYE}
            </svg>
          </button>
        </div>
      ) : (
        input
      )}
      {help && (
        <p className="help" id={`${id}-help`}>
          {help}
        </p>
      )}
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

export default FormField;
