"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Brand } from "@/components/Brand";
import { Poster } from "@/components/Poster";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  PlayIcon,
  ReelIcon,
  TrophyIcon,
} from "@/components/ui/Icons";
import {
  DAILY_LAUNCH_KEY,
  dailyDateKey,
  dailyMoviesFor,
  monthDateKeys,
} from "@/lib/game";
import { encodeGameCode } from "@/lib/codec";
import { useStore } from "@/lib/useStore";
import type { GameCode, Movie } from "@/lib/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** December 2026 — the month the daily challenge launched. */
const LAUNCH_YEAR = 2026;
const LAUNCH_MONTH = 11;

export function Calendar() {
  const router = useRouter();
  const store = useStore();

  // The date is resolved in an effect so the static prerender stays
  // time-independent (same pattern as the home page hero).
  const [now, setNow] = useState<Date | null>(null);
  const [month, setMonth] = useState<{ year: number; month: number } | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  useEffect(() => {
    const date = new Date();
    setNow(date);
    setMonth({ year: date.getFullYear(), month: date.getMonth() });
    setSelectedKey(dailyDateKey(date));
  }, []);

  // Changing days resets the poster reveals.
  useEffect(() => {
    setRevealed(new Set());
  }, [selectedKey]);

  const todayKey = now ? dailyDateKey(now) : null;
  const monthIndex = month ? month.year * 12 + month.month : -1;
  const currentIndex = now ? now.getFullYear() * 12 + now.getMonth() : -1;
  const launchIndex = LAUNCH_YEAR * 12 + LAUNCH_MONTH;
  const canPrev = monthIndex > launchIndex;
  const canNext = now !== null && monthIndex < currentIndex;

  const days = month ? monthDateKeys(month.year, month.month) : [];
  const offset = month ? new Date(month.year, month.month, 1).getDay() : 0;

  const monthLabel = month
    ? new Date(month.year, month.month, 1).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      })
    : "";

  // A day is in the archive window if it is on/after launch and on/before today.
  function inWindow(key: string): boolean {
    return todayKey !== null && key >= DAILY_LAUNCH_KEY && key <= todayKey;
  }

  const selectedMovies =
    selectedKey && inWindow(selectedKey) ? dailyMoviesFor(selectedKey) : [];
  const selectedEntry = selectedKey ? store.daily[selectedKey] : undefined;
  const selectedLabel = selectedKey
    ? new Date(`${selectedKey}T12:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "";

  function shiftMonth(delta: number) {
    setMonth((current) => {
      if (!current) return current;
      const index = current.year * 12 + current.month + delta;
      return { year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 };
    });
  }

  function toggleReveal(id: number) {
    setRevealed((previous) => {
      const next = new Set(previous);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  /**
   * Replay a past day's reel. It runs with classic rules (3 skips, shrinking
   * clock) and is recorded as a normal game, so it never touches today's
   * daily score or streak.
   */
  function playReel(movies: Movie[]) {
    const code: GameCode = {
      v: 1,
      mode: "classic",
      rounds: movies.length,
      ids: movies.map((movie) => movie.id),
      seed: 0,
    };
    router.push(`/play/?c=${encodeGameCode(code)}`);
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
            aria-current="page"
            className="px-2 text-sm font-semibold text-fg"
          >
            Calendar
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-20">
        <p className="flex items-center gap-1.5 text-sm font-medium text-accent">
          <ReelIcon className="h-4 w-4" />
          Daily challenge archive
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Daily calendar
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Every ten-poster daily reel since the challenge launched on{" "}
          <span className="font-medium text-fg">December 11, 2026</span>. Reels
          rotate on a fixed schedule, so each past day is exact — pick a day to
          browse its posters or replay it.
        </p>

        {!now || !month ? (
          <div className="card mt-7 p-10 text-center text-sm text-muted">
            Loading…
          </div>
        ) : (
          <>
            <section className="card mt-7 overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  disabled={!canPrev}
                  aria-label="Previous month"
                  className="btn-ghost btn-sm"
                >
                  <ArrowLeftIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">Previous</span>
                </button>
                <span className="text-sm font-semibold tracking-tight">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  disabled={!canNext}
                  aria-label="Next month"
                  className="btn-ghost btn-sm"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="p-3 sm:p-4">
                <div key={monthLabel} className="animate-fade-in grid grid-cols-7 gap-1.5">
                  {WEEKDAYS.map((weekday) => (
                    <div
                      key={weekday}
                      className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-muted"
                    >
                      {weekday}
                    </div>
                  ))}
                  {Array.from({ length: offset }).map((_, index) => (
                    <div key={`pad-${index}`} aria-hidden />
                  ))}
                  {days.map((key) => {
                    const active = inWindow(key);
                    const movies = active ? dailyMoviesFor(key) : [];
                    const dayNumber = Number(key.slice(8));
                    const isToday = key === todayKey;
                    const isLaunch = key === DAILY_LAUNCH_KEY;
                    const isSelected = key === selectedKey;
                    const label = new Date(`${key}T12:00:00`).toLocaleDateString(
                      undefined,
                      { month: "long", day: "numeric", year: "numeric" },
                    );

                    if (!active) {
                      return (
                        <div
                          key={key}
                          className="flex min-h-[74px] items-start justify-end rounded-xl border border-transparent bg-subtle/30 p-1.5 text-right"
                          aria-label={label}
                        >
                          <span className="text-[11px] tabular-nums text-muted/50">
                            {dayNumber}
                          </span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedKey(key)}
                        aria-pressed={isSelected}
                        aria-label={`${label} — ${movies.length} daily posters`}
                        className={`relative flex min-h-[74px] flex-col gap-1 rounded-xl border p-1.5 text-left transition duration-200 ease-settle hover:-translate-y-px ${
                          isSelected
                            ? "border-accent bg-accent-soft/70"
                            : "border-line bg-surface hover:border-accent/40 hover:bg-accent-soft/40"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold tabular-nums text-fg">
                            {dayNumber}
                          </span>
                          {isToday && (
                            <span className="badge-accent !px-1.5 !py-0 text-[9px]">
                              Today
                            </span>
                          )}
                          {isLaunch && !isToday && (
                            <span className="badge !px-1.5 !py-0 text-[9px]">
                              Launch
                            </span>
                          )}
                        </span>
                        <span className="grid grid-cols-5 gap-0.5">
                          {movies.slice(0, 5).map((movie) => (
                            <span
                              key={movie.id}
                              className="relative aspect-[2/3] overflow-hidden rounded-[3px] bg-screen"
                            >
                              <Poster
                                posterPath={movie.poster_path}
                                title={movie.title}
                                progress={0}
                                revealed={false}
                              />
                            </span>
                          ))}
                        </span>
                        <span className="text-[10px] font-medium text-muted">
                          {movies.length} posters
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <p className="mt-3 text-xs leading-relaxed text-muted">
              <span className="badge mr-2 align-middle">Launch day</span>
              December 11, 2026 — the first daily challenge. Days after today
              appear as they arrive; every reel from launch through today is
              exact and playable.
            </p>

            <section
              key={selectedKey ?? "none"}
              className="anim-rise card mt-6 p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold tracking-tight">
                      {selectedLabel || "Pick a day"}
                    </h2>
                    {selectedKey === todayKey && (
                      <span className="badge-accent">Today</span>
                    )}
                    {selectedKey === DAILY_LAUNCH_KEY && (
                      <span className="badge">Launch day</span>
                    )}
                  </div>
                  {selectedEntry && (
                    <p className="mt-1 text-sm font-medium text-accent">
                      Your score: {selectedEntry.score.toLocaleString()} pts ·{" "}
                      {selectedEntry.correct}/{selectedEntry.total} correct
                    </p>
                  )}
                </div>
                {selectedMovies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => playReel(selectedMovies)}
                    className="btn-primary"
                  >
                    <PlayIcon className="h-4 w-4" />
                    Play this day&apos;s reel
                  </button>
                )}
              </div>

              {selectedMovies.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                  No daily reel on this day — the challenge began December 11,
                  2026.
                </p>
              ) : (
                <>
                  <div className="mt-4 grid grid-cols-5 gap-2">
                    {selectedMovies.map((movie, index) => {
                      const isRevealed = revealed.has(movie.id);
                      return (
                        <button
                          key={movie.id}
                          type="button"
                          onClick={() => toggleReveal(movie.id)}
                          aria-pressed={isRevealed}
                          title={isRevealed ? movie.title : `Poster ${index + 1}`}
                          style={{ animationDelay: `${index * 40}ms` }}
                          className="anim-pop group relative aspect-[2/3] overflow-hidden rounded-lg bg-screen transition-transform hover:-translate-y-0.5 focus-visible:-translate-y-0.5"
                        >
                          <Poster
                            posterPath={movie.poster_path}
                            title={movie.title}
                            progress={0}
                            revealed={isRevealed}
                          />
                          <span className="absolute left-1 top-1 grid h-4 w-4 place-items-center rounded bg-surface/90 text-[10px] font-semibold text-fg backdrop-blur">
                            {index + 1}
                          </span>
                          {isRevealed && (
                            <span className="absolute inset-x-0 bottom-0 truncate bg-surface/90 px-1.5 py-1 text-center text-[10px] font-semibold text-fg backdrop-blur">
                              {movie.title}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2.5 text-center text-xs text-muted">
                    Posters stay blurred until you play — tap one to peek at its
                    title.
                  </p>
                </>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-center text-xs leading-relaxed text-muted">
        <p>
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.
        </p>
      </footer>
    </div>
  );
}
