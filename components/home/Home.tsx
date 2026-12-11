"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Brand } from "@/components/Brand";
import { Poster } from "@/components/Poster";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  BoltIcon,
  ClockIcon,
  EyeIcon,
  LinkIcon,
  PlayIcon,
  SkipIcon,
  SparkIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/Icons";
import { MOVIES } from "@/lib/movies";
import {
  GAME_MODE_META,
  createDailyCode,
  createGameCode,
  dailyDateKey,
  dailyMoviesFor,
} from "@/lib/game";
import { decodeGameCode, encodeGameCode, extractCode } from "@/lib/codec";
import { dailyStreak, saveName } from "@/lib/storage";
import { saveIdentity } from "@/lib/live/identity";
import { useStore } from "@/lib/useStore";
import { GAME_MODES, ROUND_OPTIONS, type GameCode, type GameMode } from "@/lib/types";

const HERO_MOVIE =
  MOVIES.find((movie) => movie.title === "Spider-Man: Into the Spider-Verse") ??
  MOVIES[0];

export default function Home() {
  const router = useRouter();
  const store = useStore();
  const [typedName, setTypedName] = useState<string | null>(null);
  const [rounds, setRounds] = useState<number>(10);
  const [mode, setMode] = useState<GameMode>("classic");
  const [peek, setPeek] = useState(false);
  const [joinValue, setJoinValue] = useState("");
  const [joinError, setJoinError] = useState("");
  const [creatingLive, setCreatingLive] = useState(false);
  const [liveError, setLiveError] = useState("");

  const name = typedName ?? store.name;

  // Today's daily reel — the hero of the page. The date must be resolved in
  // an effect so the static prerender stays time-independent.
  const [todayKey, setTodayKey] = useState<string | null>(null);
  useEffect(() => {
    setTodayKey(dailyDateKey());
  }, []);

  const todayMovies = todayKey ? dailyMoviesFor(todayKey) : [];
  const todayEntry = todayKey ? store.daily[todayKey] : undefined;
  const streak = todayKey ? dailyStreak(store.daily, todayKey) : 0;
  const bestDaily = Object.values(store.daily).reduce(
    (best, entry) => Math.max(best, entry.score),
    0,
  );

  const todayLabel = todayKey
    ? new Date(`${todayKey}T12:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    : "";

  function persistName() {
    saveName(name);
  }

  function launch(code: GameCode, extra = "") {
    persistName();
    router.push(`/play/?c=${encodeGameCode(code)}${extra}`);
  }

  function startSolo() {
    launch(createGameCode(MOVIES, { rounds, mode }));
  }

  function startChallenge() {
    launch(createGameCode(MOVIES, { rounds, mode }), "&x=1");
  }

  function startDaily() {
    launch(createDailyCode());
  }

  async function startLive() {
    if (creatingLive) return;
    setLiveError("");
    setCreatingLive(true);
    persistName();
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, rounds }),
      });
      const data = (await response.json()) as {
        roomId?: string;
        token?: string;
        pid?: string;
      };
      if (data.roomId && data.token && data.pid) {
        saveIdentity(data.roomId, { token: data.token, pid: data.pid });
        router.push(`/live/?r=${data.roomId}`);
      } else {
        setLiveError("Could not open a live room. Try again.");
      }
    } catch {
      setLiveError("Could not reach the server. Try again.");
    } finally {
      setCreatingLive(false);
    }
  }

  function joinChallenge() {
    setJoinError("");
    const liveCode = extractLiveCode(joinValue);
    if (liveCode) {
      persistName();
      router.push(`/live/?r=${liveCode}`);
      return;
    }
    const decoded = decodeGameCode(extractCode(joinValue));
    if (!decoded) {
      setJoinError("That link didn't open. Paste the whole challenge link and try again.");
      return;
    }
    persistName();
    const rivalCode = paramFrom(joinValue, "v");
    const rival = rivalCode ? `&v=${encodeURIComponent(rivalCode)}` : "";
    router.push(`/play/?c=${encodeGameCode(decoded)}${rival}`);
  }

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Brand />
        <div className="flex items-center gap-2">
          {store.best > 0 && (
            <Link
              href="/history"
              className="badge hidden transition-colors hover:bg-subtle sm:inline-flex"
              title="Your best score and game history"
            >
              <TrophyIcon className="h-3.5 w-3.5" />
              Best {store.best.toLocaleString()}
            </Link>
          )}
          <Link
            href="/history"
            className="px-2 text-sm text-muted transition-colors hover:text-fg"
          >
            History
          </Link>
          <Link
            href="/calendar"
            className="px-2 text-sm text-muted transition-colors hover:text-fg"
          >
            Calendar
          </Link>
          <a
            href="#how"
            className="hidden px-2 text-sm text-muted transition-colors hover:text-fg sm:block"
          >
            How it works
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-20">
        {/* ── Daily challenge hero ─────────────────────────────── */}
        <section className="mt-2">
          <div className="card overflow-hidden border-accent/20">
            <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-10 lg:p-10">
              <div>
                <p
                  className="badge-accent anim-rise"
                  style={{ animationDelay: "0ms" }}
                >
                  <SparkIcon className="h-3.5 w-3.5" />
                  Daily challenge · {todayLabel}
                </p>
                <h1
                  className="anim-focus mt-4 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl"
                  style={{ animationDelay: "60ms" }}
                >
                  Ten posters. One blur. Today only.
                </h1>
                <p
                  className="anim-rise mt-3 max-w-xl text-base leading-relaxed text-muted"
                  style={{ animationDelay: "120ms" }}
                >
                  A hand-picked reel of ten harder-to-name films, refreshed every
                  day at midnight. Everyone plays the same set — see how your eye
                  stacks up.
                </p>

                <div
                  className="anim-rise mt-6 flex flex-col gap-3 sm:flex-row sm:items-center"
                  style={{ animationDelay: "180ms" }}
                >
                  <button
                    type="button"
                    onClick={startDaily}
                    className="btn-primary py-3 sm:px-8"
                  >
                    <PlayIcon className="h-4 w-4" />
                    {todayEntry ? "Play again · beat today's score" : "Play today's 10"}
                  </button>
                  {todayEntry && (
                    <p className="text-sm font-medium text-accent">
                      Today: {todayEntry.score.toLocaleString()} pts
                      <span className="text-muted"> · {todayEntry.correct}/{todayEntry.total}</span>
                    </p>
                  )}
                </div>

                <dl
                  className="anim-rise mt-6 grid max-w-md grid-cols-3 gap-3"
                  style={{ animationDelay: "240ms" }}
                >
                  <DailyStat
                    label="Today"
                    value={todayEntry ? todayEntry.score.toLocaleString() : "—"}
                  />
                  <DailyStat
                    label="Best daily"
                    value={bestDaily ? bestDaily.toLocaleString() : "—"}
                  />
                  <DailyStat
                    label="Streak"
                    value={`${streak} ${streak === 1 ? "day" : "days"}`}
                    accent={streak > 0}
                  />
                </dl>
              </div>

              {/* Today's reel, teased blurred */}
              <div>
                <div className="grid grid-cols-5 gap-2">
                  {todayMovies.map((movie, index) => (
                    <button
                      key={movie.id}
                      type="button"
                      onClick={startDaily}
                      title={`Poster ${index + 1} of today's reel`}
                      style={{ animationDelay: `${180 + index * 30}ms` }}
                      className="anim-pop group relative aspect-[2/3] overflow-hidden rounded-lg bg-screen transition-transform hover:-translate-y-0.5 focus-visible:-translate-y-0.5"
                    >
                      <Poster
                        posterPath={movie.poster_path}
                        title={movie.title}
                        progress={0}
                        revealed={false}
                      />
                      <span className="absolute left-1 top-1 grid h-4 w-4 place-items-center rounded bg-surface/90 text-[10px] font-semibold text-fg backdrop-blur">
                        {index + 1}
                      </span>
                    </button>
                  ))}
                </div>
                <p
                  className="anim-rise mt-2.5 text-center text-xs text-muted"
                  style={{ animationDelay: "480ms" }}
                >
                  Today&apos;s ten — blurred until you play.
                </p>
                <Link
                  href="/calendar"
                  style={{ animationDelay: "520ms" }}
                  className="anim-rise mt-2.5 block text-center text-xs font-medium text-accent transition-colors hover:text-accent-hover"
                >
                  Browse the daily archive →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── More ways to play ────────────────────────────────── */}
        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">
              More ways to play
            </h2>
            <span className="text-xs text-muted">
              Classic · Blitz · Endless · Live
            </span>
          </div>

          <div className="mt-5 grid items-stretch gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="animate-fade-in h-full">
              <div className="card flex h-full flex-col p-5 sm:p-6">
                <label htmlFor="player-name" className="block">
                  <span className="label">Playing as</span>
                  <input
                    id="player-name"
                    value={name}
                    onChange={(event) => setTypedName(event.target.value)}
                    onBlur={persistName}
                    maxLength={24}
                    placeholder="Your name"
                    autoComplete="nickname"
                    className="input mt-2"
                  />
                </label>

                <div className="mt-5">
                  <span className="label">Game mode</span>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {GAME_MODES.map((option) => {
                      const meta = GAME_MODE_META[option];
                      const active = mode === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setMode(option)}
                          aria-pressed={active}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? "border-accent/50 bg-accent-soft"
                              : "border-line bg-surface hover:bg-subtle"
                          }`}
                        >
                          <span className="block text-sm font-semibold">{meta.label}</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                            {meta.blurb}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {mode === "classic" ? (
                  <div className="mt-5">
                    <span className="label">Reel length</span>
                    <div className="mt-2 flex gap-1 rounded-xl bg-subtle p-1">
                      {ROUND_OPTIONS.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setRounds(option)}
                          aria-pressed={rounds === option}
                          className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            rounds === option
                              ? "bg-surface text-fg shadow-sm"
                              : "text-muted hover:text-fg"
                          }`}
                        >
                          {option} posters
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 flex items-center gap-2.5 rounded-xl bg-subtle px-3.5 py-3 text-xs leading-relaxed text-muted">
                    {mode === "blitz" ? (
                      <BoltIcon className="h-4 w-4 shrink-0 text-accent" />
                    ) : (
                      <ClockIcon className="h-4 w-4 shrink-0 text-accent" />
                    )}
                    {mode === "blitz"
                      ? "One 60-second clock. Wrong answers cost 4 seconds, so guess carefully but fast."
                      : "The first poster gives you 18 seconds. Every next one is shorter. A timeout ends the run."}
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-2.5">
                  <button type="button" onClick={startSolo} className="btn-primary w-full py-3">
                    {mode === "classic" ? (
                      <PlayIcon className="h-4 w-4" />
                    ) : mode === "blitz" ? (
                      <BoltIcon className="h-4 w-4" />
                    ) : (
                      <ClockIcon className="h-4 w-4" />
                    )}
                    {mode === "classic"
                      ? "Start the reel"
                      : mode === "blitz"
                        ? "Start the blitz"
                        : "Start the run"}
                  </button>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={startLive}
                      disabled={creatingLive}
                      title="Same poster, same clock, live head-to-head — always classic rules"
                      className="btn-secondary"
                    >
                      <BoltIcon className="h-4 w-4" />
                      {creatingLive ? "Opening…" : "Live match"}
                    </button>
                    <button
                      type="button"
                      onClick={startChallenge}
                      title="Play first, then send your score link"
                      className="btn-secondary"
                    >
                      <UsersIcon className="h-4 w-4" />
                      Challenge a friend
                    </button>
                  </div>
                  {mode !== "classic" && (
                    <p className="text-xs text-muted">
                      Live matches are always classic. Challenge links carry your mode.
                    </p>
                  )}
                  {liveError && (
                    <p className="text-sm text-danger" role="alert">
                      {liveError}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted">
                    Four choices ·{" "}
                    {mode === "classic" ? `${rounds} posters` : GAME_MODE_META[mode].tagline}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <SkipIcon className="h-3.5 w-3.5" />
                    3 skips in classic
                  </span>
                </div>

                <div className="mt-5 border-t border-line pt-4">
                  <label
                    htmlFor="join-code"
                    className="label flex items-center gap-1.5"
                  >
                    <LinkIcon className="h-3.5 w-3.5" />
                    Got a challenge link or room code?
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="join-code"
                      value={joinValue}
                      onChange={(event) => {
                        setJoinValue(event.target.value);
                        setJoinError("");
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") joinChallenge();
                      }}
                      placeholder="Paste it here"
                      className="input"
                    />
                    <button
                      type="button"
                      onClick={joinChallenge}
                      className="btn-secondary shrink-0"
                    >
                      Open
                    </button>
                  </div>
                  {joinError && (
                    <p className="mt-2 text-sm text-danger" role="alert">
                      {joinError}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="h-full">
              <div className="card flex h-full flex-col overflow-hidden p-3">
                <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-screen">
                  <Poster
                    posterPath={HERO_MOVIE.poster_path}
                    title={HERO_MOVIE.title}
                    progress={0.06}
                    revealed={peek}
                    eager
                  />
                  <span className="badge absolute left-3 top-3 border-transparent bg-surface/90 text-fg backdrop-blur">
                    Preview
                  </span>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-3 px-1 pt-3">
                  <span className="text-sm text-muted">
                    {peek ? HERO_MOVIE.year : "Can you name it?"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPeek((value) => !value)}
                    className="btn-secondary btn-sm"
                    aria-pressed={peek}
                  >
                    <EyeIcon className="h-3.5 w-3.5" />
                    {peek ? "Hide" : "Peek"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="mt-20 scroll-mt-6 border-t border-line pt-10">
          <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
          <p className="mt-1 text-sm text-muted">No download. No signup. Just posters.</p>
          <div className="mt-7 grid gap-7 sm:grid-cols-3">
            <Rule
              number="01"
              icon={<EyeIcon className="h-4 w-4" />}
              title="The poster starts blurred"
              text="Each round opens with a heavily blurred poster. It stays that way until you answer, so trust your memory."
            />
            <Rule
              number="02"
              icon={<ClockIcon className="h-4 w-4" />}
              title="The clock keeps shrinking"
              text="You start with 22 seconds. Every next poster gives you a little less time. Miss the buzzer and the round is gone."
            />
            <Rule
              number="03"
              icon={<BoltIcon className="h-4 w-4" />}
              title="Speed is the whole game"
              text="Answer early to bank more points and chain correct answers for a streak bonus. Classic gives you three skips; blitz and endless live purely on the clock."
            />
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>Four choices per poster — pick the film before the clock runs out.</span>
            <span className="inline-flex items-center gap-1.5">
              <SkipIcon className="h-3.5 w-3.5" />
              3 skips in classic
            </span>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-center text-xs leading-relaxed text-muted">
        <p className="mb-1">
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
        <p>Poster artwork © their respective studios.</p>
      </footer>
    </div>
  );
}

function DailyStat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-subtle/60 px-3 py-2.5">
      <dt className="text-[11px] font-medium text-muted">{label}</dt>
      <dd className={`mt-0.5 text-lg font-semibold tabular-nums ${accent ? "text-accent" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

function paramFrom(input: string, key: string): string {
  try {
    return new URL(input).searchParams.get(key) ?? "";
  } catch {
    const match = input.match(new RegExp(`[?&]${key}=([^&#\\s]+)`));
    if (!match) return "";
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
}

/** Pull a live room code out of a pasted invite link or a bare code. */
function extractLiveCode(input: string): string {
  const value = input.trim();
  if (!value) return "";

  try {
    const url = new URL(value.includes("://") ? value : `https://blur.local/${value}`);
    const fromQuery = url.searchParams.get("r");
    if (fromQuery && /^[A-Za-z0-9]{4,8}$/.test(fromQuery)) return fromQuery.toUpperCase();
  } catch {
    /* not a URL; fall through */
  }

  const queryMatch = value.match(/[?&]r=([A-Za-z0-9]{4,8})/);
  if (queryMatch) return queryMatch[1].toUpperCase();

  return /^[A-Za-z0-9]{4,8}$/.test(value) ? value.toUpperCase() : "";
}

function Rule({
  number,
  icon,
  title,
  text,
}: {
  number: string;
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <article>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent">
          {icon}
        </span>
        <span className="text-xs font-semibold text-muted">{number}</span>
      </div>
      <h3 className="mt-3 text-base font-semibold">{title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
    </article>
  );
}
