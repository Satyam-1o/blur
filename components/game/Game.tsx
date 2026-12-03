"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Brand } from "@/components/Brand";
import { Poster } from "@/components/Poster";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Hud } from "@/components/game/Hud";
import { TypingAnswer } from "@/components/game/TypingAnswer";
import { ChoiceAnswer } from "@/components/game/ChoiceAnswer";
import { RevealPanel } from "@/components/game/RevealPanel";
import { Results } from "@/components/game/Results";
import { SkipIcon, UsersIcon, XIcon } from "@/components/ui/Icons";
import { MOVIES, MOVIE_BY_ID, posterUrl } from "@/lib/movies";
import {
  TOTAL_SKIPS,
  buildChoices,
  createGameCode,
  roundTimeMs,
  scoreGuess,
  statusToMark,
} from "@/lib/game";
import { isCorrectGuess } from "@/lib/match";
import {
  decodeGameCode,
  decodeResult,
  encodeGameCode,
  encodeResult,
  gameHash,
} from "@/lib/codec";
import { loadStore, recordGame } from "@/lib/storage";
import { useCountdown } from "@/lib/useCountdown";
import type { GameResult, Movie, RoundResult, RoundStatus } from "@/lib/types";

type Phase = "playing" | "reveal" | "done";

interface RevealInfo {
  status: RoundStatus;
  points: number;
  movie: Movie;
  guess?: string;
  selectedId: number | null;
}

