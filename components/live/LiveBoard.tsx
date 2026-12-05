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
import { MOVIE_BY_ID } from "@/lib/movies";
import { Scoreboard } from "@/components/live/Scoreboard";
import { ChoiceAnswer } from "@/components/game/ChoiceAnswer";

interface LiveBoardProps {
  state: LiveState;
  myPid: string;
  remaining: number;
  revealRemaining: number;
  busy: boolean;
  error: string;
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
  onPick,
  onSkip,
  onExit,
}: LiveBoardProps) {
  const me = state.players.find((player) => player.pid === myPid);
  const phase = state.phase;
  const choices = (state.choices ?? [])
    .map((id) => MOVIE_BY_ID.get(id))
    .filter((movie): movie is Movie => Boolean(movie));
  const timeLimit = state.roundLimitMs || 1;
  const progress = phase === "reveal" ? 1 : clamp(1 - remaining / timeLimit);
  const locked = me?.locked ?? false;
  const timedOut = phase === "round" && remaining <= 0;
  const isLast = state.roundIndex + 1 >= state.rounds;
  const myAnswer = me?.answers.find((answer) => answer.roundIndex === state.roundIndex) ?? null;
  const hudRemaining = phase === "round" ? remaining : phase === "reveal" ? revealRemaining : 0;
  const hudLimit = phase === "reveal" ? LIVE_REVEAL_MS : timeLimit;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 py-5">
        <Brand size="sm" />
        <div className="flex items-center gap-2">
          <span className="badge hidden sm:inline-flex">
            <UsersIcon className="h-3 w-3" />
            Live · {state.id}
          </span>
          <ThemeToggle />
          <Link
            href="/"
            onClick={onExit}
            className="btn-secondary btn-sm"
          >
            <XIcon className="h-3.5 w-3.5" />
            Quit
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-12">
        <div className="mb-3">
          <Scoreboard players={state.players} myPid={myPid} phase={phase} />
        </div>

        <Hud
          round={state.roundIndex + 1}
          rounds={state.rounds}
          score={me?.score ?? 0}
          streak={me?.streak ?? 0}
          correct={me?.correct ?? 0}
          bestStreak={me?.bestStreak ?? 0}
          skipsLeft={me?.skipsLeft ?? 0}
          remainingMs={hudRemaining}
          timeLimitMs={hudLimit}
        />

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr] lg:items-start">
          <div className="mx-auto w-full max-w-[220px] lg:sticky lg:top-6 lg:mx-0 lg:max-w-none">
            <div className="card overflow-hidden p-2">
              <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-screen">
                {state.posterPath && (
                  <Poster
                    posterPath={state.posterPath}
                    title={state.answer?.title ?? "Mystery film"}
                    progress={progress}
                    revealed={phase === "reveal"}
                    eager
                  />
                )}
                <span className="badge absolute left-2 top-2 border-transparent bg-surface/90 text-fg backdrop-blur">
                  Round {state.roundIndex + 1}
                </span>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-xs text-muted">
              <span>{phase === "reveal" ? "Revealed" : "Sharpening"}</span>
              <span>{phase === "reveal" ? "Answer" : "Shared clock"}</span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {phase === "reveal" ? "The answer" : "Which film?"}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {phase === "reveal"
                  ? "Everyone sees the same poster. The next one opens in a moment."
                  : "Pick the film. Everyone sees the same options."}
              </p>
            </div>

            {phase === "reveal" ? (
              <RevealCard state={state} myPid={myPid} isLast={isLast} revealRemaining={revealRemaining} />
            ) : locked ? (
              <div className="card animate-fade-in p-5">
                <div className="label">{myAnswer ? STATUS_COPY[myAnswer.status] : "Locked in"}</div>
                <div className="mt-1 text-xl font-semibold">Locked in.</div>
                <p className="mt-2 text-sm text-muted">
                  Waiting for the other players. The round reveals the moment everyone is in — or
                  when the clock runs out.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {state.players.map((player) => (
                    <span
                      key={player.pid}
                      className={`badge ${
                        player.locked ? "badge-success" : ""
                      }`}
                    >
                      {player.name} {player.locked ? "✓" : "…"}
                    </span>
                  ))}
                </div>
              </div>
            ) : timedOut ? (
              <div className="card animate-fade-in border-danger/30 bg-danger-soft p-5">
                <div className="text-lg font-semibold text-danger">Time&apos;s up.</div>
                <p className="mt-1 text-sm text-muted">
                  The blur is clearing. Waiting for the reveal…
                </p>
              </div>
            ) : (
              <ChoiceAnswer
                key={state.roundIndex}
                choices={choices}
                disabled={busy || phase !== "round"}
                onPick={onPick}
              />
            )}

            {error && (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            )}

            {phase === "round" && !locked && !timedOut && (
              <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={onSkip}
                  disabled={busy || (me?.skipsLeft ?? 0) <= 0}
                  className="btn-ghost btn-sm"
                >
                  <SkipIcon className="h-3.5 w-3.5" />
                  Burn a skip
                  <span className="text-muted">({me?.skipsLeft ?? 0} left)</span>
                </button>
                <div className="flex items-center gap-1.5" aria-hidden>
                  {Array.from({ length: TOTAL_SKIPS }).map((_, index) => (
                    <span
                      key={index}
                      className={`h-1.5 w-5 rounded-full ${
                        index < (me?.skipsLeft ?? 0) ? "bg-accent" : "bg-line"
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

  const badge =
    myAnswer?.status === "correct"
      ? "badge-success"
      : myAnswer?.status === "skipped"
        ? "badge"
        : "badge-danger";

  return (
    <div className="card animate-fade-in p-5">
      <div className="flex items-start justify-between gap-3">
        <span className={badge}>
          {myAnswer ? STATUS_COPY[myAnswer.status] : "Watching"}
        </span>
        <div className="text-right">
          <div
            className={`text-2xl font-semibold tabular-nums ${
              myAnswer?.status === "correct" ? "text-accent" : "text-muted"
            }`}
          >
            +{myAnswer?.points ?? 0}
          </div>
          <div className="text-xs text-muted">points</div>
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="label">The answer</div>
        <div className="mt-1 text-xl font-semibold leading-tight">
          {answer?.title ?? "—"}{" "}
          {answer && (
            <span className="text-sm font-normal text-muted">({answer.year})</span>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-1.5">
        {state.players.map((player) => {
          const answerEntry = player.answers.find(
            (entry) => entry.roundIndex === state.roundIndex,
          );
          return (
            <div
              key={player.pid}
              className="flex items-center justify-between gap-2 rounded-lg bg-subtle px-3 py-2"
            >
              <span className="truncate text-sm font-medium">
                {player.name}
                {player.pid === myPid && <span className="text-accent"> (you)</span>}
              </span>
              <span className="flex items-center gap-2 text-xs text-muted">
                {answerEntry && answerEntry.guess && (
                  <span className="max-w-[9rem] truncate">{answerEntry.guess}</span>
                )}
                <span
                  className={`font-semibold ${
                    answerEntry?.status === "correct" ? "text-success" : "text-accent"
                  }`}
                >
                  {answerEntry ? STATUS_COPY[answerEntry.status] : "—"}
                </span>
                <span className="tabular-nums text-fg">+{answerEntry?.points ?? 0}</span>
              </span>
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        {isLast
          ? "Final scores in a moment…"
          : `Next poster in ${Math.max(1, Math.ceil(revealRemaining / 1000))}s…`}
      </p>
    </div>
  );
}
