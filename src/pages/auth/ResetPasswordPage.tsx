import { Link, useLocation, useNavigate } from "react-router-dom";

import FormAlert from "../../components/form/FormAlert";
import FormField from "../../components/form/FormField";
import ResendCodeButton from "../../components/form/ResendCodeButton";
import SubmitButton from "../../components/form/SubmitButton";
import AuthLayout from "../../components/layout/AuthLayout";
import { useAuth } from "../../contexts/useAuth";
import { useToast } from "../../contexts/useToast";
import { useForm } from "../../hooks/useForm";
import { usePageTitle } from "../../hooks/usePageTitle";
import { authService } from "../../services/authService";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { handleApiError } from "../../shared/handleApiError";
import { ROUTES } from "../../shared/routes";
import {
  OTP_LENGTH,
  PASSWORD_HELP,
  email,
  matches,
  newPassword,
  otpCode,
} from "../../shared/validators";

const WRONG_CODE = "Invalid or expired verification code";

/**
 * Second step of "forgot password": the email (from the navigation state, or
 * typed when the page was opened directly), the mailed code and the new
 * password go to POST /api/auth/reset-password.
 */
const ResetPasswordPage = () => {
  usePageTitle("Đặt lại mật khẩu");
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const knownEmail =
    (useLocation().state as { email?: string } | null)?.email ?? "";
  const form = useForm({
    idPrefix: "rp",
    initial: { email: knownEmail, otp: "", newPassword: "", confirm: "" },
    rules: {
      email,
      otp: otpCode,
      newPassword: newPassword("mật khẩu mới"),
      confirm: (value, all) => matches(() => all.newPassword)(value),
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await authService.resetPassword({
        email: values.email.trim(),
        otp: values.otp.trim(),
        newPassword: values.newPassword,
      });
      // The backend just revoked every session of this account.
      if (user) await logout();
      showToast("Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.");
      navigate(ROUTES.login, { replace: true });
    } catch (error) {
      const apiError = handleApiError(error);
      if (apiError.message === WRONG_CODE) {
        form.setErrors({ otp: toUserMessage(apiError) });
        document.getElementById("rp-otp")?.focus();
        return;
      }
      form.applyServerErrors(apiError.fieldErrors);
      form.setFormError(toUserMessage(apiError));
    }
  });

  return (
    <AuthLayout
      title="Đặt lại mật khẩu"
      lead={
        knownEmail
          ? `Nếu ${knownEmail} đã đăng ký, mã ${OTP_LENGTH} số đã được gửi tới đó. Mã có hiệu lực trong 10 phút.`
          : `Nhập email, mã ${OTP_LENGTH} số trong email và mật khẩu mới.`
      }
    >
      <form className="form-stack" noValidate onSubmit={onSubmit}>
        <FormAlert issues={form.issues} formError={form.formError} />
        {!knownEmail && (
          <FormField
            {...form.field("email")}
            label="Email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
          />
        )}
        <FormField
          {...form.field("otp")}
          label="Mã xác nhận"
          required
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={OTP_LENGTH}
          inputClassName="input-otp"
        />
        <FormField
          {...form.field("newPassword")}
          label="Mật khẩu mới"
          type="password"
          required
          autoComplete="new-password"
          help={PASSWORD_HELP}
        />
        <FormField
          {...form.field("confirm")}
          label="Nhập lại mật khẩu mới"
          type="password"
          required
          autoComplete="new-password"
        />
        <SubmitButton loading={form.submitting} loadingText="Đang lưu…" block>
          Đặt lại mật khẩu
        </SubmitButton>
        <div className="otp-actions">
          <ResendCodeButton
            send={() => authService.forgotPassword(form.values.email.trim())}
            disabled={email(form.values.email) !== ""}
          />
          <Link to={ROUTES.login}>Quay lại đăng nhập</Link>
        </div>
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
