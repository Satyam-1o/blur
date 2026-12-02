"use client";

import { useEffect, useRef, useState } from "react";

interface Timing {
  duration: number;
  remaining: number;
}

/**
 * Timestamp-based countdown. Uses requestAnimationFrame for a smooth bar but
 * derives remaining time from wall-clock timestamps, so throttled tabs do not
 * drift. `onExpire` fires at most once per run.
 */
export function useCountdown(durationMs: number, active: boolean, onExpire: () => void) {
  const [timing, setTiming] = useState<Timing>({ duration: durationMs, remaining: durationMs });
  const expireRef = useRef(onExpire);

  useEffect(() => {
    expireRef.current = onExpire;
  });

  // Reset when the round length changes, during render (the supported way to
  // adjust state when a prop changes) rather than in an effect.
  if (timing.duration !== durationMs) {
    setTiming({ duration: durationMs, remaining: durationMs });
  }

  const remaining = timing.duration === durationMs ? timing.remaining : durationMs;

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let expired = false;
    const start = performance.now();

    const tick = (now: number) => {
      const rem = Math.max(0, durationMs - (now - start));
      setTiming({ duration: durationMs, remaining: rem });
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
  }, [active, durationMs]);

  return remaining;
}