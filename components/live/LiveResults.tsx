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
  C: "bg-good text-paper",
  X: "bg-flame text-paper",
  S: "bg-paper-3 text-ink",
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
    <div className="relative min-h-dvh">
      <div className="paper-grain" aria-hidden />
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-4 sm:px-5">
        <Brand size="sm" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/"
            onClick={onExit}
            className="border-2 border-edge bg-paper px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] shadow-print-sm transition-colors hover:bg-butter"
          >
            Box office
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 pb-14 sm:px-5">
        <div className="animate-rise">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
            Live match · final scorecard · room {state.id}
          </div>
          <h1 className="mt-1 font-display text-4xl uppercase leading-none sm:text-5xl">
            {tie ? "A dead heat." : iWon ? "You take it." : `${winners[0]?.name ?? "Rival"} takes it.`}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            {tie
              ? "Same score, same reel. Someone has to break the tie."
              : iWon
                ? "Clean screening. Send the rematch and defend it."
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
                className={`border-2 border-edge p-4 shadow-print-sm ${
                  mine ? "bg-butter" : "bg-paper"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`grid h-7 w-7 place-items-center border-2 border-edge font-mono text-xs font-bold ${
                        winner ? "bg-flame text-paper" : "bg-paper-2"
                      }`}
                    >
                      {winner ? <TrophyIcon className="h-4 w-4" /> : index + 1}
                    </span>
                    <span className="font-display text-xl uppercase leading-none">
                      {player.name}
                      {mine && <span className="font-mono text-[9px] text-flame"> you</span>}
                    </span>
                  </div>
                  <div className="text-right font-display text-3xl leading-none tabular-nums">
                    {player.score.toLocaleString()}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 border-t-2 border-dashed border-edge/25 pt-2 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-soft">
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
          <section className="mt-7">
            <div className="flex items-end justify-between border-b-2 border-edge pb-2">
              <h2 className="font-display text-2xl uppercase tracking-[0.01em]">The reel, developed</h2>
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
                {state.rounds} posters
              </span>
            </div>

            <div className="mt-3 overflow-x-auto border-2 border-edge bg-paper shadow-print-sm">
              <table className="w-full min-w-[34rem] border-collapse text-left">
                <thead>
                  <tr className="border-b-2 border-edge bg-ink text-paper">
                    <th className="px-2 py-2 font-mono text-[8px] font-bold uppercase tracking-[0.12em]">
                      Round
                    </th>
                    <th className="px-2 py-2 font-mono text-[8px] font-bold uppercase tracking-[0.12em]">
                      Film
                    </th>
                    {state.players.map((player) => (
                      <th
                        key={player.pid}
                        className="px-2 py-2 text-center font-mono text-[8px] font-bold uppercase tracking-[0.1em]"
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
                      <tr key={round.roundIndex} className="border-b-2 border-dashed border-edge/25 last:border-b-0">
                        <td className="px-2 py-1.5 font-mono text-[10px] tabular-nums text-ink-soft">
                          {String(round.roundIndex + 1).padStart(2, "0")}
                        </td>
                        <td className="px-2 py-1.5">
                          <div className="flex items-center gap-2">
                            {movie && (
                              <img
                                src={posterUrl(movie.poster_path, "w342")}
                                alt=""
                                loading="lazy"
                                className="h-12 w-8 shrink-0 border border-edge/30 object-cover"
                              />
                            )}
                            <span className="min-w-0">
                              <span className="block truncate font-display text-sm uppercase leading-tight">
                                {movie?.title ?? "Unknown film"}
                              </span>
                              <span className="font-mono text-[8px] uppercase tracking-[0.06em] text-ink-soft">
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
                            <td key={player.pid} className="px-2 py-1.5 text-center">
                              <span
                                className={`inline-grid h-5 w-5 place-items-center border border-edge font-mono text-[9px] font-bold ${
                                  MARK_STYLE[mark] ?? "bg-paper text-ink-soft"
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
          <p className="mt-4 text-center text-xs font-semibold text-bad" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {isHost ? (
            <button
              type="button"
              onClick={onRematch}
              disabled={busy}
              className="btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge bg-flame px-5 py-3.5 font-display text-lg uppercase tracking-[0.04em] text-paper shadow-print-sm disabled:opacity-50"
            >
              <ArrowRightIcon className="h-4 w-4" />
              Run it back
            </button>
          ) : (
            <div className="flex flex-1 items-center justify-center border-2 border-dashed border-edge/40 px-4 py-3.5 text-center font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
              Waiting for {state.players.find((player) => player.isHost)?.name ?? "the host"} to run it back
            </div>
          )}
          <Link
            href="/"
            onClick={onExit}
            className="btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge bg-paper px-5 py-3.5 font-display text-lg uppercase tracking-[0.04em] shadow-print-sm hover:bg-paper-2"
          >
            <UsersIcon className="h-4 w-4" />
            New match
          </Link>
        </div>
      </main>
    </div>
  );
}