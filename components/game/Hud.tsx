"use client";

import { FlameIcon, SkipIcon, TrophyIcon } from "@/components/ui/Icons";

interface HudProps {
  round: number;
  rounds: number;
  score: number;
  streak: number;
  skipsLeft: number;
  remainingMs: number;
  timeLimitMs: number;
}

export function Hud({
  round,
  rounds,
  score,
  streak,
  skipsLeft,
  remainingMs,
  timeLimitMs,
}: HudProps) {
  const pct = Math.max(0, Math.min(1, remainingMs / timeLimitMs));
  const danger = pct <= 0.25;
  const seconds = Math.max(0, remainingMs / 1000);

  return (
    <div className="border-2 border-edge bg-paper-2 shadow-print-sm">
      <div className="grid grid-cols-4 divide-x-2 divide-edge">
        <div className="px-2.5 py-2 sm:px-3.5">
          <div className="font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-ink-soft">
            Round
          </div>
          <div className="mt-0.5 font-display text-xl leading-none sm:text-2xl">
            {String(round).padStart(2, "0")}
            <span className="text-sm text-ink-soft">/{String(rounds).padStart(2, "0")}</span>
          </div>
        </div>

        <div className="px-2.5 py-2 sm:px-3.5">
          <div className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-ink-soft">
            <TrophyIcon className="h-2.5 w-2.5" />
            Score
          </div>
          <div className="mt-0.5 font-display text-xl leading-none tabular-nums sm:text-2xl">
            {score.toLocaleString()}
          </div>
        </div>

        <div className="px-2.5 py-2 sm:px-3.5">
          <div className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-ink-soft">
            <FlameIcon className="h-2.5 w-2.5" />
            Streak
          </div>
          <div
            className={`mt-0.5 font-display text-xl leading-none sm:text-2xl ${
              streak >= 2 ? "text-flame" : "text-ink"
            }`}
          >
            ×{streak}
          </div>
        </div>

        <div className="px-2.5 py-2 sm:px-3.5">
          <div className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-ink-soft">
            <SkipIcon className="h-2.5 w-2.5" />
            Skips
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            {Array.from({ length: 3 }).map((_, index) => {
              const spent = index >= skipsLeft;
              return (
                <span
                  key={index}
                  className={`h-3.5 w-3.5 border-2 border-edge ${
                    spent ? "bg-ink/15" : "bg-butter"
                  }`}
                  title={spent ? "Used" : "Available"}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-stretch border-t-2 border-edge">
        <div
          className={`flex w-[82px] shrink-0 items-baseline justify-center gap-0.5 border-r-2 border-edge px-2 py-2 font-mono text-lg font-bold tabular-nums transition-colors sm:w-[94px] sm:text-xl ${
            danger ? "animate-tick bg-flame text-paper" : "bg-ink text-butter"
          }`}
        >
          {seconds.toFixed(1)}
          <span className="text-[8px] font-normal uppercase tracking-[0.1em] opacity-70">s</span>
        </div>
        <div className="flex-1 bg-paper px-2.5 py-2.5">
          <div
            className="relative h-2.5 w-full overflow-hidden border border-edge/40 bg-paper-3"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={Math.round(timeLimitMs / 1000)}
            aria-valuenow={Math.round(seconds)}
            aria-label="Time remaining"
          >
            <div
              className={`h-full transition-[width] duration-100 ease-linear ${
                danger ? "bg-flame" : "bg-ink"
              }`}
              style={{ width: `${pct * 100}%` }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, transparent 0, transparent 9%, rgba(26,22,17,.8) 9%, rgba(26,22,17,.8) 9.5%)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}