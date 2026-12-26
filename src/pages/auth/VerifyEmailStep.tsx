import { useRef, useState } from "react";
import type { ReactNode } from "react";

import OtpField from "../../components/form/OtpField";
import type { OtpCheck, OtpFieldHandle } from "../../components/form/OtpField";
import { useCountdown } from "../../hooks/useCountdown";
import { authService } from "../../services/authService";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { handleApiError } from "../../shared/handleApiError";

/** The backend sends at most one code per this many seconds. */
export const RESEND_COOLDOWN_SECONDS = 60;
/** The backend voids a code after 5 wrong tries; hint before that. */
const HINT_AFTER_WRONG_ATTEMPTS = 3;

interface VerifyEmailStepProps {
  /** Email or username of the account. */
  identifier: string;
  /** Seconds before "resend" opens; 0 when no code was just sent. */
  initialCooldown: number;
  description: ReactNode;
  /** Way out of this step, shown under the resend button. */
  back: ReactNode;
  onVerified: () => void;
}

/**
 * The 6-digit code from the email: POST /api/auth/verify-email, and
 * /api/auth/resend-verification for a new one.
 */
const VerifyEmailStep = ({
  identifier,
  initialCooldown,
  description,
  back,
  onVerified,
}: VerifyEmailStepProps) => {
  const field = useRef<OtpFieldHandle>(null);
  const { remaining, start } = useCountdown(initialCooldown);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [wrongAttempts, setWrongAttempts] = useState(0);

  const verify = async (code: string): Promise<OtpCheck> => {
    try {
      await authService.verifyEmail(identifier, code);
      return { ok: true };
    } catch (error) {
      const apiError = handleApiError(error);
      const wrong = apiError.message === "Invalid or expired verification code";
      if (wrong) {
        setWrongAttempts((count) => count + 1);
        setNotice("");
      }
      return {
        ok: false,
        reason: wrong ? "wrong" : "failed",
        message: toUserMessage(apiError),
      };
    }
  };

  const resend = async () => {
    setSending(true);
    setNotice("");
    try {
      await authService.resendVerification(identifier);
      // The answer is the same whether or not a mail went out.
      setNotice(
        "Đã yêu cầu mã mới, hãy dùng mã trong thư mới nhất. Mỗi giờ gửi tối đa 5 mã.",
      );
      setWrongAttempts(0);
      start(RESEND_COOLDOWN_SECONDS);
      field.current?.reset();
    } catch (error) {
      setNotice(toUserMessage(handleApiError(error)));
    } finally {
      setSending(false);
    }
  };

  return (
    <OtpField
      ref={field}
      title="Xác minh email"
      okTitle="Email đã xác minh"
      description={description}
      okText="Đang đưa bạn vào PathWise."
      onVerify={verify}
      onVerified={onVerified}
      footer={
        <div className="sg-resend">
          <p>Mã có hiệu lực 10 phút. Có thể dán cả 6 số.</p>
          <p role="status">
            {notice ||
              (wrongAttempts >= HINT_AFTER_WRONG_ATTEMPTS
                ? "Nhập sai nhiều lần? Mã bị huỷ sau 5 lần sai, hãy gửi mã mới."
                : "")}
          </p>
          <button
            type="button"
            className="link-btn"
            disabled={remaining > 0 || sending}
            onClick={resend}
          >
            {remaining > 0 ? `Gửi lại mã sau ${remaining} giây` : "Gửi lại mã"}
          </button>
          <p>{back}</p>
        </div>
      }
    />
  );
};

export default VerifyEmailStep;
