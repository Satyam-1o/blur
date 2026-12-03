"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { GameResult, RoundResult } from "@/lib/types";
import { MOVIE_BY_ID, posterUrl } from "@/lib/movies";
import { scoreTitle } from "@/lib/game";
import { CopyField } from "@/components/ui/CopyField";
import { Brand } from "@/components/Brand";
import {
  ArrowRightIcon,
  CheckIcon,
  FlameIcon,
  SkipIcon,
  SparkIcon,
  TrophyIcon,
  UsersIcon,
  XIcon,
} from "@/components/ui/Icons";

interface ResultsProps {
  result: GameResult;
  roundResults: RoundResult[];
  shareLink: string;
  rival: GameResult | null;
  isNewBest: boolean;
  challengeIntent: boolean;
  onPlayAgain: () => void;
}

export function Results({
  result,
  roundResults,
  shareLink,
  rival,
  isNewBest,
  challengeIntent,
  onPlayAgain,
}: ResultsProps) {
  const winner = rival
    ? result.score === rival.score
      ? "tie"
      : result.score > rival.score
        ? "me"
        : "rival"
    : null;
  const margin = rival ? Math.abs(result.score - rival.score) : 0;

  return (
    <div className="animate-rise mx-auto w-full max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
            Official scorecard ·{" "}
            {new Date(result.date).toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
            })}
          </div>
          <h1 className="mt-1 font-display text-4xl uppercase leading-none sm:text-5xl">
            {result.name || "Player"}&apos;s screening
          </h1>
        </div>
        {isNewBest && (
          <div className="animate-stamp rotate-[-3deg] border-2 border-edge bg-butter px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] shadow-print-sm">
            <SparkIcon className="mr-1 inline h-3.5 w-3.5" />
            New personal best
          </div>
        )}
      </div>

      <div className="mt-4 border-2 border-edge bg-paper-2 shadow-print">
        <div className="flex items-center justify-between border-b-2 border-edge bg-ink px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-paper">
          <span>Blur / box office receipt</span>
          <span className="text-butter">
            {result.mode === "typing" ? "Typed" : "4 choices"} · {result.rounds} reels
          </span>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-end sm:p-6">
          <div>
            <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">
              Total score
            </div>
            <div className="font-display text-[clamp(4.4rem,14vw,7rem)] leading-[0.78] tabular-nums">
              {result.score.toLocaleString()}
            </div>
            <p className="mt-2 max-w-sm text-sm font-semibold text-ink-soft">
              {scoreTitle(result)}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:w-48 sm:grid-cols-1">
            <Stat
              label="Correct"
              value={`${result.correct}/${result.rounds}`}
              icon={<CheckIcon className="h-3.5 w-3.5" />}
            />
            <Stat
              label="Best streak"
              value={`×${result.bestStreak}`}
              icon={<FlameIcon className="h-3.5 w-3.5" />}
            />
            <Stat
              label="Skips used"
              value={`${result.skips}`}
              icon={<SkipIcon className="h-3.5 w-3.5" />}
            />
          </div>
        </div>
      </div>

      {rival && (
        <section className="mt-5 border-2 border-edge bg-paper shadow-print-sm">
          <div className="flex items-center justify-between border-b-2 border-edge bg-cobalt px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-paper">
            <span className="inline-flex items-center gap-1.5">
              <UsersIcon className="h-3.5 w-3.5" />
              Head to head
            </span>
            <span>Same posters</span>
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 p-4 sm:gap-4 sm:p-5">
            <DuelSide
              name={result.name || "You"}
              score={result.score}
              correct={result.correct}
              rounds={result.rounds}
              highlight={winner === "me"}
              you
            />
            <div className="grid place-items-center">
              <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-edge bg-flame font-display text-sm text-paper">
                VS
              </span>
            </div>
            <DuelSide
              name={rival.name || "Rival"}
              score={rival.score}
              correct={rival.correct}
              rounds={rival.rounds}
              highlight={winner === "rival"}
            />
          </div>
          <div className="border-t-2 border-dashed border-edge/30 px-4 py-3 text-center font-mono text-[10px] font-bold uppercase tracking-[0.1em]">
            {winner === "tie"
              ? "A dead heat. Run it back."
              : winner === "me"
                ? `You take it by ${margin.toLocaleString()} points.`
                : `${rival.name || "Your rival"} takes it by ${margin.toLocaleString()} points.`}
          </div>
        </section>
      )}

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-edge pb-2">
          <h2 className="font-display text-2xl uppercase tracking-[0.01em]">The reel, developed</h2>
          <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
            {result.marks.split("").join(" · ")}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {roundResults.map((entry, index) => {
            const movie = MOVIE_BY_ID.get(entry.movieId);
            if (!movie) return null;
            const correct = entry.status === "correct";
            const skipped = entry.status === "skipped";
            return (
              <article
                key={`${entry.movieId}-${index}`}
                className={`border-2 bg-paper ${
                  correct ? "border-good" : skipped ? "border-edge/30" : "border-flame"
                }`}
              >
                <div className="relative aspect-[2/3] overflow-hidden border-b-2 border-edge/20 bg-screen">
                  <img
                    src={posterUrl(movie.poster_path, "w342")}
                    alt={`${movie.title} poster`}
                    loading="lazy"
                    className={`h-full w-full object-cover ${
                      correct ? "" : skipped ? "opacity-75" : "opacity-80 grayscale-[35%]"
                    }`}
                  />
                  <span
                    className={`absolute right-1 top-1 grid h-5 w-5 place-items-center border border-edge text-paper ${
                      correct ? "bg-good" : skipped ? "bg-ink" : "bg-flame"
                    }`}
                  >
                    {correct ? (
                      <CheckIcon className="h-3 w-3" />
                    ) : skipped ? (
                      <SkipIcon className="h-3 w-3" />
                    ) : (
                      <XIcon className="h-3 w-3" />
                    )}
                  </span>
                </div>
                <div className="p-2">
                  <h3 className="truncate font-display text-sm uppercase leading-tight" title={movie.title}>
                    {movie.title}
                  </h3>
                  <div className="mt-0.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.06em] text-ink-soft">
                    <span>{movie.year}</span>
                    <span className={correct ? "font-bold text-flame" : ""}>+{entry.points}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-6 border-2 border-edge bg-butter p-4 shadow-print sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 font-display text-2xl uppercase leading-none">
              <UsersIcon className="h-5 w-5" />
              {rival ? "Send it back" : challengeIntent ? "Your challenge is ready" : "Challenge a friend"}
            </div>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-soft">
              {rival
                ? `Send this link back to ${rival.name || "your rival"}. It carries your score, so they can see exactly who won the rematch.`
                : "This link carries your score and the exact same posters. Your friend plays the reel, then gets the head-to-head."}
            </p>
          </div>
          <TrophyIcon className="h-7 w-7 shrink-0 text-ink/50" />
        </div>
        <CopyField
          className="mt-3"
          value={shareLink}
          buttonLabel="Copy link"
          hint="Anyone with this link gets the same rounds and your score to beat."
        />
      </section>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onPlayAgain}
          className="btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge bg-flame px-5 py-3.5 font-display text-lg uppercase tracking-[0.04em] text-paper shadow-print-sm"
        >
          <ArrowRightIcon className="h-4 w-4" />
          Play another set
        </button>
        <Link
          href="/"
          className="btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge bg-paper px-5 py-3.5 font-display text-lg uppercase tracking-[0.04em] shadow-print-sm hover:bg-paper-2"
        >
          Back to the box office
        </Link>
      </div>

      <div className="mt-8 flex items-center justify-between border-t-2 border-dashed border-edge/30 pt-4">
        <Brand asLink size="sm" />
        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
          {result.rounds} reels · {result.correct} named
        </span>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="border-2 border-edge bg-paper px-2.5 py-2">
      <div className="flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-ink-soft">
        <span className="text-flame">{icon}</span>
        {label}
      </div>
      <div className="mt-0.5 font-display text-lg leading-none tabular-nums">{value}</div>
    </div>
  );
}

function DuelSide({
  name,
  score,
  correct,
  rounds,
  highlight,
  you = false,
}: {
  name: string;
  score: number;
  correct: number;
  rounds: number;
  highlight: boolean;
  you?: boolean;
}) {
  return (
    <div className={`text-center ${highlight ? "" : "opacity-75"}`}>
      <div className="truncate font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-ink-soft">
        {name}
        {you && <span className="text-flame"> (you)</span>}
      </div>
      <div
        className={`mt-1 font-display text-[clamp(2rem,8vw,3.5rem)] leading-none tabular-nums ${
          highlight ? "text-flame" : ""
        }`}
      >
        {score.toLocaleString()}
      </div>
      <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-soft">
        {correct}/{rounds} correct
      </div>
      {highlight && (
        <div className="mt-1.5 inline-block rotate-[-2deg] border border-edge bg-butter px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em]">
          Winner
        </div>
      )}
    </div>
  );
}