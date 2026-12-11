"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Brand } from "@/components/Brand";
import { Poster } from "@/components/Poster";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Hud } from "@/components/game/Hud";
import { ChoiceAnswer } from "@/components/game/ChoiceAnswer";
import { RevealPanel } from "@/components/game/RevealPanel";
import { Results } from "@/components/game/Results";
import { SkipIcon, UsersIcon, XIcon } from "@/components/ui/Icons";
import { MOVIES, MOVIE_BY_ID, posterUrl } from "@/lib/movies";
import {
  BLITZ_MS,
  BLITZ_PENALTY_MS,
  TOTAL_SKIPS,
  buildChoices,
  createDailyCode,
  createGameCode,
  dailyDateKey,
  roundTimeMs,
  scoreBlitz,
  scoreGuess,
  statusToMark,
} from "@/lib/game";
import {
  decodeGameCode,
  decodeResult,
  encodeGameCode,
  encodeResult,
  gameHash,
} from "@/lib/codec";
import { loadStore, recordDaily, recordGame } from "@/lib/storage";
import { useCountdown } from "@/lib/useCountdown";
import type { GameMode, GameResult, Movie, RoundResult, RoundStatus } from "@/lib/types";

type Phase = "playing" | "reveal" | "done";

interface RevealInfo {
  status: RoundStatus;
  points: number;
  movie: Movie;
  guess?: string;
}

