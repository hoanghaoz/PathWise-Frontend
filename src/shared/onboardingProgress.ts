import { deadline, hoursPerWeek } from "./validators";

export const ONBOARDING_LEGS = [
  "Thời gian học",
  "Hướng học",
  "Kỹ năng mục tiêu",
  "Kỹ năng đã biết",
] as const;

interface LegInput {
  deadline: string;
  hoursPerWeek: string;
  directionId: string;
  targetCount: number;
  knownCount: number;
}

const CHEERS = [
  "Bắt đầu từ chặng đầu nhé: cho PathWise biết thời gian của bạn.",
  "Tốt rồi. Giờ chọn hướng bạn muốn đi.",
  "Gần tới rồi. Chọn kỹ năng bạn muốn đạt.",
  "Mục tiêu đã rõ. Đánh dấu kỹ năng đã biết nếu có, rồi lưu hồ sơ.",
  "Đã đủ bốn chặng. Lưu hồ sơ để PathWise chuẩn bị lộ trình.",
];

/**
 * Which of the four onboarding chặng are filled in, derived from the form
 * state (no extra state). The fourth is optional, so it is current once the
 * first three are done.
 */
export function onboardingProgress(input: LegInput) {
  const done = [
    deadline(input.deadline) === "" && hoursPerWeek(input.hoursPerWeek) === "",
    input.directionId !== "",
    input.targetCount > 0,
    input.knownCount > 0,
  ];
  const firstOpen = done.slice(0, 3).indexOf(false);
  const current = firstOpen === -1 ? 3 : firstOpen;
  const cheer = CHEERS[firstOpen === -1 ? (done[3] ? 4 : 3) : firstOpen];
  return { done, current, cheer };
}
