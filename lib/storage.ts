import type { GameMode } from "./types";

const KEY = "reelguess.v1";

/** Enough games to make the history page useful without unbounded growth. */
export const HISTORY_LIMIT = 50;

export interface HistoryEntry {
  date: number;
  score: number;
  correct: number;
  total: number;
  rounds: number;
  mode?: GameMode;
}

/** One day's daily-challenge result, keyed by local YYYY-MM-DD. */
export interface DailyEntry {
  score: number;
  correct: number;
  total: number;
}

export interface AppStore {
  name: string;
  best: number;
  history: HistoryEntry[];
  /** Daily scores by local date key — the best attempt wins for that day. */
  daily: Record<string, DailyEntry>;
}

const EMPTY: AppStore = { name: "", best: 0, history: [], daily: {} };

const VALID_MODES = new Set<GameMode>(["classic", "blitz", "endless", "daily"]);

/**
 * History is read straight from localStorage, which may hold entries written by
 * older builds (for example a legacy `mode: "choice"`). Normalise every entry,
 * dropping anything unusable and coercing unknown modes to undefined so
 * consumers can safely fall back to Classic.
 */
function normalizeHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const out: HistoryEntry[] = [];
  for (const raw of value.slice(0, HISTORY_LIMIT)) {
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as Partial<HistoryEntry>;
    if (typeof entry.date !== "number" || typeof entry.score !== "number") continue;
    const rounds =
      typeof entry.rounds === "number"
        ? entry.rounds
        : typeof entry.total === "number"
          ? entry.total
          : 0;
    out.push({
      date: entry.date,
      score: entry.score,
      correct: typeof entry.correct === "number" ? entry.correct : 0,
      total: typeof entry.total === "number" ? entry.total : rounds,
      rounds,
      mode:
        typeof entry.mode === "string" && VALID_MODES.has(entry.mode as GameMode)
          ? (entry.mode as GameMode)
          : undefined,
    });
  }
  return out;
}

/** Keep only sane daily entries: valid date keys with numeric scores. */
function normalizeDaily(value: unknown): Record<string, DailyEntry> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, DailyEntry> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as Partial<DailyEntry>;
    if (typeof entry.score !== "number") continue;
    out[key] = {
      score: entry.score,
      correct: typeof entry.correct === "number" ? entry.correct : 0,
      total: typeof entry.total === "number" ? entry.total : 0,
    };
  }
  return out;
}

export function loadStore(): AppStore {
  if (typeof window === "undefined") return EMPTY;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<AppStore> | null;
    if (!parsed) return EMPTY;
    return {
      name: typeof parsed.name === "string" ? parsed.name.slice(0, 24) : "",
      best: typeof parsed.best === "number" ? parsed.best : 0,
      history: normalizeHistory(parsed.history),
      daily: normalizeDaily(parsed.daily),
    };
  } catch {
    return EMPTY;
  }
}

function persist(store: AppStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage may be unavailable (private mode) */
  }
}

// A tiny external store so React can subscribe with useSyncExternalStore,
// keeping localStorage reads out of effects (and hydration-safe).
let cache: AppStore | null = null;
const listeners = new Set<() => void>();

export function getStoreSnapshot(): AppStore {
  if (cache === null) cache = loadStore();
  return cache;
}

export function getServerStoreSnapshot(): AppStore {
  return EMPTY;
}

export function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(next: AppStore) {
  cache = next;
  persist(next);
  for (const listener of listeners) listener();
}

export function saveName(name: string): AppStore {
  const next = { ...getStoreSnapshot(), name: name.trim().slice(0, 24) };
  commit(next);
  return next;
}

export function recordGame(entry: HistoryEntry): AppStore {
  const store = getStoreSnapshot();
  const next: AppStore = {
    ...store,
    best: Math.max(store.best, entry.score),
    history: [entry, ...store.history].slice(0, HISTORY_LIMIT),
  };
  commit(next);
  return next;
}

/** Record (or improve) today's daily-challenge score, keyed by local date. */
export function recordDaily(dateKey: string, entry: DailyEntry): AppStore {
  const store = getStoreSnapshot();
  const existing = store.daily[dateKey];
  const next: AppStore = {
    ...store,
    daily: {
      ...store.daily,
      [dateKey]: existing && existing.score >= entry.score ? existing : entry,
    },
  };
  commit(next);
  return next;
}

/** Days in a row with a daily score, ending today (or yesterday if today is unplayed). */
export function dailyStreak(daily: Record<string, DailyEntry>, todayKey: string): number {
  let cursor = daily[todayKey] ? todayKey : dayBefore(todayKey);
  let streak = 0;
  while (daily[cursor]) {
    streak += 1;
    cursor = dayBefore(cursor);
  }
  return streak;
}

function dayBefore(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

/** Wipe the local record: every game and the all-time best, but keep the name. */
export function clearHistory(): AppStore {
  const next: AppStore = { ...getStoreSnapshot(), best: 0, history: [] };
  commit(next);
  return next;
}