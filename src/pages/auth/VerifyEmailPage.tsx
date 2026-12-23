import { Link, useLocation } from "react-router-dom";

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
import { OTP_LENGTH, email, otpCode } from "../../shared/validators";

const WRONG_CODE = "Invalid or expired verification code";

/**
 * POST /api/auth/verify-email. Reached from register (the email is passed in
 * the navigation state) or from a login that answered "Email is not verified"
 * (a username login does not know the email, so it is asked for). On success
 * GuestOnly redirects to the app, as after a login.
 */
const VerifyEmailPage = () => {
  usePageTitle("Xác nhận email");
  const { verifyEmail } = useAuth();
  const { showToast } = useToast();
  const knownEmail =
    (useLocation().state as { email?: string } | null)?.email ?? "";
  const form = useForm({
    idPrefix: "ve",
    initial: { email: knownEmail, otp: "" },
    rules: { email, otp: otpCode },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await verifyEmail({ email: values.email.trim(), otp: values.otp.trim() });
      showToast("Đã xác nhận email. Chào mừng bạn đến với PathWise!");
    } catch (error) {
      const apiError = handleApiError(error);
      if (apiError.message === WRONG_CODE) {
        form.setErrors({ otp: toUserMessage(apiError) });
        document.getElementById("ve-otp")?.focus();
        return;
      }
      form.applyServerErrors(apiError.fieldErrors);
      form.setFormError(toUserMessage(apiError));
    }
  });

  return (
    <AuthLayout
      title="Xác nhận email"
      lead={
        knownEmail
          ? `Mã ${OTP_LENGTH} số đã được gửi tới ${knownEmail}. Mã có hiệu lực trong 10 phút.`
          : `Nhập email đã đăng ký và mã ${OTP_LENGTH} số trong email chúng tôi đã gửi.`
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
        <SubmitButton
          loading={form.submitting}
          loadingText="Đang xác nhận…"
          block
        >
          Xác nhận
        </SubmitButton>
        <div className="otp-actions">
          <ResendCodeButton
            send={() =>
              authService.resendVerification(form.values.email.trim())
            }
            disabled={email(form.values.email) !== ""}
          />
          <Link to={ROUTES.login}>Quay lại đăng nhập</Link>
        </div>
      </form>
    </AuthLayout>
  );
};

export default VerifyEmailPage;
