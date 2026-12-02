"use client";

import { useState } from "react";
import type { LiveState } from "@/lib/live/types";
import { MOVIE_BY_ID } from "@/lib/movies";
import type { Movie } from "@/lib/types";
import { TypingAnswer } from "@/components/game/TypingAnswer";
import { ChoiceAnswer } from "@/components/game/ChoiceAnswer";

interface LiveAnswerPanelProps {
  state: LiveState;
  disabled: boolean;
  onGuess: (guess: string) => Promise<boolean>;
  onPick: (movie: Movie) => void;
}

/**
 * The per-round input. It is keyed on the round index by its parent, so the
 * miss counter resets for free whenever a new poster opens.
 */
export function LiveAnswerPanel({ state, disabled, onGuess, onPick }: LiveAnswerPanelProps) {
  const [attempts, setAttempts] = useState(0);
  const [wrongNonce, setWrongNonce] = useState(0);
  const [pending, setPending] = useState(false);

  const choices = (state.choices ?? [])
    .map((id) => MOVIE_BY_ID.get(id))
    .filter((movie): movie is Movie => Boolean(movie));

  async function handleGuess(guess: string) {
    if (pending) return;
    setPending(true);
    const correct = await onGuess(guess);
    setPending(false);
    if (!correct) {
      setAttempts((value) => value + 1);
      setWrongNonce((value) => value + 1);
    }
  }

  if (state.mode === "choice") {
    return (
      <ChoiceAnswer
        choices={choices}
        disabled={disabled || pending}
        selectedId={null}
        correctId={null}
        onPick={(movie) => {
          if (pending) return;
          setPending(true);
          onPick(movie);
        }}
      />
    );
  }

  return (
    <TypingAnswer
      disabled={disabled || pending}
      attempts={attempts}
      wrongNonce={wrongNonce}
      onGuess={(guess) => {
        void handleGuess(guess);
      }}
    />
  );
}