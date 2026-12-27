import { useCallback, useEffect, useState } from "react";

/**
 * A countdown in whole seconds, for "send the code again in 42s".
 * `start(n)` (re)starts it; `seconds` is 0 when it is over.
 */
export function useCountdown(initialSeconds = 0) {
  const [endsAt, setEndsAt] = useState(() =>
    initialSeconds > 0 ? Date.now() + initialSeconds * 1000 : 0,
  );
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt <= Date.now()) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  const start = useCallback((seconds: number) => {
    const current = Date.now();
    setNow(current);
    setEndsAt(current + seconds * 1000);
  }, []);

  return { seconds: Math.max(0, Math.ceil((endsAt - now) / 1000)), start };
}