export default function Game() {
  const params = useSearchParams();
  const router = useRouter();
  const rawCode = params.get("c") ?? "";
  const rawRival = params.get("v") ?? "";
  const challengeIntent = params.get("x") === "1";

  const game = useMemo(() => decodeGameCode(rawCode), [rawCode]);
  const mode: GameMode = game?.mode ?? "classic";
  const isBlitz = mode === "blitz";
  const isEndless = mode === "endless";
  /** Classic and daily share the fixed-reel rules: 3 skips, shrinking clock. */
  const isReel = mode === "classic" || mode === "daily";

  const movies = useMemo<Movie[]>(() => {
    if (!game) return [];
    const out: Movie[] = [];
    for (const id of game.ids) {
      const movie = MOVIE_BY_ID.get(id);
      if (movie) out.push(movie);
    }
    return out;
  }, [game]);
  const valid = !!game && movies.length === game.rounds;

  const rival = useMemo<GameResult | null>(() => {
    if (!game || !rawRival) return null;
    const decoded = decodeResult(rawRival);
    if (!decoded) return null;
    if (decoded.hash !== gameHash(game)) return null;
    return decoded;
  }, [game, rawRival]);

  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("playing");
  const [results, setResults] = useState<RoundResult[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [skipsLeft, setSkipsLeft] = useState(isReel ? TOTAL_SKIPS : 0);
  const [timeBank, setTimeBank] = useState(BLITZ_MS);
  const [reveal, setReveal] = useState<RevealInfo | null>(null);
  const [imageError, setImageError] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [shareLink, setShareLink] = useState("");

  const resultsRef = useRef<RoundResult[]>([]);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const resolvedRef = useRef(-1);
  const savedRef = useRef(false);
  const finishedRef = useRef(false);
  const bankRef = useRef(BLITZ_MS);

  const movie = movies[roundIndex];
  const timeLimit = roundTimeMs(roundIndex, mode);

  const resolveRound = useCallback(
    (status: RoundStatus, remainingMs: number, extra?: { guess?: string; points?: number }) => {
      if (!game || !movie) return;
      if (resolvedRef.current === roundIndex) return;
      resolvedRef.current = roundIndex;

      const limit = roundTimeMs(roundIndex, mode);
      let points = 0;
      let nextStreak = 0;
      if (status === "correct") {
        points =
          extra?.points ??
          scoreGuess({
            roundIndex,
            remainingMs: Math.max(0, remainingMs),
            timeLimitMs: limit,
            streakBefore: streakRef.current,
          }).points;
        nextStreak = streakRef.current + 1;
      }

      const roundResult: RoundResult = {
        movieId: movie.id,
        status,
        points,
        guess: extra?.guess,
      };

      resultsRef.current = [...resultsRef.current, roundResult];
      scoreRef.current += points;
      bestStreakRef.current = Math.max(bestStreakRef.current, nextStreak);
      streakRef.current = nextStreak;

      setResults(resultsRef.current);
      setScore(scoreRef.current);
      setStreak(nextStreak);
      setReveal({ status, points, movie, guess: extra?.guess });
      setPhase("reveal");
    },
    [game, movie, roundIndex, mode],
  );

  const handleTimeout = useCallback(() => {
    if (isBlitz) return;
    resolveRound("timeout", 0);
  }, [isBlitz, resolveRound]);

  const remaining = useCountdown(
    timeLimit,
    valid && !isBlitz && phase === "playing" && imageReady && !imageError,
    handleTimeout,
    roundIndex,
  );

  const clockRemaining = isBlitz ? timeBank : remaining;
  const clockLimit = isBlitz ? BLITZ_MS : timeLimit;

  const choices = useMemo(
    () => (game && movie ? buildChoices(movie, MOVIES, game.seed) : []),
    [game, movie],
  );

  // Warm the next poster so the following round opens instantly.
  useEffect(() => {
    const next = movies[roundIndex + 1];
    if (!next) return;
    const image = new window.Image();
    image.src = posterUrl(next.poster_path, "w500");
  }, [movies, roundIndex]);

  function handlePick(picked: Movie) {
    if (phase !== "playing" || !movie) return;
    if (picked.id === movie.id) {
      if (isBlitz) {
        resolveRound("correct", clockRemaining, {
          guess: picked.title,
          points: scoreBlitz(streakRef.current),
        });
      } else {
        resolveRound("correct", remaining, { guess: picked.title });
      }
    } else {
      if (isBlitz) {
        const next = Math.max(0, bankRef.current - BLITZ_PENALTY_MS);
        bankRef.current = next;
        setTimeBank(next);
      }
      resolveRound("wrong", isBlitz ? clockRemaining : remaining, { guess: picked.title });
    }
  }

  function handleSkip() {
    if (!isReel || phase !== "playing" || skipsLeft <= 0) return;
    setSkipsLeft((value) => value - 1);
    resolveRound("skipped", remaining);
  }

  function handleFreeSkip() {
    if (phase !== "playing") return;
    resolveRound("skipped", 0);
  }

  function finish() {
    if (!game || finishedRef.current) return;
    finishedRef.current = true;

    const finalResults = resultsRef.current;
    const stored = loadStore();
    const final: GameResult = {
      v: 1,
      hash: gameHash(game),
      name: (stored.name || "Player").slice(0, 24),
      mode,
      rounds: finalResults.length,
      score: scoreRef.current,
      correct: finalResults.filter((entry) => entry.status === "correct").length,
      bestStreak: bestStreakRef.current,
      skips: finalResults.filter((entry) => entry.status === "skipped").length,
      marks: finalResults.map((entry) => statusToMark(entry.status)).join(""),
      date: Date.now(),
    };

    if (!savedRef.current) {
      savedRef.current = true;
      setIsNewBest(final.score > stored.best && final.score > 0);
      recordGame({
        date: final.date,
        score: final.score,
        correct: final.correct,
        total: final.rounds,
        rounds: final.rounds,
        mode,
      });
      if (mode === "daily") {
        recordDaily(dailyDateKey(), {
          score: final.score,
          correct: final.correct,
          total: final.rounds,
        });
      }
    }

    setResult(final);
    setShareLink(
      `${window.location.origin}/play/?c=${encodeGameCode(game)}&v=${encodeResult(final)}`,
    );
    setPhase("done");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const finishRef = useRef<() => void>(() => {});
  useEffect(() => {
    finishRef.current = finish;
  });

  // The blitz clock is a shared bank: it only drains while a poster is in
  // front of the player, and pauses during the answer reveal.
  const bankActive = valid && isBlitz && phase === "playing" && imageReady && !imageError;
  useEffect(() => {
    if (!bankActive) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const next = Math.max(0, bankRef.current - (now - last));
      last = now;
      bankRef.current = next;
      setTimeBank(next);
      if (next <= 0) {
        finishRef.current();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bankActive]);

  function advance() {
    if (!game) return;
    if (isEndless && reveal?.status === "timeout") {
      finish();
      return;
    }
    if (isBlitz && bankRef.current <= 0) {
      finish();
      return;
    }
    if (roundIndex + 1 >= movies.length) {
      finish();
      return;
    }
    setRoundIndex((value) => value + 1);
    setPhase("playing");
    setReveal(null);
    setImageError(false);
    setImageReady(false);
  }

  const advanceRef = useRef<() => void>(() => {});
  useEffect(() => {
    advanceRef.current = advance;
  });

  useEffect(() => {
    if (phase !== "reveal" || !reveal) return;
    const correct = reveal.status === "correct";
    const delay = isBlitz ? (correct ? 1400 : 1900) : correct ? 3200 : 4200;
    const timer = window.setTimeout(() => advanceRef.current(), delay);
    return () => window.clearTimeout(timer);
  }, [phase, reveal, roundIndex, isBlitz]);

  function playAgain() {
    if (!game) return;
    // Daily replays the same today reel so you can beat your score.
    const next = mode === "daily" ? createDailyCode() : createGameCode(MOVIES, { rounds: game.rounds, mode });

    resultsRef.current = [];
    scoreRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    resolvedRef.current = -1;
    savedRef.current = false;
    finishedRef.current = false;
    bankRef.current = BLITZ_MS;

    setResults([]);
    setScore(0);
    setStreak(0);
    setSkipsLeft(isReel ? TOTAL_SKIPS : 0);
    setTimeBank(BLITZ_MS);
    setReveal(null);
    setPhase("playing");
    setImageError(false);
    setImageReady(false);
    setResult(null);
    setIsNewBest(false);
    setRoundIndex(0);

    router.replace(`/play/?c=${encodeGameCode(next)}`);
  }

  if (!valid || !game || !movie) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
        <Brand />
        <div className="card mt-8 max-w-md p-6">
          <div className="text-sm font-medium text-accent">Reel not found</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            This screening is empty.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            The link is missing a poster reel. Ask your friend for a fresh challenge link,
            or start one of your own.
          </p>
          <Link href="/" className="btn-secondary mt-5">
            Back to the box office
          </Link>
        </div>
      </div>
    );
  }

  if (phase === "done" && result) {
    return (
      <div className="min-h-dvh">
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
          <Brand size="sm" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className="btn-secondary btn-sm">
              Box office
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl px-5 pb-14">
          <Results
            result={result}
            roundResults={results}
            shareLink={shareLink}
            rival={rival}
            isNewBest={isNewBest}
            challengeIntent={challengeIntent}
            onPlayAgain={playAgain}
          />
        </main>
      </div>
    );
  }

  const isLast =
    roundIndex + 1 >= movies.length ||
    (isEndless && reveal?.status === "timeout") ||
    (isBlitz && timeBank <= 0);
  // The poster stays fully blurred for the whole round; it only sharpens once
  // the round is revealed. The clock no longer reduces the blur.
  const progress = phase === "reveal" ? 1 : 0;
  const correctCount = results.filter((entry) => entry.status === "correct").length;
  let bestStreakNow = 0;
  let runningStreak = 0;
  for (const entry of results) {
    if (entry.status === "correct") {
      runningStreak += 1;
      bestStreakNow = Math.max(bestStreakNow, runningStreak);
    } else {
      runningStreak = 0;
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 py-5">
        <Brand size="sm" />
        <div className="flex items-center gap-2">
          {rival && (
            <span className="badge hidden sm:inline-flex">
              <UsersIcon className="h-3 w-3" />
              vs {rival.name}
            </span>
          )}
          <ThemeToggle />
          <Link href="/" className="btn-secondary btn-sm">
            <XIcon className="h-3.5 w-3.5" />
            Quit
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-12">
        {rival && (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-accent/20 bg-accent-soft px-4 py-3 text-sm">
            <UsersIcon className="h-4 w-4 shrink-0 text-accent" />
            <p>
              <span className="font-semibold">{rival.name}</span> scored{" "}
              {rival.score.toLocaleString()} on this reel.{" "}
              <span className="text-muted">Beat it.</span>
            </p>
          </div>
        )}

        <Hud
          round={roundIndex + 1}
          rounds={game.rounds}
          mode={mode}
          score={score}
          streak={streak}
          correct={correctCount}
          bestStreak={bestStreakNow}
          skipsLeft={skipsLeft}
          remainingMs={clockRemaining}
          timeLimitMs={clockLimit}
        />

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr] lg:items-start">
          <div className="mx-auto w-full max-w-[220px] lg:sticky lg:top-6 lg:mx-0 lg:max-w-none">
            <div className="card overflow-hidden p-2">
              <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-screen">
                <Poster
                  posterPath={movie.poster_path}
                  title={movie.title}
                  progress={progress}
                  revealed={phase === "reveal"}
                  eager
                  onLoad={() => setImageReady(true)}
                  onError={() => {
                    setImageError(true);
                    setImageReady(true);
                  }}
                />
                {!imageReady && (
                  <div className="absolute inset-0 grid place-items-center bg-screen/40">
                    <span className="rounded-full bg-surface/90 px-3 py-1 text-xs font-medium text-fg">
                      Loading
                    </span>
                  </div>
                )}
                <span className="badge absolute left-2 top-2 border-transparent bg-surface/90 text-fg backdrop-blur">
                  {isReel ? "Round" : "Poster"} {roundIndex + 1}
                </span>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-xs text-muted">
              <span>
                {phase === "reveal"
                  ? `${movie.year} · ${movie.genres[0] ?? "film"}`
                  : "Title hidden"}
              </span>
              <span>
                {imageError ? "Poster missing" : phase === "reveal" ? "Revealed" : "Blurred"}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {phase === "reveal" ? "The answer" : "Which film?"}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {phase === "reveal"
                  ? "Here is the film behind the blur."
                  : isBlitz
                    ? "Beat the clock. A wrong answer costs 4 seconds."
                    : isEndless
                      ? "Keep guessing. One timeout ends the run."
                      : "Pick the film. The poster stays blurred until you answer."}
              </p>
            </div>

            {imageError ? (
              <div className="rounded-2xl border border-danger/30 bg-danger-soft p-5">
                <p className="font-semibold text-danger">The poster is missing.</p>
                <p className="mt-1 text-sm text-muted">
                  This round is a free pass — no skip token spent.
                </p>
                <button type="button" onClick={handleFreeSkip} className="btn-secondary btn-sm mt-4">
                  Skip this round
                </button>
              </div>
            ) : phase === "playing" ? (
              <ChoiceAnswer
                key={roundIndex}
                choices={choices}
                disabled={phase !== "playing"}
                onPick={handlePick}
              />
            ) : (
              reveal && (
                <RevealPanel
                  status={reveal.status}
                  movie={reveal.movie}
                  points={reveal.points}
                  guess={reveal.guess}
                  mode={mode}
                  isLast={isLast}
                  onNext={advance}
                />
              )
            )}

            {phase === "playing" && !imageError && isReel && (
              <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={skipsLeft <= 0}
                  className="btn-ghost btn-sm"
                >
                  <SkipIcon className="h-3.5 w-3.5" />
                  Burn a skip
                  <span className="text-muted">({skipsLeft} left)</span>
                </button>
                <div className="flex items-center gap-1.5" aria-hidden>
                  {Array.from({ length: TOTAL_SKIPS }).map((_, index) => (
                    <span
                      key={index}
                      className={`h-1.5 w-5 rounded-full ${
                        index < skipsLeft ? "bg-accent" : "bg-line"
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
