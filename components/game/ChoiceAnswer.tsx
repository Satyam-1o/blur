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
    <div className="grid gap-2.5 sm:grid-cols-2">
      {choices.map((movie, index) => (
        <button
          key={movie.id}
          type="button"
          data-choice-id={movie.id}
          disabled={disabled}
          onClick={() => onPick(movie)}
          style={{ animationDelay: `${index * 55}ms` }}
          className="anim-rise group flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 text-left transition duration-200 ease-settle hover:-translate-y-px hover:border-accent/40 hover:bg-accent-soft/50 disabled:cursor-default disabled:opacity-60 disabled:hover:border-line disabled:hover:bg-surface disabled:hover:translate-y-0"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-subtle text-xs font-semibold text-muted transition-colors group-hover:bg-accent group-hover:text-on-accent group-disabled:group-hover:bg-subtle group-disabled:group-hover:text-muted">
            {LETTERS[index]}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold leading-tight text-fg">
              {movie.title}
            </span>
            <span className="text-xs text-muted">{movie.year}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
