"use client";

import { useEffect, useRef } from "react";
import { ArrowRightIcon } from "@/components/ui/Icons";

interface TypingAnswerProps {
  disabled: boolean;
  attempts: number;
  wrongNonce: number;
  onGuess: (guess: string) => void;
}

const SHAKE_KEYFRAMES = [
  { transform: "translateX(0)" },
  { transform: "translateX(-7px)" },
  { transform: "translateX(6px)" },
  { transform: "translateX(-4px)" },
  { transform: "translateX(2px)" },
  { transform: "translateX(0)" },
];

export function TypingAnswer({ disabled, attempts, wrongNonce, onGuess }: TypingAnswerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (disabled) return;
    // On phones the field sits below the poster; focusing it would scroll the
    // HUD and clock out of view. Desktop players get the cursor for free.
    if (window.matchMedia("(min-width: 1024px)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [disabled]);

  useEffect(() => {
    if (wrongNonce === 0) return;
    // Imperative so the animation never sets state from an effect.
    formRef.current?.animate(SHAKE_KEYFRAMES, { duration: 420, easing: "ease-in-out" });
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [wrongNonce]);

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        const field = event.currentTarget.elements.namedItem("guess");
        const value = field instanceof HTMLInputElement ? field.value.trim() : "";
        if (!value || disabled) return;
        onGuess(value);
      }}
    >
      <label htmlFor="guess" className="sr-only">
        Movie title
      </label>

      <div className="border-2 border-edge bg-paper shadow-print-sm">
        <div className="flex items-center gap-2 px-3 pt-2">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">
            Title
          </span>
          <span className="h-px flex-1 bg-ink/20" />
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
            Typos forgiven
          </span>
        </div>
        <input
          id="guess"
          name="guess"
          ref={inputRef}
          disabled={disabled}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          maxLength={80}
          placeholder="TYPE THE MOVIE TITLE"
          className="w-full bg-transparent px-3 pb-2 pt-1 font-display text-2xl uppercase tracking-[0.02em] text-ink placeholder:text-ink/25 focus:outline-none disabled:opacity-50 sm:text-3xl"
        />
      </div>

      <div className="mt-2.5 flex items-stretch gap-2">
        <button
          type="submit"
          disabled={disabled}
          className="btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge bg-flame px-5 py-3 font-display text-xl uppercase tracking-[0.04em] text-paper shadow-print-sm disabled:cursor-not-allowed disabled:opacity-40"
        >
          Lock it in
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>

      <p
        className={`mt-2 min-h-4 font-mono text-[10px] uppercase leading-relaxed tracking-[0.06em] ${
          attempts > 0 ? "text-flame" : "text-ink-soft"
        }`}
        aria-live="polite"
      >
        {attempts > 0
          ? `Miss ${attempts}. Keep going — the clock is still running.`
          : "Wrong guesses cost time, not lives."}
      </p>
    </form>
  );
}