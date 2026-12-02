import type { LiveIdentity } from "./types";

/**
 * A player's secret for a match is remembered per room so a refresh (or a
 * dropped connection) rejoins the same seat instead of adding a stranger.
 *
 * Exposed through an external store so components can read it with
 * `useSyncExternalStore` — hydration-safe and free of setState-in-effect.
 */
const KEY = "blur.live.v1";

type Book = Record<string, LiveIdentity>;

let cache: Book | null = null;
const listeners = new Set<() => void>();

function load(): Book {
  if (typeof window === "undefined") return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Book) : {};
  } catch {
    return {};
  }
}

function persist(book: Book) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(book));
  } catch {
    /* storage may be unavailable (private mode) */
  }
}

function commit(next: Book) {
  cache = next;
  persist(next);
  for (const listener of listeners) listener();
}

function book(): Book {
  if (cache === null) cache = load();
  return cache;
}

export function subscribeIdentity(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getIdentity(roomId: string): LiveIdentity | null {
  const entry = book()[roomId];
  if (entry && typeof entry.token === "string" && typeof entry.pid === "string") return entry;
  return null;
}

export function getServerIdentity(): null {
  return null;
}

export function saveIdentity(roomId: string, identity: LiveIdentity) {
  commit({ ...book(), [roomId]: identity });
}

export function clearIdentity(roomId: string) {
  const next = { ...book() };
  delete next[roomId];
  commit(next);
}