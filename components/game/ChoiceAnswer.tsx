"use client";

import type { Movie } from "@/lib/types";

interface ChoiceAnswerProps {
  choices: Movie[];
  disabled: boolean;
  selectedId: number | null;
  correctId: number | null;
  onPick: (movie: Movie) => void;
}

const LETTERS = ["A", "B", "C", "D"];

export function ChoiceAnswer({
  choices,
  disabled,
  selectedId,
  correctId,
  onPick,
}: ChoiceAnswerProps) {
  const revealed = correctId !== null;

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {choices.map((movie, index) => {
        const isCorrect = revealed && movie.id === correctId;
        const isWrongPick = revealed && movie.id === selectedId && movie.id !== correctId;
        const tone = isCorrect
          ? "border-good bg-good text-paper"
          : isWrongPick
            ? "border-bad bg-bad text-paper"
            : "border-edge bg-paper text-ink hover:bg-butter";

        return (
          <button
            key={movie.id}
            type="button"
            data-choice-id={movie.id}
            disabled={disabled}
            onClick={() => onPick(movie)}
            className={`btn-press flex items-center gap-2.5 border-2 px-3 py-3 text-left shadow-print-sm transition-colors disabled:cursor-default disabled:shadow-none ${tone}`}
          >
            <span
              className={`grid h-7 w-7 shrink-0 place-items-center border-2 font-mono text-xs font-bold ${
                isCorrect || isWrongPick
                  ? "border-paper/60 bg-paper/15 text-paper"
                  : "border-edge bg-paper-2 text-ink"
              }`}
            >
              {LETTERS[index]}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-lg uppercase leading-tight tracking-[0.01em]">
                {movie.title}
              </span>
              <span
                className={`font-mono text-[9px] uppercase tracking-[0.1em] ${
                  isCorrect || isWrongPick ? "text-paper/70" : "text-ink-soft"
                }`}
              >
                {movie.year}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}