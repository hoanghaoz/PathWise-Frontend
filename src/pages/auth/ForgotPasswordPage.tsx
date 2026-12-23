import { Link, useNavigate } from "react-router-dom";

import FormAlert from "../../components/form/FormAlert";
import FormField from "../../components/form/FormField";
import SubmitButton from "../../components/form/SubmitButton";
import AuthLayout from "../../components/layout/AuthLayout";
import { useForm } from "../../hooks/useForm";
import { usePageTitle } from "../../hooks/usePageTitle";
import { authService } from "../../services/authService";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { handleApiError } from "../../shared/handleApiError";
import { ROUTES } from "../../shared/routes";
import { OTP_LENGTH, email } from "../../shared/validators";

/**
 * POST /api/auth/forgot-password. The backend answers the same way whether or
 * not the email exists, so this always goes on to the code screen and never
 * confirms an account.
 */
const ForgotPasswordPage = () => {
  usePageTitle("Quên mật khẩu");
  const navigate = useNavigate();
  const form = useForm({
    idPrefix: "fp",
    initial: { email: "" },
    rules: { email },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const address = values.email.trim();
    try {
      await authService.forgotPassword(address);
    } catch (error) {
      const apiError = handleApiError(error);
      form.applyServerErrors(apiError.fieldErrors);
      form.setFormError(toUserMessage(apiError));
      return;
    }
    navigate(ROUTES.resetPassword, { state: { email: address } });
  });

  return (
    <AuthLayout
      title="Quên mật khẩu"
      lead={`Nhập email đã đăng ký, PathWise sẽ gửi mã ${OTP_LENGTH} số để bạn đặt lại mật khẩu.`}
    >
      <form className="form-stack" noValidate onSubmit={onSubmit}>
        <FormAlert issues={form.issues} formError={form.formError} />
        <FormField
          {...form.field("email")}
          label="Email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
        />
        <SubmitButton loading={form.submitting} loadingText="Đang gửi…" block>
          Gửi mã
        </SubmitButton>
        <p className="small">
          <Link to={ROUTES.login}>Quay lại đăng nhập</Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
