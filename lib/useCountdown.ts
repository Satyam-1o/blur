"use client";

import { useEffect, useRef, useState } from "react";

interface Timing {
  duration: number;
  remaining: number;
  key: unknown;
}

/**
 * Timestamp-based countdown. Uses requestAnimationFrame for a smooth bar but
 * derives remaining time from wall-clock timestamps, so throttled tabs do not
 * drift. `onExpire` fires at most once per run. Pass a `resetKey` that changes
 * per round so consecutive rounds with the same duration still restart.
 */
export function useCountdown(
  durationMs: number,
  active: boolean,
  onExpire: () => void,
  resetKey: unknown = 0,
) {
  const [timing, setTiming] = useState<Timing>({
    duration: durationMs,
    remaining: durationMs,
    key: resetKey,
  });
  const expireRef = useRef(onExpire);

  useEffect(() => {
    expireRef.current = onExpire;
  });

  // Reset when the round length or the round itself changes, during render
  // (the supported way to adjust state when a prop changes).
  if (timing.duration !== durationMs || timing.key !== resetKey) {
    setTiming({ duration: durationMs, remaining: durationMs, key: resetKey });
  }

  const stale = timing.duration !== durationMs || timing.key !== resetKey;
  const remaining = stale ? durationMs : timing.remaining;

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let expired = false;
    const start = performance.now();

    const tick = (now: number) => {
      const rem = Math.max(0, durationMs - (now - start));
      setTiming({ duration: durationMs, remaining: rem, key: resetKey });
      if (rem <= 0) {
        if (!expired) {
          expired = true;
          expireRef.current();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, durationMs, resetKey]);

  return remaining;
}