export default function Game() {
  const params = useSearchParams();
  const router = useRouter();
  const rawCode = params.get("c") ?? "";
  const rawRival = params.get("v") ?? "";
  const challengeIntent = params.get("x") === "1";

  const game = useMemo(() => decodeGameCode(rawCode), [rawCode]);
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
  const [skipsLeft, setSkipsLeft] = useState(TOTAL_SKIPS);
  const [reveal, setReveal] = useState<RevealInfo | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [wrongNonce, setWrongNonce] = useState(0);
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

  const movie = movies[roundIndex];
  const timeLimit = roundTimeMs(roundIndex);

  const resolveRound = useCallback(
    (
      status: RoundStatus,
      remainingMs: number,
      extra?: { guess?: string; selectedId?: number; attempts?: number },
    ) => {
      if (!game || !movie) return;
      if (resolvedRef.current === roundIndex) return;
      resolvedRef.current = roundIndex;

      const limit = roundTimeMs(roundIndex);
      let points = 0;
      let nextStreak = 0;
      if (status === "correct") {
        points = scoreGuess({
          mode: game.mode,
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
        msUsed: Math.max(0, Math.min(limit, limit - remainingMs)),
        attempts: extra?.attempts ?? 1,
        guess: extra?.guess,
      };

      resultsRef.current = [...resultsRef.current, roundResult];
      scoreRef.current += points;
      bestStreakRef.current = Math.max(bestStreakRef.current, nextStreak);
      streakRef.current = nextStreak;

      setResults(resultsRef.current);
      setScore(scoreRef.current);
      setStreak(nextStreak);
      setReveal({
        status,
        points,
        movie,
        guess: extra?.guess,
        selectedId: extra?.selectedId ?? null,
      });
      setPhase("reveal");
    },
    [game, movie, roundIndex],
  );

  const handleTimeout = useCallback(() => {
    resolveRound("timeout", 0);
  }, [resolveRound]);

  const remaining = useCountdown(
    timeLimit,
    valid && phase === "playing" && imageReady,
    handleTimeout,
  );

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

  function handleGuess(guess: string) {
    if (phase !== "playing" || !movie) return;
    if (isCorrectGuess(guess, movie.title)) {
      resolveRound("correct", remaining, { guess, attempts: attempts + 1 });
    } else {
      setAttempts((value) => value + 1);
      setWrongNonce((value) => value + 1);
    }
  }

  function handlePick(picked: Movie) {
    if (phase !== "playing" || !movie) return;
    if (picked.id === movie.id) {
      resolveRound("correct", remaining, { guess: picked.title, selectedId: picked.id });
    } else {
      resolveRound("wrong", remaining, { selectedId: picked.id, guess: picked.title });
    }
  }

  function handleSkip() {
    if (phase !== "playing" || skipsLeft <= 0) return;
    setSkipsLeft((value) => value - 1);
    resolveRound("skipped", remaining);
  }

  function handleFreeSkip() {
    if (phase !== "playing") return;
    resolveRound("skipped", 0);
  }

  function finish() {
    if (!game) return;
    const finalResults = resultsRef.current;
    const stored = loadStore();
    const final: GameResult = {
      v: 1,
      hash: gameHash(game),
      name: (stored.name || "Player").slice(0, 24),
      mode: game.mode,
      rounds: game.rounds,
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
        mode: final.mode,
        rounds: final.rounds,
      });
    }

    setResult(final);
    setShareLink(
      `${window.location.origin}/play/?c=${encodeGameCode(game)}&v=${encodeResult(final)}`,
    );
    setPhase("done");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function advance() {
    if (!game) return;
    if (roundIndex + 1 >= game.rounds) {
      finish();
      return;
    }
    setRoundIndex((value) => value + 1);
    setPhase("playing");
    setReveal(null);
    setAttempts(0);
    setWrongNonce(0);
    setImageError(false);
    setImageReady(false);
  }

  const advanceRef = useRef<() => void>(() => {});
  useEffect(() => {
    advanceRef.current = advance;
  });

  useEffect(() => {
    if (phase !== "reveal" || !reveal) return;
    const delay = reveal.status === "correct" ? 3200 : 4200;
    const timer = window.setTimeout(() => advanceRef.current(), delay);
    return () => window.clearTimeout(timer);
  }, [phase, reveal, roundIndex]);

  function playAgain() {
    if (!game) return;
    const next = createGameCode(MOVIES, { rounds: game.rounds, mode: game.mode });

    resultsRef.current = [];
    scoreRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    resolvedRef.current = -1;
    savedRef.current = false;

    setResults([]);
    setScore(0);
    setStreak(0);
    setSkipsLeft(TOTAL_SKIPS);
    setReveal(null);
    setPhase("playing");
    setAttempts(0);
    setWrongNonce(0);
    setImageError(false);
    setImageReady(false);
    setResult(null);
    setIsNewBest(false);
    setRoundIndex(0);

    router.replace(`/play/?c=${encodeGameCode(next)}`);
  }

  if (!valid || !game || !movie) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center px-5 text-center">
        <div className="paper-grain" aria-hidden />
        <Brand />
        <div className="mt-8 max-w-md border-2 border-edge bg-paper-2 p-6 shadow-print">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-flame">
            Reel not found
          </div>
          <h1 className="mt-2 font-display text-4xl uppercase leading-none">
            This screening is empty.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            The link is missing a poster reel. Ask your friend for a fresh challenge link, or
            start one of your own.
          </p>
          <Link
            href="/"
            className="btn-press mt-5 inline-flex items-center justify-center border-2 border-edge bg-butter px-5 py-3 font-display text-lg uppercase tracking-[0.04em] shadow-print-sm"
          >
            Back to the box office
          </Link>
        </div>
      </div>
    );
  }

  if (phase === "done" && result) {
    return (
      <div className="relative min-h-dvh">
        <div className="paper-grain" aria-hidden />
        <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-5 py-5">
          <Brand size="sm" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="border-2 border-edge bg-paper px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] shadow-print-sm transition-colors hover:bg-butter"
            >
              Box office
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-14">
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

  const isLast = roundIndex + 1 >= game.rounds;
  const progress = phase === "reveal" ? 1 : Math.min(1, Math.max(0, 1 - remaining / timeLimit));

  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="paper-grain" aria-hidden />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <Brand size="sm" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {rival && (
            <span className="hidden items-center gap-1.5 border-2 border-edge bg-butter px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] shadow-print-sm sm:inline-flex">
              <UsersIcon className="h-3 w-3" />
              vs {rival.name}
            </span>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 border-2 border-edge bg-paper px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] shadow-print-sm transition-colors hover:bg-flame hover:text-paper"
          >
            <XIcon className="h-3 w-3" />
            Quit
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 sm:px-5">
        {rival && (
          <div className="mb-3 flex flex-wrap items-center gap-2 border-2 border-edge bg-butter px-3 py-2 shadow-print-sm">
            <UsersIcon className="h-4 w-4 shrink-0" />
            <p className="font-mono text-[10px] font-bold uppercase leading-relaxed tracking-[0.06em]">
              {rival.name} scored {rival.score.toLocaleString()} on this reel.
              <span className="text-ink-soft"> Beat it.</span>
            </p>
          </div>
        )}

        <Hud
          round={roundIndex + 1}
          rounds={game.rounds}
          score={score}
          streak={streak}
          skipsLeft={skipsLeft}
          remainingMs={remaining}
          timeLimitMs={timeLimit}
        />

        <div className="mt-4 grid gap-5 sm:mt-5 lg:grid-cols-[minmax(0,350px)_1fr] lg:items-start lg:gap-6">
          <div className="relative isolate mx-auto w-full max-w-[190px] sm:max-w-[220px] lg:sticky lg:top-4 lg:mx-0 lg:max-w-none">
            <div
              aria-hidden
              className="absolute inset-0 -z-10 translate-x-2 translate-y-2 bg-cobalt sm:translate-x-2.5 sm:translate-y-2.5"
            />
            <div className="relative z-10 border-2 border-edge bg-paper p-1.5 shadow-print-sm sm:p-2">
              <div className="mb-1.5 hidden items-center justify-between font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-ink-soft sm:flex">
                <span>Frame {String(roundIndex + 1).padStart(3, "0")}</span>
                <span>{game.mode === "typing" ? "Type it" : "4 choices"}</span>
              </div>
              <div className="relative aspect-[2/3] overflow-hidden border-2 border-edge bg-screen">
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
                {!imageReady && (
                  <div className="absolute inset-0 grid place-items-center bg-screen/50">
                    <span className="border-2 border-paper/70 bg-ink/80 px-2 py-1 text-center font-mono text-[8px] uppercase tracking-[0.12em] text-paper sm:text-[9px]">
                      Loading
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-1.5 hidden items-center justify-between font-mono text-[8px] uppercase tracking-[0.12em] text-ink-soft sm:flex">
                <span>
                  {phase === "reveal"
                    ? `${movie.year} · ${movie.genres[0] ?? "film"}`
                    : "Title withheld"}
                </span>
                <span>
                  {imageError ? "Print missing" : phase === "reveal" ? "Developed" : "Sharpening"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl uppercase leading-none tracking-[0.01em] sm:text-4xl">
                  Which film?
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  {game.mode === "typing"
                    ? "Type the title. Typos are fine. The blur lifts as time runs out."
                    : "Pick the film. The blur lifts as time runs out."}
                </p>
              </div>
              <span className="hidden shrink-0 border-2 border-edge bg-paper-2 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] sm:block">
                Round {roundIndex + 1}
              </span>
            </div>

            {imageError ? (
              <div className="border-2 border-bad bg-bad/10 p-4 shadow-print-sm">
                <p className="font-display text-xl uppercase text-bad">The print is missing.</p>
                <p className="mt-1 text-sm text-ink-soft">
                  This poster could not load, so the round is a free pass.
                </p>
                <button
                  type="button"
                  onClick={handleFreeSkip}
                  className="btn-press mt-3 border-2 border-edge bg-paper px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] shadow-print-sm hover:bg-butter"
                >
                  Skip it — no token spent
                </button>
              </div>
            ) : phase === "playing" ? (
              game.mode === "typing" ? (
                <TypingAnswer
                  key={roundIndex}
                  disabled={phase !== "playing"}
                  attempts={attempts}
                  wrongNonce={wrongNonce}
                  onGuess={handleGuess}
                />
              ) : (
                <ChoiceAnswer
                  key={roundIndex}
                  choices={choices}
                  disabled={phase !== "playing"}
                  selectedId={null}
                  correctId={null}
                  onPick={handlePick}
                />
              )
            ) : (
              reveal && (
                <RevealPanel
                  status={reveal.status}
                  movie={reveal.movie}
                  points={reveal.points}
                  guess={reveal.guess}
                  isLast={isLast}
                  onNext={advance}
                />
              )
            )}

            {phase === "playing" && !imageError && (
              <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-edge/30 pt-3">
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={skipsLeft <= 0}
                  className="btn-press inline-flex items-center gap-2 border-2 border-edge bg-paper px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] shadow-print-sm transition-colors hover:bg-flame hover:text-paper disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-paper disabled:hover:text-ink"
                >
                  <SkipIcon className="h-3.5 w-3.5" />
                  Burn a skip
                  <span className="text-ink-soft">({skipsLeft} left)</span>
                </button>
                <div className="flex items-center gap-1.5" aria-hidden>
                  {Array.from({ length: TOTAL_SKIPS }).map((_, index) => (
                    <span
                      key={index}
                      className={`h-2.5 w-2.5 border-2 border-edge ${
                        index < skipsLeft ? "bg-butter" : "bg-ink/15"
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