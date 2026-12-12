import { useEffect, useState } from "react";

import { practiceService } from "../services/practiceService";

// One request per skill per session. A failed request is dropped from the
// cache so the next screen visit asks again.
const known = new Map<string, Promise<boolean>>();

const check = (skillSlug: string): Promise<boolean> => {
  let answer = known.get(skillSlug);
  if (!answer) {
    answer = practiceService.listExercises(skillSlug).then(
      (exercises) => exercises.length > 0,
      () => {
        known.delete(skillSlug);
        return false;
      },
    );
    known.set(skillSlug, answer);
  }
  return answer;
};

/**
 * Whether the skill has practice exercises. `false` until known and when
 * `enabled` is off or the request fails.
 */
export function useHasExercises(skillSlug: string, enabled: boolean): boolean {
  const [result, setResult] = useState<{ slug: string; has: boolean } | null>(
    null,
  );
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void check(skillSlug).then((has) => {
      if (!cancelled) setResult({ slug: skillSlug, has });
    });
    return () => {
      cancelled = true;
    };
  }, [skillSlug, enabled]);
  return enabled && result?.slug === skillSlug && result.has;
}
