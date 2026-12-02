import type { AnswerMode, RoundStatus } from "@/lib/types";

/**
 * Wire format for a live match. The server is the only source of truth:
 * clients render whatever `LiveState` they are handed and never keep their own
 * score. Anything a player must not see yet (the title, the next posters, other
 * players' answers) simply isn't in the payload until the server reveals it.
 */

export type LivePhase = "lobby" | "round" | "reveal" | "done";

export interface LiveAnswer {
  roundIndex: number;
  movieId: number;
  status: RoundStatus;
  points: number;
  msUsed: number;
  guess?: string;
}

export interface LivePlayer {
  /** Public handle, safe to show to everyone. */
  pid: string;
  name: string;
  score: number;
  correct: number;
  bestStreak: number;
  streak: number;
  skipsLeft: number;
  connected: boolean;
  ready: boolean;
  isHost: boolean;
  /** True once this player has locked an answer for the current round. */
  locked: boolean;
  /** One character per completed round: C, X or S. */
  marks: string;
  /** Populated only during reveal/done, so live answers cannot be snooped. */
  answers: LiveAnswer[];
}

export interface LiveMovie {
  id: number;
  title: string;
  year: number;
  genres: string[];
}

export interface LiveState {
  id: string;
  /** Monotonic revision; clients ignore anything older than what they hold. */
  rev: number;
  phase: LivePhase;
  mode: AnswerMode;
  rounds: number;
  roundIndex: number;
  hostPid: string;
  /** Server wall-clock at send time; clients align their clock against it. */
  now: number;
  /** Duration of the current round in ms; 0 outside a round. */
  roundLimitMs: number;
  roundEndsAt: number | null;
  revealEndsAt: number | null;
  /** Current poster path; null in the lobby. */
  posterPath: string | null;
  /** Current film, title included; null until the round is revealed. */
  answer: LiveMovie | null;
  /** Movie ids for the multiple-choice options; choice mode, current round only. */
  choices: number[] | null;
  players: LivePlayer[];
}

export interface LiveIdentity {
  token: string;
  pid: string;
}

/** How long the answer stays up before the next round starts. */
export const LIVE_REVEAL_MS = 4200;

export const LIVE_MAX_PLAYERS = 8;
