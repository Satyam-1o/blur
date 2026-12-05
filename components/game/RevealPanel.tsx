"use client";

import type { Movie, RoundStatus } from "@/lib/types";
import { ArrowRightIcon, CheckIcon, ClockIcon, SkipIcon, XIcon } from "@/components/ui/Icons";

interface RevealPanelProps {
  status: RoundStatus;
  movie: Movie;
  points: number;
  guess?: string;
  isLast: boolean;
  onNext: () => void;
}

const TITLES: Record<RoundStatus, string> = {
  correct: "Correct",
  wrong: "Missed",
  timeout: "Time's up",
  skipped: "Skipped",
};

const BADGES: Record<RoundStatus, string> = {
  correct: "badge-success",
  wrong: "badge-danger",
  timeout: "badge-danger",
  skipped: "badge",
};

export function RevealPanel({ status, movie, points, guess, isLast, onNext }: RevealPanelProps) {
  const icon =
    status === "correct" ? (
      <CheckIcon className="h-3.5 w-3.5" />
    ) : status === "skipped" ? (
      <SkipIcon className="h-3.5 w-3.5" />
    ) : status === "timeout" ? (
      <ClockIcon className="h-3.5 w-3.5" />
    ) : (
      <XIcon className="h-3.5 w-3.5" />
    );

  return (
    <div className="card animate-fade-in p-5">
      <div className="flex items-start justify-between gap-3">
        <span className={BADGES[status]}>
          {icon}
          {TITLES[status]}
        </span>
        <div className="text-right">
          <div
            className={`text-2xl font-semibold tabular-nums ${
              status === "correct" ? "text-accent" : "text-muted"
            }`}
          >
            +{points}
          </div>
          <div className="text-xs text-muted">points</div>
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="label">The answer</div>
        <div className="mt-1 text-xl font-semibold leading-tight">
          {movie.title}{" "}
          <span className="text-sm font-normal text-muted">({movie.year})</span>
        </div>
        {status === "wrong" && guess && (
          <div className="mt-1 text-sm text-danger">You picked “{guess}”</div>
        )}
        {status === "skipped" && (
          <div className="mt-1 text-sm text-muted">No points. The streak resets.</div>
        )}
        {status === "timeout" && (
          <div className="mt-1 text-sm text-muted">The poster is sharp now. Too late.</div>
        )}
      </div>

      <button type="button" onClick={onNext} className="btn-primary mt-5 w-full">
        {isLast ? "See the scorecard" : "Next poster"}
        <ArrowRightIcon className="h-4 w-4" />
      </button>
      <p className="mt-2 text-center text-xs text-muted">Moving on in a moment…</p>
    </div>
  );
}
