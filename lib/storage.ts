import type { AnswerMode } from "./types";

const KEY = "reelguess.v1";

export interface HistoryEntry {
  date: number;
  score: number;
  correct: number;
  total: number;
  mode: AnswerMode;
  rounds: number;
}

export interface AppStore {
  name: string;
  best: number;
  history: HistoryEntry[];
}

const EMPTY: AppStore = { name: "", best: 0, history: [] };

export function loadStore(): AppStore {
  if (typeof window === "undefined") return EMPTY;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<AppStore> | null;
    if (!parsed) return EMPTY;
    return {
      name: typeof parsed.name === "string" ? parsed.name.slice(0, 24) : "",
      best: typeof parsed.best === "number" ? parsed.best : 0,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 10) : [],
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
    history: [entry, ...store.history].slice(0, 10),
  };
  commit(next);
  return next;
}