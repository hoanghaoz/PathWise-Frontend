import { useCallback, useEffect, useState } from "react";

/** Seconds left until a moment in time; 0 when the countdown is over. */
export function useCountdown(initialSeconds = 0) {
  const [endsAt, setEndsAt] = useState(() =>
    initialSeconds > 0 ? Date.now() + initialSeconds * 1000 : 0,
  );
  const [remaining, setRemaining] = useState(initialSeconds);

  const start = useCallback((seconds: number) => {
    setEndsAt(Date.now() + seconds * 1000);
    setRemaining(seconds);
  }, []);

  // Counts against the clock, so a throttled background tab stays right.
  useEffect(() => {
    if (!endsAt) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) setEndsAt(0);
    }, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  return { remaining, start };
}
