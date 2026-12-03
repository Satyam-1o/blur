"use client";

import Link from "next/link";
import { Brand } from "@/components/Brand";
import { Poster } from "@/components/Poster";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Hud } from "@/components/game/Hud";
import { SkipIcon, UsersIcon, XIcon } from "@/components/ui/Icons";
import type { LiveState } from "@/lib/live/types";
import { LIVE_REVEAL_MS } from "@/lib/live/types";
import type { Movie, RoundStatus } from "@/lib/types";
import { TOTAL_SKIPS } from "@/lib/game";
import { Scoreboard } from "@/components/live/Scoreboard";
import { LiveAnswerPanel } from "@/components/live/LiveAnswerPanel";

interface LiveBoardProps {
  state: LiveState;
  myPid: string;
  remaining: number;
  revealRemaining: number;
  busy: boolean;
  error: string;
  onGuess: (guess: string) => Promise<boolean>;
  onPick: (movie: Movie) => void;
  onSkip: () => void;
  onExit: () => void;
}

const STATUS_COPY: Record<RoundStatus, string> = {
  correct: "Got it",
  wrong: "Missed",
  timeout: "Time's up",
  skipped: "Skipped",
};

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function LiveBoard({
  state,
  myPid,
  remaining,
  revealRemaining,
  busy,
  error,
  onGuess,
  onPick,
  onSkip,
  onExit,
}: LiveBoardProps) {
  const me = state.players.find((player) => player.pid === myPid);
  const phase = state.phase;
  const timeLimit = state.roundLimitMs || 1;
  const progress = phase === "reveal" ? 1 : clamp(1 - remaining / timeLimit);
  const locked = me?.locked ?? false;
  const timedOut = phase === "round" && remaining <= 0;
  const isLast = state.roundIndex + 1 >= state.rounds;
  const myAnswer = me?.answers.find((answer) => answer.roundIndex === state.roundIndex) ?? null;
  const hudRemaining = phase === "round" ? remaining : phase === "reveal" ? revealRemaining : 0;
  const hudLimit = phase === "reveal" ? LIVE_REVEAL_MS : timeLimit;

  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="paper-grain" aria-hidden />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <Brand size="sm" />
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 border-2 border-edge bg-butter px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] shadow-print-sm sm:inline-flex">
            <UsersIcon className="h-3 w-3" />
            Live · {state.id}
          </span>
          <ThemeToggle />
          <Link
            href="/"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 border-2 border-edge bg-paper px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] shadow-print-sm transition-colors hover:bg-flame hover:text-paper"
          >
            <XIcon className="h-3 w-3" />
            Quit
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 sm:px-5">
        <div className="mb-3">
          <Scoreboard players={state.players} myPid={myPid} phase={phase} />
        </div>

        <Hud
          round={state.roundIndex + 1}
          rounds={state.rounds}
          score={me?.score ?? 0}
          streak={me?.streak ?? 0}
          skipsLeft={me?.skipsLeft ?? 0}
          remainingMs={hudRemaining}
          timeLimitMs={hudLimit}
        />

        <div className="mt-4 grid gap-5 sm:mt-5 lg:grid-cols-[minmax(0,350px)_1fr] lg:items-start lg:gap-6">
          <div className="relative isolate mx-auto w-full max-w-[190px] sm:max-w-[220px] lg:sticky lg:top-4 lg:mx-0 lg:max-w-none">
            <div
              aria-hidden
              className="absolute inset-0 -z-10 translate-x-2 translate-y-2 bg-cobalt sm:translate-x-2.5 sm:translate-y-2.5"
            />
            <div className="relative z-10 border-2 border-edge bg-paper p-1.5 shadow-print-sm sm:p-2">
              <div className="mb-1.5 hidden items-center justify-between font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-ink-soft sm:flex">
                <span>Frame {String(state.roundIndex + 1).padStart(3, "0")}</span>
                <span>{state.mode === "typing" ? "Type it" : "4 choices"}</span>
              </div>
              <div className="relative aspect-[2/3] overflow-hidden border-2 border-edge bg-screen">
                {state.posterPath && (
                  <Poster
                    posterPath={state.posterPath}
                    title={state.answer?.title ?? "Mystery film"}
                    progress={progress}
                    revealed={phase === "reveal"}
                    eager
                  />
                )}
                <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around bg-ink py-1">
                  {Array.from({ length: 7 }).map((_, index) => (
                    <span key={index} className="h-1.5 w-2.5 bg-paper/90" />
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-around bg-ink py-1">
                  {Array.from({ length: 7 }).map((_, index) => (
                    <span key={index} className="h-1.5 w-2.5 bg-paper/90" />
                  ))}
                </div>
              </div>
              <div className="mt-1.5 hidden items-center justify-between font-mono text-[8px] uppercase tracking-[0.12em] text-ink-soft sm:flex">
                <span>{phase === "reveal" ? "Developed" : "Sharpening"}</span>
                <span>{phase === "reveal" ? "Answer" : "Shared clock"}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl uppercase leading-none tracking-[0.01em] sm:text-4xl">
                  {phase === "reveal" ? "Developed." : "Which film?"}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  {phase === "reveal"
                    ? "Everyone sees the same poster. The next one opens in a moment."
                    : state.mode === "typing"
                      ? "Type the title. Typos are fine. Beat everyone to it."
                      : "Pick the film. Everyone sees the same options."}
                </p>
              </div>
              <span className="hidden shrink-0 border-2 border-edge bg-paper-2 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] sm:block">
                Round {state.roundIndex + 1}
              </span>
            </div>

            {phase === "reveal" ? (
              <RevealCard state={state} myPid={myPid} isLast={isLast} revealRemaining={revealRemaining} />
            ) : locked ? (
              <div className="animate-rise border-2 border-edge bg-paper-2 p-5 shadow-print">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
                  {myAnswer ? STATUS_COPY[myAnswer.status] : "Locked in"}
                </div>
                <div className="mt-1 font-display text-3xl uppercase leading-none">
                  Locked in.
                </div>
                <p className="mt-2 text-sm text-ink-soft">
                  Waiting for the other players. The round reveals the moment everyone is in — or
                  when the clock runs out.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  {state.players.map((player) => (
                    <span
                      key={player.pid}
                      className={`border-2 border-edge px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.08em] ${
                        player.locked ? "bg-good text-paper" : "bg-paper"
                      }`}
                    >
                      {player.name} {player.locked ? "✓" : "…"}
                    </span>
                  ))}
                </div>
              </div>
            ) : timedOut ? (
              <div className="animate-rise border-2 border-bad bg-bad/10 p-5 shadow-print-sm">
                <div className="font-display text-2xl uppercase text-bad">Time&apos;s up.</div>
                <p className="mt-1 text-sm text-ink-soft">
                  The blur is clearing. Waiting for the reveal…
                </p>
              </div>
            ) : (
              <LiveAnswerPanel
                key={state.roundIndex}
                state={state}
                disabled={busy || phase !== "round"}
                onGuess={onGuess}
                onPick={onPick}
              />
            )}

            {error && (
              <p className="text-xs font-semibold text-bad" role="alert">
                {error}
              </p>
            )}

            {phase === "round" && !locked && !timedOut && (
              <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-edge/30 pt-3">
                <button
                  type="button"
                  onClick={onSkip}
                  disabled={busy || (me?.skipsLeft ?? 0) <= 0}
                  className="btn-press inline-flex items-center gap-2 border-2 border-edge bg-paper px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] shadow-print-sm transition-colors hover:bg-flame hover:text-paper disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-paper disabled:hover:text-ink"
                >
                  <SkipIcon className="h-3.5 w-3.5" />
                  Burn a skip
                  <span className="text-ink-soft">({me?.skipsLeft ?? 0} left)</span>
                </button>
                <div className="flex items-center gap-1.5" aria-hidden>
                  {Array.from({ length: TOTAL_SKIPS }).map((_, index) => (
                    <span
                      key={index}
                      className={`h-2.5 w-2.5 border-2 border-edge ${
                        index < (me?.skipsLeft ?? 0) ? "bg-butter" : "bg-ink/15"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function RevealCard({
  state,
  myPid,
  isLast,
  revealRemaining,
}: {
  state: LiveState;
  myPid: string;
  isLast: boolean;
  revealRemaining: number;
}) {
  const answer = state.answer;
  const mine = state.players.find((player) => player.pid === myPid);
  const myAnswer = mine?.answers.find((entry) => entry.roundIndex === state.roundIndex) ?? null;

  return (
    <div className="animate-rise border-2 border-edge bg-paper-2 p-4 shadow-print sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`animate-stamp inline-flex origin-left items-center gap-2 border-2 border-edge px-3 py-1.5 font-display text-xl uppercase tracking-[0.03em] ${
            myAnswer?.status === "correct"
              ? "bg-good text-paper"
              : myAnswer?.status === "skipped"
                ? "bg-paper-3 text-ink"
                : "bg-flame text-paper"
          }`}
        >
          {myAnswer ? STATUS_COPY[myAnswer.status] : "Watching"}
        </span>
        <div className="text-right">
          <div
            className={`font-display text-3xl leading-none tabular-nums ${
              myAnswer?.status === "correct" ? "text-flame" : "text-ink/25"
            }`}
          >
            +{myAnswer?.points ?? 0}
          </div>
          <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-soft">
            points
          </div>
        </div>
      </div>

      <div className="mt-3 border-t-2 border-dashed border-edge/30 pt-3">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">
          The answer
        </div>
        <div className="mt-0.5 font-display text-2xl uppercase leading-tight tracking-[0.01em]">
          {answer?.title ?? "—"}{" "}
          {answer && (
            <span className="font-sans text-sm font-normal normal-case tracking-normal text-ink-soft">
              ({answer.year})
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        {state.players.map((player) => {
          const answerEntry = player.answers.find(
            (entry) => entry.roundIndex === state.roundIndex,
          );
          return (
            <div
              key={player.pid}
              className="flex items-center justify-between gap-2 border-2 border-edge/25 bg-paper px-2 py-1.5"
            >
              <span className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.06em]">
                {player.name}
                {player.pid === myPid && <span className="text-flame"> (you)</span>}
              </span>
              <span className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.06em] text-ink-soft">
                {answerEntry && answerEntry.guess && (
                  <span className="max-w-[9rem] truncate normal-case tracking-normal">
                    {answerEntry.guess}
                  </span>
                )}
                <span
                  className={`font-bold ${
                    answerEntry?.status === "correct" ? "text-good" : "text-flame"
                  }`}
                >
                  {answerEntry ? STATUS_COPY[answerEntry.status] : "—"}
                </span>
                <span className="tabular-nums text-ink">+{answerEntry?.points ?? 0}</span>
              </span>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
        {isLast
          ? "Final scores in a moment…"
          : `Next poster in ${Math.max(1, Math.ceil(revealRemaining / 1000))}s…`}
      </p>
    </div>
  );
}