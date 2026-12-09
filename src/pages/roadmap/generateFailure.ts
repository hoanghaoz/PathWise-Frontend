import {
  readInsufficientTime,
  readRoadmapGenerateErrorKind,
  toRoadmapMessage,
} from "../../shared/roadmapErrors";
import { ROUTES } from "../../shared/routes";
import type { NormalizedApiError } from "../../types/commonTypes";
import type { InsufficientTimeDetails } from "../../types/roadmapTypes";

/** Why POST /roadmap/generate did not give a roadmap, ready to display. */
export type GenerateFailure =
  | { kind: "time"; details: InsufficientTimeDetails }
  | {
      kind: "message";
      /** "info": nothing went wrong (e.g. nothing left to learn). */
      tone: "info" | "warn" | "danger";
      title: string;
      message: string;
      link?: { to: string; label: string };
      /** Same request may work if sent again (409, network, 5xx). */
      canRetry: boolean;
    };

export const toGenerateFailure = (
  error: NormalizedApiError,
): GenerateFailure => {
  const details = readInsufficientTime(error);
  if (details) return { kind: "time", details };

  const message = toRoadmapMessage(error, "generate");
  const base = { kind: "message" as const, message, canRetry: false };

  switch (readRoadmapGenerateErrorKind(error)) {
    case "NO_ASSESSMENT":
      return {
        ...base,
        tone: "warn",
        title: "Cần làm quiz đầu vào trước",
        link: { to: ROUTES.assessment, label: "Làm quiz đầu vào" },
      };
    case "NO_TARGET":
      return {
        ...base,
        tone: "warn",
        title: "Bạn chưa chọn kỹ năng mục tiêu",
        link: { to: ROUTES.profile, label: "Chọn kỹ năng mục tiêu" },
      };
    case "NOTHING_TO_LEARN":
      return {
        ...base,
        tone: "info",
        title: "Bạn đã nắm hết các kỹ năng mục tiêu",
        link: { to: ROUTES.profile, label: "Chọn thêm mục tiêu" },
      };
    case null:
      break;
  }

  if (error.statusCode === 404) {
    return {
      ...base,
      tone: "warn",
      title: "Chưa có hồ sơ học tập",
      link: { to: ROUTES.onboarding, label: "Tạo hồ sơ học tập" },
    };
  }
  if (error.statusCode === 429) {
    return { ...base, tone: "warn", title: "Hết lượt tạo hôm nay" };
  }
  return {
    ...base,
    tone: error.statusCode === 409 ? "warn" : "danger",
    title: "Chưa tạo được lộ trình",
    canRetry:
      error.statusCode === 409 ||
      error.statusCode === 0 ||
      error.statusCode >= 500,
  };
};
