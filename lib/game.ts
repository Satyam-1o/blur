import type { GameCode, GameMode, GameSettings, Movie } from "./types";
import { hashString, mulberry32, shuffle } from "./rng";

export const TOTAL_SKIPS = 3;
export const ROUND_BASE_MS = 22_000;
export const ROUND_STEP_MS = 1_200;
export const ROUND_MIN_MS = 8_000;

/** Blitz: one shared bank of time, spent only while a poster is on screen. */
export const BLITZ_MS = 60_000;
export const BLITZ_PENALTY_MS = 4_000;
export const BLITZ_POOL = 60;
export const BLITZ_BASE_POINTS = 100;

/** Endless: the per-poster clock shrinks until a timeout ends the run. */
export const ENDLESS_BASE_MS = 18_000;
export const ENDLESS_STEP_MS = 900;
export const ENDLESS_MIN_MS = 4_000;
export const ENDLESS_POOL = 120;

/**
 * Time allowed for a question. Classic drops from 22s to 8s, endless keeps
 * shrinking until it hits a four-second floor.
 */
export function roundTimeMs(roundIndex: number, mode: GameMode = "classic"): number {
  if (mode === "endless") {
    return Math.max(ENDLESS_MIN_MS, ENDLESS_BASE_MS - ENDLESS_STEP_MS * roundIndex);
  }
  return Math.max(ROUND_MIN_MS, ROUND_BASE_MS - ROUND_STEP_MS * roundIndex);
}

/** Flat, fast blitz scoring with a small streak kicker. */
export function scoreBlitz(streakBefore: number): number {
  return BLITZ_BASE_POINTS + 20 * Math.min(Math.max(streakBefore, 0), 5);
}

export const GAME_MODE_META: Record<
  GameMode,
  { label: string; tagline: string; blurb: string }
> = {
  classic: {
    label: "Classic",
    tagline: "Fixed reel",
    blurb: "10, 15 or 20 posters. Three skips.",
  },
  blitz: {
    label: "Blitz",
    tagline: "60 seconds",
    blurb: "Name as many as you can. Each miss costs 4 seconds.",
  },
  endless: {
    label: "Endless",
    tagline: "Until time runs out",
    blurb: "Keep guessing until the shrinking clock catches you.",
  },
};

const BASE_POINTS = 70;

export interface ScoreBreakdown {
  points: number;
  base: number;
  bonus: number;
  speed: number;
  multiplier: number;
}

/**
 * A correct guess earns base points scaled by how much time was left, a
 * growing round multiplier, and a small bonus for a hot streak.
 */
export function scoreGuess(args: {
  roundIndex: number;
  remainingMs: number;
  timeLimitMs: number;
  streakBefore: number;
}): ScoreBreakdown {
  const { roundIndex, remainingMs, timeLimitMs, streakBefore } = args;
  const speed = Math.min(1, Math.max(0, remainingMs / timeLimitMs));
  const multiplier = Math.min(1.8, 1 + 0.08 * roundIndex);
  // Even a last-second answer is worth something.
  const base = Math.round(BASE_POINTS * (0.25 + 0.75 * speed) * multiplier);
  const bonus = 20 * Math.min(Math.max(streakBefore, 0), 5);
  return {
    points: base + bonus,
    base,
    bonus,
    speed,
    multiplier: Math.round(multiplier * 10) / 10,
  };
}

export function createGameCode(
  pool: readonly Movie[],
  settings: GameSettings,
  seed = Date.now() >>> 0,
): GameCode {
  const mode = settings.mode ?? "classic";
  // Blitz and endless need a deep pool of posters; the clock, not a round
  // count, decides when the run ends.
  const requested =
    mode === "blitz" ? BLITZ_POOL : mode === "endless" ? ENDLESS_POOL : settings.rounds;
  const rounds = Math.max(1, Math.min(requested, pool.length));
  const picked = shuffle(pool, mulberry32(seed)).slice(0, rounds);
  return {
    v: 1,
    mode,
    rounds: picked.length,
    ids: picked.map((movie) => movie.id),
    seed,
  };
}

/** A shared daily set that is identical for everyone on the same date. */
export function createDailyCode(pool: readonly Movie[]): GameCode {
  const day = new Date().toISOString().slice(0, 10);
  return createGameCode(
    pool,
    { rounds: 10, mode: "classic" },
    hashString(`blind-reel:${day}`),
  );
}

/** Build four deterministic options, biased towards the same genre and era. */
export function buildChoices(
  movie: Movie,
  pool: readonly Movie[],
  seed: number,
): Movie[] {
  const rand = mulberry32(hashString(`${seed}:${movie.id}`));
  const primary = movie.genres[0];

  const scored = pool
    .filter((candidate) => candidate.id !== movie.id)
    .map((candidate) => {
      let affinity = 0;
      if (primary && candidate.genres.includes(primary)) affinity += 3;
      affinity += Math.max(0, 2 - Math.abs(candidate.year - movie.year) / 15);
      if (candidate.original_language === movie.original_language) affinity += 0.5;
      return { candidate, affinity: affinity + rand() * 1.5 };
    })
    .sort((a, b) => b.affinity - a.affinity);

  const window = scored.slice(0, Math.min(16, scored.length)).map((x) => x.candidate);
  const distractors = shuffle(window, rand).slice(0, 3);

  // Extremely small pool safety net.
  let extra = 0;
  while (distractors.length < 3 && extra < scored.length) {
    const candidate = scored[extra].candidate;
    if (!distractors.some((d) => d.id === candidate.id)) distractors.push(candidate);
    extra++;
  }

  return shuffle([movie, ...distractors], rand);
}

export function statusToMark(status: "correct" | "wrong" | "timeout" | "skipped"): string {
  if (status === "correct") return "C";
  if (status === "skipped") return "S";
  return "X";
}

export function scoreTitle(result: { correct: number; rounds: number; score: number }): string {
  if (result.rounds > 0 && result.correct === result.rounds) return "Flawless projection.";
  const ratio = result.rounds ? result.correct / result.rounds : 0;
  if (ratio >= 0.8) return "Certified poster head.";
  if (ratio >= 0.6) return "A very sharp eye.";
  if (ratio >= 0.4) return "The blur won a few rounds.";
  if (result.correct > 0) return "Rough screening. Run it back.";
  return "The projector wins this one.";
}