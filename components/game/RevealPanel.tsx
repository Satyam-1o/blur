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
  correct: "Got it",
  wrong: "Missed",
  timeout: "Time's up",
  skipped: "Skipped",
};

export function RevealPanel({ status, movie, points, guess, isLast, onNext }: RevealPanelProps) {
  const good = status === "correct";
  const icon =
    status === "correct" ? (
      <CheckIcon className="h-5 w-5" />
    ) : status === "skipped" ? (
      <SkipIcon className="h-5 w-5" />
    ) : status === "timeout" ? (
      <ClockIcon className="h-5 w-5" />
    ) : (
      <XIcon className="h-5 w-5" />
    );

  return (
    <div className="animate-rise border-2 border-edge bg-paper-2 p-4 shadow-print sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`animate-stamp inline-flex origin-left items-center gap-2 border-2 border-edge px-3 py-1.5 font-display text-xl uppercase tracking-[0.03em] ${
            good ? "bg-good text-paper" : status === "skipped" ? "bg-paper-3 text-ink" : "bg-flame text-paper"
          }`}
        >
          {icon}
          {TITLES[status]}
        </span>
        <div className="text-right">
          <div
            className={`font-display text-3xl leading-none tabular-nums ${
              good ? "text-flame" : "text-ink/25"
            }`}
          >
            +{points}
          </div>
          <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-soft">
            points
          </div>
        </div>
      </div>

      <div className="mt-4 border-t-2 border-dashed border-edge/30 pt-3">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">
          The answer
        </div>
        <div className="mt-0.5 font-display text-2xl uppercase leading-tight tracking-[0.01em]">
          {movie.title}{" "}
          <span className="font-sans text-sm font-normal normal-case tracking-normal text-ink-soft">
            ({movie.year})
          </span>
        </div>
        {status === "wrong" && guess && (
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-bad">
            You picked “{guess}”
          </div>
        )}
        {status === "skipped" && (
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-soft">
            No points. The streak resets.
          </div>
        )}
        {status === "timeout" && (
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-soft">
            The poster is sharp now. Too late.
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onNext}
        className="btn-press mt-4 flex w-full items-center justify-center gap-2 border-2 border-edge bg-butter px-4 py-3 font-display text-lg uppercase tracking-[0.04em] text-ink shadow-print-sm"
      >
        {isLast ? "See the scorecard" : "Next poster"}
        <ArrowRightIcon className="h-4 w-4" />
      </button>
      <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
        Moving on in a moment…
      </p>
    </div>
  );
}