"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { GameMode, GameResult, RoundResult } from "@/lib/types";
import { MOVIE_BY_ID, posterUrl } from "@/lib/movies";
import { GAME_MODE_META, scoreTitle } from "@/lib/game";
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
  const mode: GameMode = result.mode ?? "classic";
  const isReel = mode === "classic" || mode === "daily";
  const accuracy = result.rounds
    ? Math.round((result.correct / result.rounds) * 100)
    : 0;
  const winner = rival
    ? result.score === rival.score
      ? "tie"
      : result.score > rival.score
        ? "me"
        : "rival"
    : null;
  const margin = rival ? Math.abs(result.score - rival.score) : 0;

  return (
    <div className="animate-fade-in mx-auto w-full max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            Official scorecard · {GAME_MODE_META[mode].label} ·{" "}
            {new Date(result.date).toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
            })}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            {result.name || "Player"}&apos;s scorecard
          </h1>
        </div>
        {isNewBest && (
          <span className="badge-accent">
            <SparkIcon className="h-3.5 w-3.5" />
            New personal best
          </span>
        )}
      </div>

      <div className="card mt-5 p-5 sm:p-6">
        <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <div className="label">Total score</div>
            <div className="anim-focus mt-1 text-5xl font-semibold leading-none tracking-tight tabular-nums sm:text-6xl">
              {result.score.toLocaleString()}
            </div>
            <p className="mt-2 text-sm font-medium text-muted">{scoreTitle(result)}</p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:w-48 sm:grid-cols-1">
            <Stat
              label="Correct"
              value={`${result.correct}/${result.rounds}`}
              icon={<CheckIcon className="h-3.5 w-3.5" />}
            />
            <Stat
              label="Best streak"
              value={`${result.bestStreak}`}
              icon={<FlameIcon className="h-3.5 w-3.5" />}
            />
            {isReel ? (
              <Stat
                label="Skips used"
                value={`${result.skips}`}
                icon={<SkipIcon className="h-3.5 w-3.5" />}
              />
            ) : (
              <Stat
                label="Accuracy"
                value={`${accuracy}%`}
                icon={<SparkIcon className="h-3.5 w-3.5" />}
              />
            )}
          </div>
        </div>
      </div>

      {rival && (
        <section className="card mt-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <UsersIcon className="h-4 w-4" />
              Head to head
            </span>
            <span className="text-xs text-muted">Same posters</span>
          </div>
          <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
            <DuelSide
              name={result.name || "You"}
              score={result.score}
              correct={result.correct}
              rounds={result.rounds}
              highlight={winner === "me"}
              you
            />
            <span className="text-xs font-semibold text-muted">vs</span>
            <DuelSide
              name={rival.name || "Rival"}
              score={rival.score}
              correct={rival.correct}
              rounds={rival.rounds}
              highlight={winner === "rival"}
            />
          </div>
          <p className="mt-4 border-t border-line pt-3 text-center text-sm text-muted">
            {winner === "tie"
              ? "A dead heat. Run it back."
              : winner === "me"
                ? `You take it by ${margin.toLocaleString()} points.`
                : `${rival.name || "Your rival"} takes it by ${margin.toLocaleString()} points.`}
          </p>
        </section>
      )}

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-2">
          <h2 className="text-lg font-semibold tracking-tight">The reel</h2>
          <span className="text-xs text-muted">{result.marks.split("").join(" · ")}</span>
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
                style={{ animationDelay: `${Math.min(index, 10) * 45}ms` }}
                className="anim-rise overflow-hidden rounded-xl border border-line bg-surface"
              >
                <div className="relative aspect-[2/3] overflow-hidden bg-screen">
                  <img
                    src={posterUrl(movie.poster_path, "w342")}
                    alt={`${movie.title} poster`}
                    loading="lazy"
                    className={`h-full w-full object-cover ${
                      correct ? "" : skipped ? "opacity-70" : "opacity-80 grayscale-[30%]"
                    }`}
                  />
                  <span
                    className={`absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full ${
                      correct
                        ? "bg-success text-on-success"
                        : skipped
                          ? "bg-muted text-bg"
                          : "bg-danger text-on-danger"
                    }`}
                  >
                    {correct ? (
                      <CheckIcon className="h-3.5 w-3.5" />
                    ) : skipped ? (
                      <SkipIcon className="h-3.5 w-3.5" />
                    ) : (
                      <XIcon className="h-3.5 w-3.5" />
                    )}
                  </span>
                </div>
                <div className="p-2.5">
                  <h3
                    className="truncate text-sm font-semibold leading-tight"
                    title={movie.title}
                  >
                    {movie.title}
                  </h3>
                  <div className="mt-1 flex items-center justify-between text-xs text-muted">
                    <span>{movie.year}</span>
                    <span className={correct ? "font-semibold text-accent" : ""}>
                      +{entry.points}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="card mt-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              {rival
                ? "Send it back"
                : challengeIntent
                  ? "Your challenge is ready"
                  : "Challenge a friend"}
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              {rival
                ? `Send this link back to ${rival.name || "your rival"}. It carries your score, so they can see exactly who won the rematch.`
                : "This link carries your score and the exact same posters. Your friend plays the reel, then gets the head-to-head."}
            </p>
          </div>
          <TrophyIcon className="h-6 w-6 shrink-0 text-muted" />
        </div>
        <CopyField
          className="mt-4"
          value={shareLink}
          buttonLabel="Copy link"
          hint="Anyone with this link gets the same rounds and your score to beat."
        />
      </section>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onPlayAgain}
          className="btn-primary flex-1 py-3"
        >
          <ArrowRightIcon className="h-4 w-4" />
          Play another set
        </button>
        <Link href="/" className="btn-secondary flex-1 py-3">
          Back to the box office
        </Link>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-line pt-4">
        <Brand asLink size="sm" />
        <span className="text-xs text-muted">
          {result.rounds} {isReel ? "reels" : "posters"} · {result.correct} named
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
    <div className="rounded-xl border border-line bg-subtle px-3 py-2">
      <div className="flex items-center gap-1 text-[11px] font-medium text-muted">
        <span className="text-accent">{icon}</span>
        {label}
      </div>
      <div className="mt-0.5 text-base font-semibold tabular-nums">{value}</div>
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
    <div className={`text-center ${highlight ? "" : "opacity-60"}`}>
      <div className="truncate text-xs font-medium text-muted">
        {name}
        {you && <span className="text-accent"> (you)</span>}
      </div>
      <div
        className={`mt-1 text-3xl font-semibold leading-none tabular-nums ${
          highlight ? "text-accent" : ""
        }`}
      >
        {score.toLocaleString()}
      </div>
      <div className="mt-1 text-xs text-muted">
        {correct}/{rounds} correct
      </div>
      {highlight && (
        <div className="badge-accent mt-2">
          Winner
        </div>
      )}
    </div>
  );
}
