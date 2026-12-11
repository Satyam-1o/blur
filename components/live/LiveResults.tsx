"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { MOVIE_BY_ID, posterUrl } from "@/lib/movies";
import type { LiveState } from "@/lib/live/types";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  ArrowRightIcon,
  CheckIcon,
  FlameIcon,
  SkipIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/Icons";

interface LiveResultsProps {
  state: LiveState;
  myPid: string;
  busy: boolean;
  error: string;
  onRematch: () => void;
  onExit: () => void;
}

const MARK_STYLE: Record<string, string> = {
  C: "bg-success text-on-success",
  X: "bg-accent text-on-accent",
  S: "bg-subtle text-muted",
};

export function LiveResults({ state, myPid, busy, error, onRematch, onExit }: LiveResultsProps) {
  const ranked = [...state.players].sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score ?? 0;
  const winners = ranked.filter((player) => player.score === top);
  const iWon = winners.some((player) => player.pid === myPid);
  const tie = winners.length > 1;
  const isHost = state.hostPid === myPid;

  const answerSource = state.players.find((player) => player.answers.length > 0) ?? null;
  const rounds = answerSource
    ? [...answerSource.answers].sort((a, b) => a.roundIndex - b.roundIndex)
    : [];

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <Brand size="sm" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/" onClick={onExit} className="btn-secondary btn-sm">
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 pb-14">
        <div className="animate-fade-in">
          <div className="text-sm text-muted">
            Live match · final scorecard · room {state.id}
          </div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            {tie ? "A dead heat." : iWon ? "You take it." : `${winners[0]?.name ?? "Rival"} takes it.`}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            {tie
              ? "Same score, same reel. Someone has to break the tie."
              : iWon
                ? "Clean run. Send the rematch and defend it."
                : "The blur won this time. Run it back."}
          </p>
        </div>

        <section className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {ranked.map((player, index) => {
            const mine = player.pid === myPid;
            const winner = player.score === top;
            return (
              <article
                key={player.pid}
                className={`card p-4 ${mine ? "border-accent/30 bg-accent-soft" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                        winner ? "bg-accent text-on-accent" : "bg-subtle text-muted"
                      }`}
                    >
                      {winner ? <TrophyIcon className="h-4 w-4" /> : index + 1}
                    </span>
                    <span className="truncate text-base font-semibold">
                      {player.name}
                      {mine && <span className="text-xs font-medium text-accent"> you</span>}
                    </span>
                  </div>
                  <div className="text-right text-2xl font-semibold tabular-nums">
                    {player.score.toLocaleString()}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 border-t border-line pt-2 text-xs text-muted">
                  <span className="inline-flex items-center gap-1">
                    <CheckIcon className="h-3 w-3" /> {player.correct}/{state.rounds}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FlameIcon className="h-3 w-3" /> ×{player.bestStreak}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <SkipIcon className="h-3 w-3" /> {player.skipsLeft} left
                  </span>
                </div>
              </article>
            );
          })}
        </section>

        {rounds.length > 0 && (
          <section className="mt-8">
            <div className="flex items-end justify-between border-b border-line pb-2">
              <h2 className="text-lg font-semibold tracking-tight">The reel</h2>
              <span className="text-xs text-muted">{state.rounds} posters</span>
            </div>

            <div className="card anim-rise mt-3 overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-subtle">
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Round
                    </th>
                    <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                      Film
                    </th>
                    {state.players.map((player) => (
                      <th
                        key={player.pid}
                        className="px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.1em] text-muted"
                      >
                        {player.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((round) => {
                    const movie = MOVIE_BY_ID.get(round.movieId);
                    return (
                      <tr key={round.roundIndex} className="border-b border-line last:border-b-0">
                        <td className="px-3 py-2 text-xs tabular-nums text-muted">
                          {String(round.roundIndex + 1).padStart(2, "0")}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            {movie && (
                              <img
                                src={posterUrl(movie.poster_path, "w342")}
                                alt=""
                                loading="lazy"
                                className="h-12 w-8 shrink-0 rounded object-cover"
                              />
                            )}
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium leading-tight">
                                {movie?.title ?? "Unknown film"}
                              </span>
                              <span className="text-xs text-muted">
                                {movie?.year ?? ""}
                              </span>
                            </span>
                          </div>
                        </td>
                        {state.players.map((player) => {
                          const entry = player.answers.find(
                            (answer) => answer.roundIndex === round.roundIndex,
                          );
                          const mark = !entry
                            ? "—"
                            : entry.status === "correct"
                              ? "C"
                              : entry.status === "skipped"
                                ? "S"
                                : "X";
                          return (
                            <td key={player.pid} className="px-3 py-2 text-center">
                              <span
                                className={`inline-grid h-5 w-5 place-items-center rounded text-[10px] font-semibold ${
                                  MARK_STYLE[mark] ?? "bg-subtle text-muted"
                                }`}
                                title={entry ? `${entry.status} · +${entry.points}` : "no answer"}
                              >
                                {mark}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {error && (
          <p className="mt-4 text-center text-sm text-danger" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {isHost ? (
            <button
              type="button"
              onClick={onRematch}
              disabled={busy}
              className="btn-primary flex-1 py-3"
            >
              <ArrowRightIcon className="h-4 w-4" />
              Run it back
            </button>
          ) : (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line px-4 py-3 text-center text-sm text-muted">
              Waiting for {state.players.find((player) => player.isHost)?.name ?? "the host"} to
              run it back
            </div>
          )}
          <Link href="/" onClick={onExit} className="btn-secondary flex-1 py-3">
            <UsersIcon className="h-4 w-4" />
            New match
          </Link>
        </div>
      </main>
    </div>
  );
}
