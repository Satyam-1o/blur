import { MOVIE_BY_ID, MOVIES } from "@/lib/movies";
import {
  TOTAL_SKIPS,
  buildChoices,
  createGameCode,
  roundTimeMs,
  scoreGuess,
  statusToMark,
} from "@/lib/game";
import { isCorrectGuess } from "@/lib/match";
import type { AnswerMode, GameCode, RoundStatus } from "@/lib/types";
import {
  LIVE_MAX_PLAYERS,
  LIVE_REVEAL_MS,
  type LiveAnswer,
  type LivePhase,
  type LivePlayer,
  type LiveState,
} from "@/lib/live/types";

/**
 * In-memory matchmaker for the synchronous live mode.
 *
 * Rooms live on `globalThis` so every route handler in the Node process shares
 * one store, regardless of how the bundler splits modules. A single interval
 * drives the shared clock (round expiry, reveal, next round) so the game keeps
 * moving even when a slow player never answers. This only works on a
 * long-running Node server; there is no persistence and a restart clears rooms.
 */

const TICK_MS = 250;
const PRESENCE_MS = 15_000;
const LOBBY_TTL_MS = 2 * 60 * 60 * 1000;
const DONE_TTL_MS = 60 * 60 * 1000;
const LIVE_TTL_MS = 4 * 60 * 60 * 1000;

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

type Listener = (payload: string) => void;

interface InternalPlayer {
  pid: string;
  token: string;
  name: string;
  score: number;
  correct: number;
  bestStreak: number;
  streak: number;
  skipsLeft: number;
  connected: boolean;
  ready: boolean;
  lastSeen: number;
  answers: LiveAnswer[];
}

interface Room {
  id: string;
  code: GameCode;
  hostPid: string;
  phase: LivePhase;
  /** Bumped on every mutation so clients can discard out-of-order frames. */
  rev: number;
  roundIndex: number;
  roundStartedAt: number;
  roundEndsAt: number;
  revealEndsAt: number;
  createdAt: number;
  updatedAt: number;
  order: string[];
  players: Map<string, InternalPlayer>;
  listeners: Set<Listener>;
}

interface Store {
  rooms: Map<string, Room>;
  ticker: ReturnType<typeof setInterval> | null;
}

export type ActionResult =
  | { ok: true; state: LiveState; correct?: boolean }
  | { ok: false; error: string };

export type JoinResult =
  | { ok: true; token: string; pid: string; state: LiveState }
  | { ok: false; error: string };

export type LeaveResult = { ok: true } | { ok: false; error: string };

function store(): Store {
  const scope = globalThis as unknown as { __blurLive?: Store };
  if (!scope.__blurLive) scope.__blurLive = { rooms: new Map(), ticker: null };
  return scope.__blurLive;
}

