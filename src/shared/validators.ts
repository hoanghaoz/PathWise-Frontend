// Client-side rules mirror PathWise-BE auth DTOs (auth.request.dto.ts) so most
// mistakes are caught before a request. Messages follow the design's copy.
// Each validator returns "" when the value is valid.

export type Validator = (value: string) => string;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME = /^[A-Za-z0-9_.]+$/;
const PASSWORD_POLICY = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;
export const PASSWORD_MAX_LENGTH = 72;

export const PASSWORD_HELP =
  "Ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.";

export const required =
  (label: string): Validator =>
  (value) =>
    value.trim() ? "" : `Vui lòng nhập ${label}.`;

export const email: Validator = (value) => {
  const v = value.trim();
  if (!v) return "Vui lòng nhập email.";
  if (v.length > 255) return "Email tối đa 255 ký tự.";
  if (!EMAIL.test(v)) {
    return "Email chưa đúng định dạng, ví dụ: ten@truong.edu.vn.";
  }
  return "";
};

export const username: Validator = (value) => {
  const v = value.trim();
  if (!v) return "Vui lòng nhập tên đăng nhập.";
  if (v.length < 3) return "Tên đăng nhập cần ít nhất 3 ký tự.";
  if (v.length > 50) return "Tên đăng nhập tối đa 50 ký tự.";
  if (!USERNAME.test(v)) {
    return "Tên đăng nhập chỉ gồm chữ không dấu, số, dấu gạch dưới (_) và dấu chấm (.).";
  }
  return "";
};

/** For a password the user chooses (register, reset, change). */
export const newPassword =
  (label = "mật khẩu"): Validator =>
  (value) => {
    if (!value) return `Vui lòng nhập ${label}.`;
    if (value.length < 8) return "Mật khẩu cần ít nhất 8 ký tự.";
    if (value.length > PASSWORD_MAX_LENGTH) {
      return `Mật khẩu tối đa ${PASSWORD_MAX_LENGTH} ký tự.`;
    }
    if (!PASSWORD_POLICY.test(value)) {
      return "Mật khẩu cần có chữ hoa, chữ thường, số và ký tự đặc biệt.";
    }
    return "";
  };

/** The six-digit code mailed to the user (register, reset, change password). */
export const OTP_LENGTH = 6;

export const otpCode: Validator = (value) => {
  const v = value.trim();
  if (!v) return "Vui lòng nhập mã xác nhận.";
  if (!/^\d+$/.test(v)) return "Mã xác nhận chỉ gồm chữ số.";
  if (v.length !== OTP_LENGTH) return `Mã xác nhận gồm ${OTP_LENGTH} chữ số.`;
  return "";
};

/** Mirrors the backend: YYYY-MM-DD and a date that exists (no 2030-02-31). */
export const deadline: Validator = (value) => {
  const v = value.trim();
  if (!v) return "Vui lòng chọn hạn hoàn thành.";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!match) return "Hạn hoàn thành cần có dạng năm-tháng-ngày.";
  const [year, month, day] = [+match[1], +match[2], +match[3]];
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
  return real ? "" : "Ngày này không tồn tại.";
};

export const HOURS_PER_WEEK_MIN = 1;
export const HOURS_PER_WEEK_MAX = 60;

export const hoursPerWeek: Validator = (value) => {
  const v = value.trim();
  if (!v) return "Vui lòng nhập số giờ học mỗi tuần.";
  if (!/^\d+$/.test(v)) return "Số giờ học mỗi tuần phải là số nguyên.";
  const n = Number(v);
  if (n < HOURS_PER_WEEK_MIN || n > HOURS_PER_WEEK_MAX) {
    return `Số giờ học mỗi tuần từ ${HOURS_PER_WEEK_MIN} đến ${HOURS_PER_WEEK_MAX}.`;
  }
  return "";
};

export const matches =
  (getOther: () => string, label = "mật khẩu nhập lại"): Validator =>
  (value) => {
    if (!value) return `Vui lòng nhập ${label}.`;
    return value === getOther() ? "" : "Mật khẩu nhập lại chưa khớp.";
  };

// Catalog (admin directions / skills): mirrors catalog.request.dto.ts.
const SLUG = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

/** Optional slug: empty is fine (the backend derives it from the name). */
export const optionalSlug: Validator = (value) => {
  const v = value.trim();
  if (!v) return "";
  if (v.length > 255) return "Slug tối đa 255 ký tự.";
  if (!SLUG.test(v)) {
    return "Slug gồm chữ thường không dấu và số, nối bằng dấu gạch dưới (_), ví dụ: backend_web.";
  }
  return "";
};

/** Whole number in [min, max], e.g. skill difficulty 1-5 or hours 1-500. */
export const intInRange =
  (label: string, min: number, max: number): Validator =>
  (value) => {
    const v = value.trim();
    if (!v) return `Vui lòng nhập ${label}.`;
    if (!/^\d+$/.test(v) || Number(v) < min || Number(v) > max) {
      return `${label[0].toUpperCase()}${label.slice(1)} là số nguyên từ ${min} đến ${max}.`;
    }
    return "";
  };

const KEBAB_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Required kebab-case slug, e.g. sum-of-two-numbers (exercise slugs). */
export const kebabSlug: Validator = (value) => {
  const v = value.trim();
  if (!v) return "Vui lòng nhập slug.";
  if (v.length > 255) return "Slug tối đa 255 ký tự.";
  if (!KEBAB_SLUG.test(v)) {
    return "Slug gồm chữ thường không dấu và số, nối bằng dấu gạch ngang (-), ví dụ: sum-of-two-numbers.";
  }
  return "";
};

/** At most `max` characters (counted as typed, not trimmed). */
export const maxLength =
  (label: string, max: number): Validator =>
  (value) =>
    value.length > max
      ? `${label[0].toUpperCase()}${label.slice(1)} tối đa ${max} ký tự.`
      : "";

/** Like `intInRange`, but empty is fine. */
export const optionalIntInRange =
  (label: string, min: number, max: number): Validator =>
  (value) =>
    value.trim() ? intInRange(label, min, max)(value) : "";

/** Required text of at most `max` characters (community title and bodies). */
export const requiredText =
  (label: string, max: number): Validator =>
  (value) =>
    required(label)(value) || maxLength(label, max)(value);
