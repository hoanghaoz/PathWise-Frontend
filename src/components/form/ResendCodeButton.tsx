import { useState } from "react";

import { useCountdown } from "../../hooks/useCountdown";
import { useToast } from "../../contexts/useToast";
import { toUserMessage } from "../../shared/apiErrorMessages";
import { handleApiError } from "../../shared/handleApiError";
import { retryAfterSeconds } from "../../shared/retryAfter";

/** The backend lets a new code go out once a minute. */
const RESEND_SECONDS = 60;

interface ResendCodeButtonProps {
  /** Asks the backend for a new code; throws an AxiosError when it fails. */
  send: () => Promise<void>;
  /** Label while sending is possible. */
  label?: string;
  /** Seconds to wait before the first send: 60 right after a code went out, 0 if none was sent yet. */
  initialSeconds?: number;
  disabled?: boolean;
}

/** "Gửi lại mã" with the wait counted down, so a click is never refused. */
const ResendCodeButton = ({
  send,
  label = "Gửi lại mã",
  initialSeconds = RESEND_SECONDS,
  disabled = false,
}: ResendCodeButtonProps) => {
  const { seconds, start } = useCountdown(initialSeconds);
  const { showToast } = useToast();
  const [sending, setSending] = useState(false);

  const onClick = async () => {
    setSending(true);
    try {
      await send();
      start(RESEND_SECONDS);
      showToast("Đã gửi mã. Hãy kiểm tra hộp thư của bạn.");
    } catch (error) {
      const apiError = handleApiError(error);
      const wait = retryAfterSeconds(apiError);
      if (apiError.statusCode === 429 && wait) start(wait);
      showToast(toUserMessage(apiError), "warn");
    } finally {
      setSending(false);
    }
  };

  const waiting = seconds > 0;
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      disabled={disabled || sending || waiting}
      onClick={onClick}
    >
      {sending ? "Đang gửi…" : waiting ? `${label} sau ${seconds}s` : label}
    </button>
  );
};

export default ResendCodeButton;
