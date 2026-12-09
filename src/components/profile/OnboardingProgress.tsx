import { ONBOARDING_LEGS } from "../../shared/onboardingProgress";
import { JourneyPath } from "../journey/JourneyPath";
import type { JourneyStop } from "../journey/JourneyPath";

/** Compact "Chặng n/4" header over the four onboarding steps. */
const OnboardingProgress = ({
  done,
  current,
}: {
  done: boolean[];
  current: number;
}) => {
  const stops: JourneyStop[] = ONBOARDING_LEGS.map((label, i) => {
    const isDone = done[i];
    const isCurrent = !isDone && i === current;
    return {
      id: `leg-${i + 1}`,
      label,
      state: isDone ? "done" : isCurrent ? "current" : "locked",
      stateLabel: isDone ? "Xong" : isCurrent ? "Đang làm" : "Chưa làm",
      // Done keeps the check icon; the rest show their number.
      marker: isDone ? undefined : String(i + 1),
    };
  });

  return (
    <section className="ob-progress" aria-labelledby="ob-progress-h">
      <p id="ob-progress-h" className="ob-progress-title">
        <strong>
          Chặng {current + 1}/{ONBOARDING_LEGS.length}
        </strong>{" "}
        · {ONBOARDING_LEGS[current]}
      </p>
      <JourneyPath
        className="ob-path"
        stops={stops}
        aria-label="Bốn chặng của hồ sơ học tập"
      />
    </section>
  );
};

export default OnboardingProgress;
