import { useState } from "react";
import { Link } from "react-router-dom";

import FormAlert from "../../components/form/FormAlert";
import FormField from "../../components/form/FormField";
import SubmitButton from "../../components/form/SubmitButton";
import AuthLayout from "../../components/layout/AuthLayout";
import { useAuth } from "../../contexts/useAuth";
import { useToast } from "../../contexts/useToast";
import { useForm } from "../../hooks/useForm";
import { usePageTitle } from "../../hooks/usePageTitle";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { handleApiError } from "../../shared/handleApiError";
import { ROUTES } from "../../shared/routes";
import { required } from "../../shared/validators";
import VerifyEmailStep from "./VerifyEmailStep";

/**
 * POST /api/auth/login. On success GuestOnly redirects to the app. An account
 * that is not verified yet goes to the 6-digit code step first.
 */
const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  // Kept in memory only, to log in once the code is accepted.
  const [unverified, setUnverified] = useState<{
    identifier: string;
    password: string;
  } | null>(null);
  usePageTitle(unverified ? "Xác minh email" : "Đăng nhập");
  const form = useForm({
    idPrefix: "lg",
    initial: { identifier: "", password: "" },
    rules: {
      identifier: required("email hoặc tên đăng nhập"),
      password: required("mật khẩu"),
    },
  });

  const onSubmit = form.handleSubmit(async ({ identifier, password }) => {
    try {
      await login({ identifier: identifier.trim(), password });
    } catch (error) {
      const apiError = handleApiError(error);
      if (apiError.code === "EMAIL_NOT_VERIFIED") {
        setUnverified({ identifier: identifier.trim(), password });
        return;
      }
      form.applyServerErrors(apiError.fieldErrors);
      form.setFormError(toUserMessage(apiError));
    }
  });

  const enter = async () => {
    if (!unverified) return;
    try {
      await login(unverified);
    } catch {
      // Verified; only the automatic login failed (e.g. rate limit).
      showToast("Email đã được xác minh. Hãy đăng nhập để tiếp tục.");
      setUnverified(null);
    }
  };

  if (unverified) {
    return (
      <AuthLayout>
        <VerifyEmailStep
          identifier={unverified.identifier}
          initialCooldown={0}
          description={
            <>
              Tài khoản <b>{unverified.identifier}</b> chưa được xác minh. Nhập
              mã 6 số trong email, hoặc gửi mã mới nếu mã đã hết hạn.
            </>
          }
          back={
            <button
              type="button"
              className="link-btn"
              onClick={() => setUnverified(null)}
            >
              Quay lại đăng nhập
            </button>
          }
          onVerified={enter}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Chào mừng trở lại"
      lead="Nhập email hoặc tên đăng nhập và mật khẩu để tiếp tục lộ trình học của bạn."
      withTabs
    >
      <form className="form-stack" noValidate onSubmit={onSubmit}>
        <FormAlert issues={form.issues} formError={form.formError} />
        <FormField
          {...form.field("identifier")}
          label="Email hoặc tên đăng nhập"
          required
          autoComplete="username"
        />
        <FormField
          {...form.field("password")}
          label="Mật khẩu"
          type="password"
          required
          autoComplete="current-password"
        />
        <p className="small">
          <Link to={ROUTES.forgotPassword}>Quên mật khẩu?</Link>
        </p>
        <SubmitButton
          loading={form.submitting}
          loadingText="Đang đăng nhập…"
          block
        >
          Đăng nhập
        </SubmitButton>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
