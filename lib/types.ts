export interface Movie {
  id: number;
  title: string;
  year: number;
  poster_path: string;
  genres: string[];
  vote_average: number;
  vote_count: number;
  original_language: string;
}

export type GameMode = "classic" | "blitz" | "endless" | "daily";

export interface GameSettings {
  rounds: number;
  mode?: GameMode;
}

export interface GameCode extends GameSettings {
  v: 1;
  mode: GameMode;
  /** Movie ids in play order. Explicit so every player gets the same game. */
  ids: number[];
  /** Seed used for deterministic multiple-choice options. */
  seed: number;
}

export type RoundStatus = "correct" | "wrong" | "timeout" | "skipped";

export interface RoundResult {
  movieId: number;
  status: RoundStatus;
  points: number;
  guess?: string;
}

export interface GameResult {
  v: 1;
  hash: string;
  name: string;
  mode?: GameMode;
  /** Posters attempted. */
  rounds: number;
  score: number;
  correct: number;
  bestStreak: number;
  skips: number;
  /** One character per round: C = correct, X = wrong/timeout, S = skipped. */
  marks: string;
  date: number;
}

export const ROUND_OPTIONS = [10, 15, 20] as const;
export const GAME_MODES = ["classic", "blitz", "endless"] as const;