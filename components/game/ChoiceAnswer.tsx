"use client";

import type { Movie } from "@/lib/types";

interface ChoiceAnswerProps {
  choices: Movie[];
  disabled: boolean;
  onPick: (movie: Movie) => void;
}

const LETTERS = ["A", "B", "C", "D"];

export function ChoiceAnswer({ choices, disabled, onPick }: ChoiceAnswerProps) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {choices.map((movie, index) => (
        <button
          key={movie.id}
          type="button"
          data-choice-id={movie.id}
          disabled={disabled}
          onClick={() => onPick(movie)}
          className="btn-press flex items-center gap-2.5 border-2 border-edge bg-paper px-3 py-3 text-left text-ink shadow-print-sm transition-colors hover:bg-butter disabled:cursor-default disabled:shadow-none"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center border-2 border-edge bg-paper-2 font-mono text-xs font-bold">
            {LETTERS[index]}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-lg uppercase leading-tight tracking-[0.01em]">
              {movie.title}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
              {movie.year}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
