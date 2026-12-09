import type { NormalizedApiError } from "../types/commonTypes";
import type {
  InsufficientTimeDetails,
  ReduceTarget,
} from "../types/roadmapTypes";
import { toUserMessage } from "./apiErrorMessages";

/** Which 400 the backend gave for POST /roadmap/generate, so the screen can pick the right call to action. */
export type RoadmapGenerateErrorKind =
  "NO_TARGET" | "NO_ASSESSMENT" | "NOTHING_TO_LEARN";

/** Which call failed; a few statuses (404, 409, 429) mean different things per call. */
export type RoadmapErrorContext = "generate" | "itemStatus" | "load";

// A Map, not an object literal: the key is the backend's message, and a
// message such as "constructor" must not hit an inherited member.
const BAD_REQUEST_KINDS = new Map<string, RoadmapGenerateErrorKind>([
  ["Choose at least one target skill before generating a roadmap", "NO_TARGET"],
  ["Complete the assessment before generating a roadmap", "NO_ASSESSMENT"],
  ["There is nothing left to learn", "NOTHING_TO_LEARN"],
]);

const KIND_MESSAGES: Record<RoadmapGenerateErrorKind, string> = {
  NO_TARGET:
    "Bạn chưa chọn kỹ năng mục tiêu nào. Hãy chọn ít nhất một kỹ năng để chúng mình xếp lộ trình.",
  NO_ASSESSMENT:
    "Bạn cần làm bài đánh giá đầu vào trước để chúng mình biết bạn đã nắm những gì.",
  NOTHING_TO_LEARN:
    "Bạn đã nắm hết các kỹ năng trong mục tiêu hiện tại, nên chưa có gì cần xếp thêm. Bạn có thể chọn thêm mục tiêu mới.",
};

/** Neutral sentence when no Vietnamese translation of the error is known. */
const FALLBACK_MESSAGES: Record<RoadmapErrorContext, string> = {
  generate: "Chưa tạo được lộ trình lúc này. Bạn thử lại sau ít phút nhé.",
  itemStatus: "Chưa lưu được trạng thái mục học. Bạn thử lại sau nhé.",
  load: "Chưa tải được lộ trình. Bạn thử lại sau ít phút nhé.",
};

// Stable codes the backend sends on these 400s (PathWise-BE roadmap module).
const BAD_REQUEST_CODES = new Map<string, RoadmapGenerateErrorKind>([
  ["NO_TARGET_SKILL", "NO_TARGET"],
  ["NO_ASSESSMENT", "NO_ASSESSMENT"],
  ["NOTHING_TO_LEARN", "NOTHING_TO_LEARN"],
]);

/**
 * The distinct generate-time 400, or `null` for any other error. Branches on
 * the backend's `code`; the exact English message is only a fallback for a
 * backend that still answers with the generic BAD_REQUEST code.
 */
export const readRoadmapGenerateErrorKind = (
  error: NormalizedApiError,
): RoadmapGenerateErrorKind | null => {
  if (error.statusCode !== 400) return null;
  return (
    BAD_REQUEST_CODES.get(error.code) ??
    BAD_REQUEST_KINDS.get(error.message) ??
    null
  );
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const toReduceTarget = (value: unknown): ReduceTarget | null => {
  if (!isRecord(value)) return null;
  const { publicId, name, savedMinutes } = value;
  if (typeof publicId !== "string" || typeof name !== "string") return null;
  if (!isCount(savedMinutes)) return null;
  return { publicId, name, savedMinutes };
};

/**
 * Typed `details` of a 422 INSUFFICIENT_TIME, or `null` for any other error or
 * when the payload does not have the expected shape (it arrives as `unknown`).
 */
export const readInsufficientTime = (
  error: NormalizedApiError,
): InsufficientTimeDetails | null => {
  if (error.statusCode !== 422 || error.code !== "INSUFFICIENT_TIME") {
    return null;
  }
  const details = error.details;
  if (!isRecord(details)) return null;
  const { requiredWeeks, availableWeeks, suggestions } = details;
  if (!isCount(requiredWeeks) || !isCount(availableWeeks)) return null;
  if (!isRecord(suggestions)) return null;
  const { minHoursPerWeek, reduceTargets } = suggestions;
  if (minHoursPerWeek !== null && !isCount(minHoursPerWeek)) return null;
  if (!Array.isArray(reduceTargets)) return null;

  const targets: ReduceTarget[] = [];
  for (const entry of reduceTargets) {
    const target = toReduceTarget(entry);
    if (!target) return null;
    targets.push(target);
  }
  return {
    requiredWeeks,
    availableWeeks,
    suggestions: { minHoursPerWeek, reduceTargets: targets },
  };
};

/**
 * Vietnamese sentence for a failed roadmap call; falls back to
 * `toUserMessage`. 422 INSUFFICIENT_TIME is not covered here: the screen reads
 * it with `readInsufficientTime` and shows the suggestions instead.
 */
export const toRoadmapMessage = (
  error: NormalizedApiError,
  context: RoadmapErrorContext = "generate",
): string => {
  if (context === "generate") {
    const kind = readRoadmapGenerateErrorKind(error);
    if (kind) return KIND_MESSAGES[kind];
    if (error.statusCode === 404) {
      return "Bạn chưa có hồ sơ học tập. Hãy tạo hồ sơ trước để chúng mình xếp lộ trình cho bạn.";
    }
    if (error.statusCode === 429) {
      return "Bạn đã dùng hết 3 lượt tạo lộ trình trong hôm nay. Lượt mới sẽ có lại vào nửa đêm giờ Việt Nam.";
    }
    if (error.statusCode === 409) {
      return "Vừa có lượt tạo lộ trình khác, hãy thử lại sau ít giây.";
    }
  }
  if (context === "itemStatus" && error.statusCode === 409) {
    return "Lộ trình này đã được thay bằng bản mới, hãy tải lại để xem bản hiện tại.";
  }
  const message = toUserMessage(error);
  // toUserMessage falls back to the backend's own (English) message; never
  // show that raw text on the roadmap screen.
  return message === error.message ? FALLBACK_MESSAGES[context] : message;
};
