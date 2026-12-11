"use client";

import { FlameIcon, TrophyIcon } from "@/components/ui/Icons";
import type { GameMode } from "@/lib/types";

interface HudProps {
  round: number;
  rounds: number;
  mode?: GameMode;
  score: number;
  streak: number;
  correct: number;
  bestStreak: number;
  remainingMs: number;
  timeLimitMs: number;
}

export function Hud({
  round,
  rounds,
  mode = "classic",
  score,
  streak,
  correct,
  bestStreak,
  remainingMs,
  timeLimitMs,
}: HudProps) {
  const pct = Math.max(0, Math.min(1, remainingMs / timeLimitMs));
  const danger = pct <= 0.25;
  const seconds = Math.max(0, remainingMs / 1000);
  const labels: Record<GameMode, string> = {
    classic: "Round",
    blitz: "Poster",
    endless: "Poster",
    daily: "Round",
  };
  const isReel = mode === "classic" || mode === "daily";

  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-4 divide-x divide-line">
        <div className="px-3 py-3">
          <div className="text-[11px] font-medium text-muted">{labels[mode]}</div>
          <div className="mt-1 text-lg font-semibold tabular-nums">
            {round}
            {isReel && (
              <span className="text-sm font-normal text-muted">/{rounds}</span>
            )}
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
          {mode === "endless" ? (
            <>
              <div className="flex items-center gap-1 text-[11px] font-medium text-muted">
                <FlameIcon className="h-3 w-3" />
                Best streak
              </div>
              <div className="mt-1 text-lg font-semibold tabular-nums">{bestStreak}</div>
            </>
          ) : (
            <>
              <div className="text-[11px] font-medium text-muted">Correct</div>
              <div className="mt-1 text-lg font-semibold tabular-nums">{correct}</div>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-line px-3 py-3 sm:px-4">
        <div
          data-testid="clock"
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
          aria-label={mode === "blitz" ? "Blitz time remaining" : "Time remaining"}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${
              danger ? "bg-danger" : "bg-accent"
            }`}
            style={{ width: `${pct * 100}%` }}
          />
        </div>
        {mode === "blitz" && (
          <span className="shrink-0 text-[11px] font-medium text-muted">−4s a miss</span>
        )}
      </div>
    </div>
  );
}
