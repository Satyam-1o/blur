import type { GameCode, GameMode, GameResult } from "./types";

const MAX_CODE_LENGTH = 4000;
const MAX_NAME = 24;
const MAX_ROUNDS = 250;

function modeFrom(value: unknown): GameMode | null {
  if (value === undefined) return "classic";
  if (value === "classic" || value === "blitz" || value === "endless" || value === "daily") {
    return value;
  }
  return null;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code: string): string | null {
  try {
    const normalised = code.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalised + "=".repeat((4 - (normalised.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function isInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

export function gameHash(game: Pick<GameCode, "rounds" | "ids" | "mode">): string {
  let h = 2166136261 >>> 0;
  // Classic keeps the original "choice" prefix so old challenge links and
  // result codes stay compatible. New modes get their own prefix.
  const prefix = !game.mode || game.mode === "classic" ? "choice" : game.mode;
  const source = `${prefix}|${game.rounds}|${game.ids.join(",")}`;
  for (let i = 0; i < source.length; i++) {
    h ^= source.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function encodeGameCode(game: GameCode): string {
  return toBase64Url(
    JSON.stringify({
      v: 1,
      m: game.mode,
      r: game.rounds,
      s: game.seed >>> 0,
      i: game.ids,
    }),
  );
}

export function decodeGameCode(code: string): GameCode | null {
  if (!code || code.length > MAX_CODE_LENGTH) return null;
  const json = fromBase64Url(code.trim());
  if (!json) return null;
  try {
    const data = JSON.parse(json) as Record<string, unknown>;
    if (data.v !== 1) return null;
    const mode = modeFrom(data.m);
    if (!mode) return null;
    if (!isInt(data.r, 1, MAX_ROUNDS)) return null;
    if (!isInt(data.s, 0, 0xffffffff)) return null;
    if (!Array.isArray(data.i) || data.i.length !== data.r) return null;
    const ids = data.i.filter((id): id is number => isInt(id, 1, 2_000_000_000));
    if (ids.length !== data.r) return null;
    if (new Set(ids).size !== ids.length) return null;
    return { v: 1, mode, rounds: data.r, seed: data.s, ids };
  } catch {
    return null;
  }
}

export function encodeResult(result: GameResult): string {
  return toBase64Url(
    JSON.stringify({
      v: 1,
      m: result.mode ?? "classic",
      r: result.rounds,
      h: result.hash,
      n: result.name.slice(0, MAX_NAME),
      sc: result.score,
      co: result.correct,
      bs: result.bestStreak,
      sk: result.skips,
      pm: result.marks,
      ts: result.date,
    }),
  );
}

export function decodeResult(code: string): GameResult | null {
  if (!code || code.length > MAX_CODE_LENGTH) return null;
  const json = fromBase64Url(code.trim());
  if (!json) return null;
  try {
    const data = JSON.parse(json) as Record<string, unknown>;
    if (data.v !== 1) return null;
    const mode = modeFrom(data.m);
    if (!mode) return null;
    if (!isInt(data.r, 0, MAX_ROUNDS)) return null;
    if (typeof data.h !== "string" || data.h.length > 16) return null;
    if (typeof data.n !== "string") return null;
    if (!isInt(data.sc, 0, 10_000_000)) return null;
    if (!isInt(data.co, 0, MAX_ROUNDS)) return null;
    if (!isInt(data.bs, 0, MAX_ROUNDS)) return null;
    if (!isInt(data.sk, 0, MAX_ROUNDS)) return null;
    if (typeof data.pm !== "string" || !/^[CXS]*$/.test(data.pm)) return null;
    if (data.pm.length !== data.r) return null;
    const date = isInt(data.ts, 0, Number.MAX_SAFE_INTEGER) ? data.ts : Date.now();
    return {
      v: 1,
      hash: data.h,
      name: data.n.slice(0, MAX_NAME),
      mode,
      rounds: data.r,
      score: data.sc,
      correct: data.co,
      bestStreak: data.bs,
      skips: data.sk,
      marks: data.pm,
      date,
    };
  } catch {
    return null;
  }
}

/** Pull a code out of either a raw code or a pasted share URL. */
export function extractCode(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    return url.searchParams.get("c") ?? url.searchParams.get("r") ?? trimmed;
  } catch {
    return trimmed;
  }
}