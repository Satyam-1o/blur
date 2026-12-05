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
    <div className="card overflow-hidden">
      <div className="grid grid-cols-4 divide-x divide-line">
        <div className="px-3 py-3">
          <div className="text-[11px] font-medium text-muted">Round</div>
          <div className="mt-1 text-lg font-semibold tabular-nums">
            {round}
            <span className="text-sm font-normal text-muted">/{rounds}</span>
          </div>
        </div>

        <div className="px-3 py-3">
          <div className="flex items-center gap-1 text-[11px] font-medium text-muted">
            <TrophyIcon className="h-3 w-3" />
            Score
          </div>
          <div className="mt-1 text-lg font-semibold tabular-nums">
            {score.toLocaleString()}
          </div>
        </div>

        <div className="px-3 py-3">
          <div className="flex items-center gap-1 text-[11px] font-medium text-muted">
            <FlameIcon className="h-3 w-3" />
            Streak
          </div>
          <div
            className={`mt-1 text-lg font-semibold tabular-nums ${
              streak >= 2 ? "text-accent" : ""
            }`}
          >
            {streak}
          </div>
        </div>

        <div className="px-3 py-3">
          <div className="flex items-center gap-1 text-[11px] font-medium text-muted">
            <SkipIcon className="h-3 w-3" />
            Skips
          </div>
          <div className="mt-2 flex gap-1.5">
            {Array.from({ length: 3 }).map((_, index) => (
              <span
                key={index}
                className={`h-1.5 w-5 rounded-full ${
                  index < skipsLeft ? "bg-accent" : "bg-line"
                }`}
                title={index < skipsLeft ? "Available" : "Used"}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-line px-3 py-3 sm:px-4">
        <div
          className={`w-20 shrink-0 text-2xl font-semibold tabular-nums ${
            danger ? "text-danger" : "text-fg"
          }`}
        >
          {seconds.toFixed(1)}
          <span className="text-xs font-normal text-muted">s</span>
        </div>
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={Math.round(timeLimitMs / 1000)}
          aria-valuenow={Math.round(seconds)}
          aria-label="Time remaining"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${
              danger ? "bg-danger" : "bg-accent"
            }`}
            style={{ width: `${pct * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
