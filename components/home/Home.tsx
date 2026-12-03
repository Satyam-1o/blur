"use client";

import { useMemo, useState } from "react";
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
import { createDailyCode, createGameCode } from "@/lib/game";
import { decodeGameCode, encodeGameCode, extractCode } from "@/lib/codec";
import { saveName } from "@/lib/storage";
import { saveIdentity } from "@/lib/live/identity";
import { useStore } from "@/lib/useStore";
import { ROUND_OPTIONS, type AnswerMode, type GameCode } from "@/lib/types";

const HERO_MOVIE =
  MOVIES.find((movie) => movie.title === "Spider-Man: Into the Spider-Verse") ??
  MOVIES[0];

export default function Home() {
  const router = useRouter();
  const store = useStore();
  const [typedName, setTypedName] = useState<string | null>(null);
  const [mode, setMode] = useState<AnswerMode>("typing");
  const [rounds, setRounds] = useState<number>(10);
  const [peek, setPeek] = useState(false);
  const [joinValue, setJoinValue] = useState("");
  const [joinError, setJoinError] = useState("");
  const [creatingLive, setCreatingLive] = useState(false);
  const [liveError, setLiveError] = useState("");

  const name = typedName ?? store.name;
  const recent = useMemo(() => store.history.slice(0, 5), [store.history]);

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
    launch(createDailyCode(MOVIES));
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
        body: JSON.stringify({ name, rounds, mode }),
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
      setLiveError("Could not reach the projector. Try again.");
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
    <div className="relative min-h-dvh overflow-x-hidden">
      <div className="paper-grain" aria-hidden />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Brand />
        <div className="flex items-center gap-3">
          {store.best > 0 && (
            <div className="hidden items-center gap-2 border-2 border-edge bg-butter px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] shadow-print-sm sm:flex">
              <TrophyIcon className="h-3.5 w-3.5" />
              Best&nbsp;{store.best.toLocaleString()}
            </div>
          )}
          <a
            href="#how"
            className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] underline decoration-edge/30 decoration-2 underline-offset-4 hover:text-flame hover:decoration-flame"
          >
            How it works
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <section className="grid items-center gap-12 pt-3 lg:grid-cols-[1.06fr_0.94fr] lg:gap-16 lg:pt-8">
          <div className="relative z-10">
            <div className="animate-rise inline-flex -rotate-2 items-center gap-2 border-2 border-edge bg-butter px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] shadow-print-sm">
              <SparkIcon className="h-3.5 w-3.5 text-flame" />
              Movie quiz · three skips · no mercy
            </div>

            <h1 className="animate-rise-2 mt-5 font-display text-[clamp(4rem,10vw,7.8rem)] uppercase leading-[0.82] tracking-[-0.015em]">
              Name
              <br />
              the film<span className="text-flame">.</span>
              <br />
              <span className="text-[0.55em] leading-none">Beat the blur.</span>
            </h1>

            <p className="animate-rise-3 mt-6 max-w-md text-[15px] leading-relaxed text-ink-soft sm:text-base">
              Every round opens with a blurred poster. It sharpens as the clock
              drains — so the earlier you name the film, the more points you bank.
            </p>

            <div className="animate-rise-3 mt-7 max-w-xl border-2 border-edge bg-paper-2 p-4 shadow-print sm:p-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <label htmlFor="player-name" className="block flex-1">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
                    Playing as
                  </span>
                  <input
                    id="player-name"
                    value={name}
                    onChange={(event) => setTypedName(event.target.value)}
                    onBlur={persistName}
                    maxLength={24}
                    placeholder="YOUR NAME"
                    autoComplete="nickname"
                    className="mt-1 w-full border-b-2 border-edge bg-transparent pb-1 font-display text-2xl uppercase tracking-wide text-ink placeholder:text-ink/25 focus:border-flame focus:outline-none"
                  />
                </label>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                  No signup
                </span>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
                    Answer style
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <ChoiceButton active={mode === "typing"} onClick={() => setMode("typing")}>
                      Type it
                    </ChoiceButton>
                    <ChoiceButton active={mode === "choice"} onClick={() => setMode("choice")}>
                      4 choices
                    </ChoiceButton>
                  </div>
                </div>
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
                    Reel length
                  </span>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {ROUND_OPTIONS.map((option) => (
                      <ChoiceButton
                        key={option}
                        active={rounds === option}
                        onClick={() => setRounds(option)}
                      >
                        {option}
                      </ChoiceButton>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={startSolo}
                  className="btn-press flex w-full items-center justify-center gap-2 border-2 border-edge bg-flame px-5 py-3.5 font-display text-xl uppercase tracking-[0.04em] text-paper shadow-print"
                >
                  <PlayIcon className="h-5 w-5" />
                  Start the reel
                </button>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={startLive}
                    disabled={creatingLive}
                    title="Same poster, same clock, live head-to-head"
                    className="btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge bg-cobalt px-5 py-3 font-display text-lg uppercase tracking-[0.04em] text-paper shadow-print disabled:cursor-wait disabled:opacity-60"
                  >
                    <BoltIcon className="h-4 w-4" />
                    {creatingLive ? "Opening room…" : "Live match"}
                  </button>
                  <button
                    type="button"
                    onClick={startChallenge}
                    title="Play first, then send your score link"
                    className="btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge bg-butter px-5 py-3 font-display text-lg uppercase tracking-[0.04em] text-ink shadow-print"
                  >
                    <UsersIcon className="h-4 w-4" />
                    Challenge a friend
                  </button>
                </div>
                {liveError && (
                  <p className="text-xs font-semibold text-bad" role="alert">
                    {liveError}
                  </p>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={startDaily}
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] underline decoration-2 underline-offset-4 hover:text-flame"
                >
                  <SparkIcon className="h-3.5 w-3.5" />
                  Play today&apos;s 10
                </button>
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
                  {mode === "typing" ? "Typing pays more" : "Four choices, faster"} · {rounds} posters
                </p>
              </div>

              <div className="mt-4 border-t-2 border-dashed border-edge/30 pt-3">
                <label
                  htmlFor="join-code"
                  className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-soft"
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  Got a challenge link or room code?
                </label>
                <div className="flex gap-2">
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
                    className="min-w-0 flex-1 border-2 border-edge bg-paper px-3 py-2 font-mono text-xs text-ink placeholder:font-sans placeholder:text-ink/40 focus:border-cobalt focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={joinChallenge}
                    className="btn-press shrink-0 border-2 border-edge bg-ink px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-paper"
                  >
                    Open
                  </button>
                </div>
                {joinError && (
                  <p className="mt-1.5 text-xs font-semibold text-bad" role="alert">
                    {joinError}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Poster on the wall */}
          <div className="relative isolate mx-auto w-[min(86vw,390px)] py-4 lg:mx-0 lg:justify-self-end">
            <div
              aria-hidden
              className="absolute inset-2 -z-10 translate-x-5 translate-y-5 bg-cobalt"
            />
            <div
              aria-hidden
              className="absolute inset-2 -z-10 -translate-x-3 -translate-y-3 rotate-[-2.5deg] border-2 border-edge bg-butter"
            />
            <div className="relative z-10 rotate-[1.2deg] border-[3px] border-edge bg-paper p-3 shadow-[10px_10px_0_0_var(--color-print-shadow)]">
              <div className="mb-2 flex items-center justify-between font-mono text-[9px] font-bold uppercase tracking-[0.16em]">
                <span>Frame 001</span>
                <span>?? / 250</span>
              </div>
              <div className="relative aspect-[2/3] overflow-hidden border-2 border-edge bg-screen">
                <Poster
                  posterPath={HERO_MOVIE.poster_path}
                  title={HERO_MOVIE.title}
                  progress={0.06}
                  revealed={peek}
                  eager
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around bg-ink py-1">
                  {Array.from({ length: 9 }).map((_, index) => (
                    <span key={index} className="h-1.5 w-2.5 bg-paper/90" />
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-around bg-ink py-1">
                  {Array.from({ length: 9 }).map((_, index) => (
                    <span key={index} className="h-1.5 w-2.5 bg-paper/90" />
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <span className="grid h-20 w-20 rotate-[-8deg] place-items-center rounded-full border-2 border-paper/80 bg-ink/45 font-display text-5xl text-paper backdrop-blur-[1px]">
                    ?
                  </span>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.14em] text-ink-soft">
                <span>35mm · color</span>
                <span>{peek ? HERO_MOVIE.year : "NO PEEKING"}</span>
              </div>
            </div>

            <div className="absolute -right-2 top-16 z-20 rotate-6 border-2 border-edge bg-flame px-3 py-1.5 font-display text-xl text-paper shadow-print-sm">
              22 SEC
            </div>
            <div className="absolute -left-3 bottom-24 z-20 -rotate-6 border-2 border-edge bg-paper px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] shadow-print-sm">
              3 skips
            </div>

            <button
              type="button"
              onClick={() => setPeek((value) => !value)}
              className="btn-press relative z-10 mx-auto mt-4 flex w-fit items-center gap-1.5 whitespace-nowrap border-2 border-edge bg-paper px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] shadow-print-sm hover:bg-butter"
              aria-pressed={peek}
            >
              <EyeIcon className="h-3.5 w-3.5" />
              {peek ? "Put the blur back" : "Peek at the poster"}
            </button>
          </div>
        </section>

        {/* Rules */}
        <section id="how" className="mt-20 scroll-mt-6">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-edge pb-3">
            <h2 className="font-display text-3xl uppercase tracking-[0.01em] sm:text-4xl">
              How the game works
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">
              No app · no download · just posters
            </p>
          </div>
          <div className="grid border-b-2 border-edge sm:grid-cols-3 sm:divide-x-2 sm:divide-edge">
            <Rule
              number="01"
              icon={<EyeIcon className="h-4 w-4" />}
              title="The poster starts foggy"
              text="Each round opens with a heavily blurred poster. It sharpens as the seconds drain, but the clock is always faster."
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
              text="Name it early to bank more points. Chain correct answers for a streak bonus, and spend your three skips wisely."
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
            <span>Type the title — small typos are fine. Or switch to four choices.</span>
            <span className="inline-flex items-center gap-1.5">
              <SkipIcon className="h-3.5 w-3.5" />
              3 skips per reel
            </span>
          </div>
        </section>

        {recent.length > 0 && (
          <section className="mt-12 max-w-2xl">
            <h2 className="mb-2 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
              <TrophyIcon className="h-3.5 w-3.5" />
              From your notebook
            </h2>
            <ul className="border-2 border-edge bg-paper-2 shadow-print-sm">
              {recent.map((entry, index) => (
                <li
                  key={`${entry.date}-${index}`}
                  className="flex items-center justify-between gap-3 border-b-2 border-dashed border-edge/25 px-3 py-2.5 text-sm last:border-b-0"
                >
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
                    {new Date(entry.date).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="flex-1 text-xs text-ink-soft">
                    {entry.correct}/{entry.total} correct ·{" "}
                    {entry.mode === "typing" ? "typed" : "4 choices"}
                  </span>
                  <span className="font-mono text-sm font-bold text-flame">
                    {entry.score.toLocaleString()} pts
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-center font-mono text-[9px] uppercase leading-relaxed tracking-[0.1em] text-ink-soft/80">
        <p className="mb-1">
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
        <p>Poster artwork © their respective studios. Built for people who argue about films.</p>
      </footer>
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

function ChoiceButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`border-2 border-edge px-2 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] transition-colors ${
        active
          ? "bg-ink text-paper"
          : "bg-paper text-ink-soft hover:bg-butter hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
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
    <article className="relative border-b-2 border-edge px-1 py-5 last:border-b-0 sm:border-b-0 sm:px-5 sm:py-6 first:sm:pl-0 last:sm:pr-0">
      <div className="flex items-start justify-between">
        <span className="font-display text-5xl leading-none text-flame">{number}</span>
        <span className="grid h-8 w-8 place-items-center border-2 border-edge bg-paper-2">
          {icon}
        </span>
      </div>
      <h3 className="mt-3 font-display text-xl uppercase tracking-[0.01em]">{title}</h3>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-soft">{text}</p>
    </article>
  );
}