function randomCode(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

function sanitizeName(value: unknown, fallback = "Player"): string {
  if (typeof value !== "string") return fallback;
  const clean = value
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
  return clean || fallback;
}

function clampRounds(value: unknown): number {
  const rounds = typeof value === "number" ? Math.round(value) : 10;
  return rounds === 5 || rounds === 15 ? rounds : 10;
}

function answerFor(player: InternalPlayer, roundIndex: number): LiveAnswer | null {
  return player.answers.find((answer) => answer.roundIndex === roundIndex) ?? null;
}

function findByToken(room: Room, token: string): InternalPlayer | null {
  if (!token) return null;
  for (const player of room.players.values()) {
    if (player.token === token) return player;
  }
  return null;
}

function addPlayer(room: Room, name: string): InternalPlayer {
  let pid = randomCode(6);
  while (room.players.has(pid)) pid = randomCode(6);
  const player: InternalPlayer = {
    pid,
    token: crypto.randomUUID(),
    name: sanitizeName(name),
    score: 0,
    correct: 0,
    bestStreak: 0,
    streak: 0,
    skipsLeft: TOTAL_SKIPS,
    connected: false,
    ready: false,
    lastSeen: 0,
    answers: [],
  };
  room.players.set(pid, player);
  room.order.push(pid);
  return player;
}

function uniqueRoomId(): string {
  let id = randomCode(5);
  while (store().rooms.has(id)) id = randomCode(5);
  return id;
}

function toPublicState(room: Room, now: number): LiveState {
  const revealed = room.phase === "reveal" || room.phase === "done";
  const live = room.phase !== "lobby";
  const movie = live ? MOVIE_BY_ID.get(room.code.ids[room.roundIndex]) ?? null : null;
  // Only rounds that have been revealed count towards the public scoreboard,
  // so an opponent cannot read a score jump before the answer is shown.
  const cutoff = revealed ? room.roundIndex + 1 : room.roundIndex;

  const players: LivePlayer[] = room.order
    .map((pid) => room.players.get(pid))
    .filter((player): player is InternalPlayer => Boolean(player))
    .map((player) => {
      const shown = player.answers.filter((answer) => answer.roundIndex < cutoff);
      let score = 0;
      let correct = 0;
      let bestStreak = 0;
      let streak = 0;
      for (const answer of shown) {
        score += answer.points;
        if (answer.status === "correct") {
          correct += 1;
          streak += 1;
          bestStreak = Math.max(bestStreak, streak);
        } else {
          streak = 0;
        }
      }

      return {
        pid: player.pid,
        name: player.name,
        score,
        correct,
        bestStreak,
        streak,
        skipsLeft: player.skipsLeft,
        connected: player.connected,
        ready: player.ready,
        isHost: player.pid === room.hostPid,
        locked: Boolean(answerFor(player, room.roundIndex)),
        marks: shown.map((answer) => statusToMark(answer.status)).join(""),
        answers: revealed ? player.answers.map((answer) => ({ ...answer })) : [],
      };
    });

  return {
    id: room.id,
    rev: room.rev,
    phase: room.phase,
    mode: room.code.mode,
    rounds: room.code.rounds,
    roundIndex: room.roundIndex,
    hostPid: room.hostPid,
    now,
    roundLimitMs: room.phase === "round" ? roundTimeMs(room.roundIndex) : 0,
    roundEndsAt: room.phase === "round" ? room.roundEndsAt : null,
    revealEndsAt: room.phase === "reveal" ? room.revealEndsAt : null,
    posterPath: movie ? movie.poster_path : null,
    answer:
      revealed && movie
        ? { id: movie.id, title: movie.title, year: movie.year, genres: movie.genres }
        : null,
    choices:
      room.phase === "round" && room.code.mode === "choice" && movie
        ? buildChoices(movie, MOVIES, room.code.seed).map((choice) => choice.id)
        : null,
    players,
  };
}

function emit(room: Room) {
  room.updatedAt = Date.now();
  // Bump before the early return: snapshots read `rev` even with no listeners.
  room.rev += 1;
  if (room.listeners.size === 0) return;
  const payload = JSON.stringify(toPublicState(room, Date.now()));
  for (const listener of room.listeners) listener(payload);
}

function recordAnswer(
  room: Room,
  player: InternalPlayer,
  input: { status: RoundStatus; points: number; msUsed: number; guess?: string },
) {
  player.answers.push({
    roundIndex: room.roundIndex,
    movieId: room.code.ids[room.roundIndex],
    status: input.status,
    points: input.points,
    msUsed: Math.max(0, Math.round(input.msUsed)),
    guess: input.guess,
  });

  if (input.status === "correct") {
    player.score += input.points;
    player.correct += 1;
    player.streak += 1;
    player.bestStreak = Math.max(player.bestStreak, player.streak);
  } else {
    player.streak = 0;
  }
}

function startRound(room: Room, index: number, now: number) {
  room.roundIndex = index;
  room.phase = "round";
  room.roundStartedAt = now;
  room.roundEndsAt = now + roundTimeMs(index);
}

function enterReveal(room: Room, now: number) {
  room.phase = "reveal";
  room.revealEndsAt = now + LIVE_REVEAL_MS;
}

function everyoneAnswered(room: Room): boolean {
  if (room.order.length === 0) return false;
  return room.order.every((pid) => {
    const player = room.players.get(pid);
    return !player || Boolean(answerFor(player, room.roundIndex));
  });
}

/** Move a room through its timed transitions. Returns true when it changed. */
function advanceRoom(room: Room, now: number): boolean {
  if (room.phase === "round" && now >= room.roundEndsAt) {
    const limit = roundTimeMs(room.roundIndex);
    for (const pid of room.order) {
      const player = room.players.get(pid);
      if (player && !answerFor(player, room.roundIndex)) {
        recordAnswer(room, player, { status: "timeout", points: 0, msUsed: limit });
      }
    }
    enterReveal(room, now);
    return true;
  }

  if (room.phase === "reveal" && now >= room.revealEndsAt) {
    if (room.roundIndex + 1 >= room.code.rounds) {
      room.phase = "done";
    } else {
      startRound(room, room.roundIndex + 1, now);
    }
    return true;
  }

  return false;
}

function tick() {
  const now = Date.now();
  const { rooms } = store();
  for (const room of rooms.values()) {
    let changed = false;
    for (const player of room.players.values()) {
      if (player.connected && now - player.lastSeen > PRESENCE_MS) {
        player.connected = false;
        changed = true;
      }
    }
    if (advanceRoom(room, now)) changed = true;
    if (changed) emit(room);

    const ttl =
      room.phase === "lobby" ? LOBBY_TTL_MS : room.phase === "done" ? DONE_TTL_MS : LIVE_TTL_MS;
    if (now - room.updatedAt > ttl && !hasConnection(room)) rooms.delete(room.id);
  }
}

function hasConnection(room: Room): boolean {
  const now = Date.now();
  for (const player of room.players.values()) {
    if (player.connected && now - player.lastSeen <= PRESENCE_MS) return true;
  }
  return false;
}

function ensureTicker() {
  const instance = store();
  if (instance.ticker) return;
  const handle = setInterval(tick, TICK_MS);
  // Do not keep the process alive on our account.
  if (typeof handle === "object" && handle && "unref" in handle) {
    (handle as unknown as { unref: () => void }).unref();
  }
  instance.ticker = handle;
}

function requireRoom(roomId: string): Room | null {
  return store().rooms.get(roomId) ?? null;
}

function fail(error: string): ActionResult {
  return { ok: false, error };
}

function nowState(room: Room): ActionResult {
  return { ok: true, state: toPublicState(room, Date.now()) };
}

export function createRoom(input: { name: unknown; rounds: unknown; mode: unknown }) {
  ensureTicker();
  const mode: AnswerMode = input.mode === "choice" ? "choice" : "typing";
  const code = createGameCode(MOVIES, { rounds: clampRounds(input.rounds), mode });
  const room: Room = {
    id: uniqueRoomId(),
    code,
    hostPid: "",
    phase: "lobby",
    rev: 0,
    roundIndex: 0,
    roundStartedAt: 0,
    roundEndsAt: 0,
    revealEndsAt: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    order: [],
    players: new Map(),
    listeners: new Set(),
  };
  const host = addPlayer(room, sanitizeName(input.name));
  host.ready = true;
  host.connected = true;
  host.lastSeen = Date.now();
  room.hostPid = host.pid;
  store().rooms.set(room.id, room);
  emit(room);
  return { roomId: room.id, token: host.token, pid: host.pid };
}

export function joinRoom(roomId: string, name: unknown, token: unknown): JoinResult {
  const room = requireRoom(roomId);
  if (!room) return { ok: false, error: "This match no longer exists." };

  if (typeof token === "string" && token) {
    const existing = findByToken(room, token);
    if (existing) {
      existing.connected = true;
      existing.lastSeen = Date.now();
      if (typeof name === "string" && name.trim()) existing.name = sanitizeName(name, existing.name);
      emit(room);
      return { ok: true, token: existing.token, pid: existing.pid, state: toPublicState(room, Date.now()) };
    }
  }

  if (room.phase !== "lobby") {
    return { ok: false, error: "This match has already started." };
  }
  if (room.players.size >= LIVE_MAX_PLAYERS) {
    return { ok: false, error: "This room is full." };
  }

  const player = addPlayer(room, sanitizeName(name));
  player.connected = true;
  player.lastSeen = Date.now();
  emit(room);
  return { ok: true, token: player.token, pid: player.pid, state: toPublicState(room, Date.now()) };
}

export function getSnapshot(roomId: string, token: unknown): LiveState | null {
  const room = requireRoom(roomId);
  if (!room) return null;
  if (typeof token === "string" && token) {
    const player = findByToken(room, token);
    if (player) player.lastSeen = Date.now();
  }
  return toPublicState(room, Date.now());
}

export function setReady(roomId: string, token: string, ready: boolean): ActionResult {
  const room = requireRoom(roomId);
  if (!room) return fail("This match no longer exists.");
  const player = findByToken(room, token);
  if (!player) return fail("You are not in this match.");
  player.ready = ready === true;
  player.lastSeen = Date.now();
  emit(room);
  return nowState(room);
}

export function startGame(roomId: string, token: string): ActionResult {
  const room = requireRoom(roomId);
  if (!room) return fail("This match no longer exists.");
  const player = findByToken(room, token);
  if (!player) return fail("You are not in this match.");
  if (player.pid !== room.hostPid) return fail("Only the host can start the reel.");
  if (room.phase !== "lobby") return fail("This match has already started.");
  if (room.players.size < 2) return fail("Wait for at least one more player.");

  for (const entry of room.players.values()) {
    entry.score = 0;
    entry.correct = 0;
    entry.bestStreak = 0;
    entry.streak = 0;
    entry.skipsLeft = TOTAL_SKIPS;
    entry.answers = [];
    entry.ready = true;
  }

  startRound(room, 0, Date.now());
  emit(room);
  return nowState(room);
}

export function rematch(roomId: string, token: string): ActionResult {
  const room = requireRoom(roomId);
  if (!room) return fail("This match no longer exists.");
  const player = findByToken(room, token);
  if (!player) return fail("You are not in this match.");
  if (player.pid !== room.hostPid) return fail("Only the host can start a rematch.");
  if (room.phase !== "done") return fail("The current reel is still running.");

  room.code = createGameCode(MOVIES, { rounds: room.code.rounds, mode: room.code.mode });
  for (const entry of room.players.values()) {
    entry.score = 0;
    entry.correct = 0;
    entry.bestStreak = 0;
    entry.streak = 0;
    entry.skipsLeft = TOTAL_SKIPS;
    entry.answers = [];
  }

  startRound(room, 0, Date.now());
  emit(room);
  return nowState(room);
}

export function submitGuess(
  roomId: string,
  token: string,
  roundIndex: number,
  guess: string,
): ActionResult {
  const room = requireRoom(roomId);
  if (!room) return fail("This match no longer exists.");
  const player = findByToken(room, token);
  if (!player) return fail("You are not in this match.");
  if (room.phase !== "round") return fail("There is no round in play.");
  if (room.roundIndex !== roundIndex) return fail("That round has already moved on.");
  if (answerFor(player, room.roundIndex)) return fail("You have already locked an answer.");

  const movie = MOVIE_BY_ID.get(room.code.ids[room.roundIndex]);
  if (!movie) return fail("Unknown film.");

  player.lastSeen = Date.now();
  const trimmed = guess.trim().slice(0, 80);
  if (!isCorrectGuess(trimmed, movie.title)) {
    // A miss costs time, not the round; only a correct guess locks the answer.
    return { ok: true, state: toPublicState(room, Date.now()), correct: false };
  }

  const now = Date.now();
  const limit = roundTimeMs(room.roundIndex);
  const remaining = Math.max(0, room.roundEndsAt - now);
  const { points } = scoreGuess({
    mode: room.code.mode,
    roundIndex: room.roundIndex,
    remainingMs: remaining,
    timeLimitMs: limit,
    streakBefore: player.streak,
  });
  recordAnswer(room, player, {
    status: "correct",
    points,
    msUsed: limit - remaining,
    guess: trimmed,
  });
  if (everyoneAnswered(room)) enterReveal(room, now);
  emit(room);
  return { ok: true, state: toPublicState(room, now), correct: true };
}

export function submitPick(
  roomId: string,
  token: string,
  roundIndex: number,
  selectedId: number,
): ActionResult {
  const room = requireRoom(roomId);
  if (!room) return fail("This match no longer exists.");
  const player = findByToken(room, token);
  if (!player) return fail("You are not in this match.");
  if (room.phase !== "round") return fail("There is no round in play.");
  if (room.roundIndex !== roundIndex) return fail("That round has already moved on.");
  if (answerFor(player, room.roundIndex)) return fail("You have already locked an answer.");

  const movie = MOVIE_BY_ID.get(room.code.ids[room.roundIndex]);
  const picked = MOVIE_BY_ID.get(selectedId);
  if (!movie || !picked) return fail("Unknown film.");

  const now = Date.now();
  const limit = roundTimeMs(room.roundIndex);
  const remaining = Math.max(0, room.roundEndsAt - now);
  const correct = picked.id === movie.id;

  if (correct) {
    const { points } = scoreGuess({
      mode: room.code.mode,
      roundIndex: room.roundIndex,
      remainingMs: remaining,
      timeLimitMs: limit,
      streakBefore: player.streak,
    });
    recordAnswer(room, player, {
      status: "correct",
      points,
      msUsed: limit - remaining,
      guess: picked.title,
    });
  } else {
    recordAnswer(room, player, {
      status: "wrong",
      points: 0,
      msUsed: limit - remaining,
      guess: picked.title,
    });
  }

  player.lastSeen = now;
  if (everyoneAnswered(room)) enterReveal(room, now);
  emit(room);
  return { ok: true, state: toPublicState(room, now), correct };
}

export function submitSkip(roomId: string, token: string, roundIndex: number): ActionResult {
  const room = requireRoom(roomId);
  if (!room) return fail("This match no longer exists.");
  const player = findByToken(room, token);
  if (!player) return fail("You are not in this match.");
  if (room.phase !== "round") return fail("There is no round in play.");
  if (room.roundIndex !== roundIndex) return fail("That round has already moved on.");
  if (answerFor(player, room.roundIndex)) return fail("You have already locked an answer.");
  if (player.skipsLeft <= 0) return fail("No skips left.");

  const now = Date.now();
  const limit = roundTimeMs(room.roundIndex);
  player.skipsLeft -= 1;
  player.lastSeen = now;
  recordAnswer(room, player, {
    status: "skipped",
    points: 0,
    msUsed: limit - Math.max(0, room.roundEndsAt - now),
  });
  if (everyoneAnswered(room)) enterReveal(room, now);
  emit(room);
  return { ok: true, state: toPublicState(room, now) };
}

export function leaveRoom(roomId: string, token: string): LeaveResult {
  const room = requireRoom(roomId);
  if (!room) return { ok: true };
  const player = findByToken(room, token);
  if (!player) return { ok: false, error: "You are not in this match." };

  room.players.delete(player.pid);
  room.order = room.order.filter((pid) => pid !== player.pid);
  if (room.hostPid === player.pid) {
    room.hostPid = room.order[0] ?? "";
  }

  if (room.players.size === 0) {
    store().rooms.delete(room.id);
    return { ok: true };
  }

  emit(room);
  return { ok: true };
}

export function openConnection(roomId: string, token: string): string | null {
  const room = requireRoom(roomId);
  if (!room) return null;
  const player = findByToken(room, token);
  if (!player) return null;
  player.connected = true;
  player.lastSeen = Date.now();
  emit(room);
  return JSON.stringify(toPublicState(room, Date.now()));
}

export function touchConnection(roomId: string, token: string) {
  const room = requireRoom(roomId);
  if (!room) return;
  const player = findByToken(room, token);
  if (!player) return;
  player.connected = true;
  player.lastSeen = Date.now();
}

export function closeConnection(roomId: string, token: string) {
  const room = requireRoom(roomId);
  if (!room) return;
  const player = findByToken(room, token);
  if (!player) return;
  player.connected = false;
  player.lastSeen = Date.now();
  emit(room);
}

export function subscribe(roomId: string, listener: Listener): () => void {
  const room = requireRoom(roomId);
  if (!room) return () => {};
  room.listeners.add(listener);
  return () => {
    room.listeners.delete(listener);
  };
}
